import AppKit
import Combine
import QuartzCore
import SwiftUI

/// Unit-sphere coordinate produced by a Fibonacci golden-spiral lattice.
struct SphereNodePoint: Equatable, Sendable {
    let x: Double
    let y: Double
    let z: Double
}

/// Per-frame perspective-projected node state in view coordinates.
struct SphereProjectedNode: Sendable {
    var sx: CGFloat = 0
    var sy: CGFloat = 0
    var z: Double = 0
    var scale: CGFloat = 1
    var opacity: Float = 1
    var isFront: Bool = false
}

/// Pure, allocation-free 3D sphere projection and center-focus engine.
/// Separated from AppKit layers so math and frame times can be unit-tested and benchmarked directly.
struct SphereProjectionEngine: Sendable {
    static let goldenAngle: Double = .pi * (3.0 - sqrt(5.0))
    static let maxPitch: Double = 1.18

    /// Evenly distributes `count` nodes on the unit sphere with index 0 facing directly
    /// toward the front center `(0, 0, +1)` so priority items appear immediately.
    static func fibonacciPoints(count: Int) -> [SphereNodePoint] {
        guard count > 0 else { return [] }
        if count == 1 { return [SphereNodePoint(x: 0, y: 0, z: 1)] }
        var result: [SphereNodePoint] = []
        result.reserveCapacity(count)
        let denom = Double(count)
        for i in 0..<count {
            let z: Double = (i == 0) ? 1.0 : (1.0 - 2.0 * (Double(i) + 0.85) / (denom + 0.85))
            let clampedZ = max(-1.0, min(1.0, z))
            let r = sqrt(max(0.0, 1.0 - clampedZ * clampedZ))
            let theta = goldenAngle * Double(i)
            result.append(SphereNodePoint(x: cos(theta) * r, y: sin(theta) * r, z: clampedZ))
        }
        return result
    }

    /// Computes exact `(yaw, pitch)` angles that rotate `point` directly onto `(0, 0, +1)`
    /// (dead-center of the front optical lens).
    static func targetAngles(for point: SphereNodePoint) -> (yaw: Double, pitch: Double) {
        let yaw = atan2(-point.x, point.z)
        let horizontal = hypot(point.x, point.z)
        let pitch = max(-maxPitch, min(maxPitch, atan2(point.y, horizontal)))
        return (yaw, pitch)
    }

    /// Projects all unit-sphere points into view coordinates with an optical lens magnification
    /// curve so icons near the center swell naturally while edge icons taper cleanly.
    /// Writes into a reused buffer to avoid heap allocations during 120Hz spinning.
    @discardableResult
    static func project(
        points: [SphereNodePoint],
        yaw: Double,
        pitch: Double,
        center: CGPoint,
        radius: CGFloat,
        into buffer: inout ContiguousArray<SphereProjectedNode>
    ) -> Int? {
        if buffer.count != points.count {
            buffer = ContiguousArray(repeating: SphereProjectedNode(), count: points.count)
        }
        guard !points.isEmpty, radius > 1 else { return nil }

        let cosY = cos(yaw)
        let sinY = sin(yaw)
        let cosX = cos(pitch)
        let sinX = sin(pitch)
        let fov = Double(radius) * 3.15
        let r = Double(radius)

        var bestIndex: Int?
        var bestDistSq = Double.greatestFiniteMagnitude

        for i in points.indices {
            let p = points[i]
            // Rotate around Y (yaw)
            let x1 = p.x * cosY + p.z * sinY
            let y1 = p.y
            let z1 = -p.x * sinY + p.z * cosY
            // Rotate around X (pitch)
            let x2 = x1
            let y2 = y1 * cosX - z1 * sinX
            let z2 = y1 * sinX + z1 * cosX

            let persp = fov / max(1.0, fov - z2 * r)
            let sx = center.x + CGFloat(x2 * r * persp)
            let sy = center.y + CGFloat(y2 * r * persp)

            // Smooth optical lens magnification: tapers gracefully toward the rim,
            // swells prominently across the front dome (up to ~1.30x at dead center).
            let frontNorm = max(0.0, min(1.0, (z2 + 0.14) / 1.14))
            let lensCurve = frontNorm * frontNorm * (3.0 - 2.0 * frontNorm) // smoothstep
            let centerBoost = pow(max(0.0, z2), 3.0) * 0.24
            let scale = CGFloat(0.48 + lensCurve * 0.58 + centerBoost)

            let isFront = z2 >= -0.02
            let opacity: Float
            if z2 <= -0.14 {
                opacity = 0
            } else if z2 < 0.08 {
                opacity = Float((z2 + 0.14) / 0.22 * 0.36)
            } else {
                opacity = Float(0.36 + min(1.0, (z2 - 0.08) / 0.92) * 0.64)
            }

            buffer[i] = SphereProjectedNode(
                sx: sx,
                sy: sy,
                z: z2,
                scale: scale,
                opacity: opacity,
                isFront: isFront
            )

            if z2 > 0.22 {
                let dx = Double(sx - center.x)
                let dy = Double(sy - center.y)
                let d2 = dx * dx + dy * dy
                if d2 < bestDistSq {
                    bestDistSq = d2
                    bestIndex = i
                }
            }
        }
        return bestIndex
    }
}

/// Lightweight SwiftUI wrapper hosting the GPU-composited AppKit crystal 3D sphere canvas
/// plus a quiet focus HUD bar that only updates when the front-most focused app changes.
struct LauncherSphereView: View {
    @ObservedObject var model: LauncherModel
    let launch: (InstalledApp) -> Void
    @Environment(\.colorScheme) private var scheme
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var focusedIndex: Int = 0
    @State private var resetTrigger: Int = 0

    private var items: [LayoutItem] { model.containerItems }
    private var focusedItem: LayoutItem? {
        items.indices.contains(focusedIndex) ? items[focusedIndex] : items.first
    }

    var body: some View {
        ZStack(alignment: .bottom) {
            LauncherSphereRepresentable(
                model: model,
                items: items,
                isDark: scheme == .dark,
                reduceMotion: reduceMotion || !model.preferences.animationsEnabled,
                showNames: model.preferences.showNames,
                magnifyEnabled: model.preferences.magnificationEnabled,
                sensitivity: model.preferences.gestureSensitivity,
                nudgeToken: model.sphereNudgeGeneration,
                nudgeDelta: model.sphereNudgeDelta,
                resetToken: resetTrigger,
                onFocusedChanged: { idx in
                    if focusedIndex != idx {
                        focusedIndex = idx
                        model.select(idx)
                    }
                },
                onActivate: { item in
                    activate(item)
                }
            )
            .frame(maxWidth: .infinity, maxHeight: .infinity)

            if let focusedItem {
                focusHUD(for: focusedItem)
                    .padding(.bottom, 6)
            }
        }
    }

    private func activate(_ item: LayoutItem) {
        LauncherHaptics.tap(.alignment, enabled: model.preferences.hapticFeedbackEnabled)
        if item.kind == .folder {
            model.open(item)
        } else if let appID = item.appID, let app = model.app(for: appID) {
            launch(app)
        }
    }

    private func focusHUD(for item: LayoutItem) -> some View {
        let shape = RoundedRectangle(cornerRadius: 10, style: .continuous)
        return HStack(spacing: 12) {
            Text(model.name(for: item))
                .font(.system(size: 13, weight: .semibold))
                .foregroundStyle(.primary)
                .lineLimit(1)

            Text("\(min(items.count, focusedIndex + 1)) / \(items.count)")
                .font(.system(size: 11.5, weight: .medium, design: .monospaced))
                .monospacedDigit()
                .foregroundStyle(.secondary)

            Button {
                activate(item)
            } label: {
                Text(model.text("↵ 打开"))
                    .font(.system(size: 11.5, weight: .semibold))
                    .foregroundStyle(.primary)
                    .padding(.horizontal, 8)
                    .padding(.vertical, 3.5)
                    .background(model.accentColor.opacity(scheme == .dark ? 0.24 : 0.14), in: RoundedRectangle(cornerRadius: 6, style: .continuous))
                    .overlay(
                        RoundedRectangle(cornerRadius: 6, style: .continuous)
                            .strokeBorder(model.accentColor.opacity(0.45), lineWidth: 1)
                    )
            }
            .buttonStyle(.plain)

            Button {
                resetTrigger &+= 1
            } label: {
                Image(systemName: "arrow.counterclockwise")
                    .font(.system(size: 11, weight: .semibold))
                    .foregroundStyle(.secondary)
                    .frame(width: 24, height: 24)
                    .background(Color.primary.opacity(scheme == .dark ? 0.08 : 0.05), in: RoundedRectangle(cornerRadius: 6, style: .continuous))
            }
            .buttonStyle(.plain)
            .help(model.text("复位球体视角"))
            .accessibilityLabel(model.text("复位球体视角"))
        }
        .padding(.horizontal, 13)
        .padding(.vertical, 7)
        .background(
            scheme == .dark
                ? Color(red: 0.10, green: 0.11, blue: 0.13).opacity(0.84)
                : Color.white.opacity(0.88),
            in: shape
        )
        .overlay(
            shape.strokeBorder(
                scheme == .dark ? Color.white.opacity(0.14) : Color.primary.opacity(0.11),
                lineWidth: 1
            )
        )
        .shadow(color: .black.opacity(scheme == .dark ? 0.32 : 0.09), radius: 10, y: 4)
    }
}

private struct LauncherSphereRepresentable: NSViewRepresentable {
    let model: LauncherModel
    let items: [LayoutItem]
    let isDark: Bool
    let reduceMotion: Bool
    let showNames: Bool
    let magnifyEnabled: Bool
    let sensitivity: Double
    let nudgeToken: Int
    let nudgeDelta: CGPoint
    let resetToken: Int
    let onFocusedChanged: (Int) -> Void
    let onActivate: (LayoutItem) -> Void

    func makeNSView(context: Context) -> LauncherSphereNSView {
        let view = LauncherSphereNSView(model: model)
        view.onFocusedChanged = onFocusedChanged
        view.onActivate = onActivate
        view.configure(
            items: items,
            isDark: isDark,
            reduceMotion: reduceMotion,
            showNames: showNames,
            magnifyEnabled: magnifyEnabled,
            sensitivity: sensitivity
        )
        return view
    }

    func updateNSView(_ view: LauncherSphereNSView, context: Context) {
        view.onFocusedChanged = onFocusedChanged
        view.onActivate = onActivate
        view.configure(
            items: items,
            isDark: isDark,
            reduceMotion: reduceMotion,
            showNames: showNames,
            magnifyEnabled: magnifyEnabled,
            sensitivity: sensitivity
        )
        if context.coordinator.lastNudgeToken != nudgeToken {
            context.coordinator.lastNudgeToken = nudgeToken
            view.nudge(dx: nudgeDelta.x, dy: nudgeDelta.y)
        }
        if context.coordinator.lastResetToken != resetToken {
            context.coordinator.lastResetToken = resetToken
            view.resetOrientation()
        }
    }

    func makeCoordinator() -> Coordinator { Coordinator() }

    final class Coordinator {
        var lastNudgeToken: Int = 0
        var lastResetToken: Int = 0
    }
}

/// Native GPU-composited `NSView` rendering a pure, line-free translucent crystal 3D sphere
/// with optical center-lens magnification and smooth pointer-proximity icon enlargement at 120Hz.
@MainActor
final class LauncherSphereNSView: NSView {
    private final class NodeSlot {
        let container = CALayer()
        let iconLayer = CALayer()
        let labelBgLayer = CALayer()
        let labelLayer = CATextLayer()
        var itemID: String = ""
        var feedbackCancellable: AnyCancellable?
    }

    private unowned let model: LauncherModel
    var onFocusedChanged: ((Int) -> Void)?
    var onActivate: ((LayoutItem) -> Void)?

    private var items: [LayoutItem] = []
    private var itemIDs: [String] = []
    private var unitPoints: [SphereNodePoint] = []
    private var projected: ContiguousArray<SphereProjectedNode> = []
    private var slots: [NodeSlot] = []

    // Minimalist GPU-composited layer hierarchy (pure translucent crystal dome + nodes, zero lines).
    private let sphereBackdropLayer = CALayer()
    private let nodesContainerLayer = CALayer()

    // Rotation & inertial physics state.
    private(set) var yaw: Double = 0
    private(set) var pitch: Double = 0
    private var velYaw: Double = 0
    private var velPitch: Double = 0
    private var targetYaw: Double?
    private var targetPitch: Double?
    private var lastTickTime: CFTimeInterval = 0

    // Interaction & pointer magnification state.
    private var isDragging = false
    private var lastDragPoint: NSPoint = .zero
    private var dragMovedDistance: CGFloat = 0
    private var pointerLocation: NSPoint?
    private var hoveredIndex: Int?
    private(set) var lockedIndex: Int?
    private var lastReportedFocus: Int?

    // Visual config.
    private var isDark = true
    private var reduceMotion = false
    private var showNames = true
    private var magnifyEnabled = true
    private var sensitivity: Double = 1.6
    private var cachedBackdropSize: CGSize = .zero
    private var cachedBackdropDark: Bool?
    private var trackingArea: NSTrackingArea?

    // Display-synced animation timer (CADisplayLink on macOS 14+, Timer fallback on macOS 13).
    private var displayLinkObj: Any?
    private var fallbackTimer: Timer?
    private var folderImageCache: [String: CGImage] = [:]

    override var isFlipped: Bool { true }
    override var acceptsFirstResponder: Bool { false }

    init(model: LauncherModel) {
        self.model = model
        super.init(frame: .zero)
        wantsLayer = true
        layerContentsRedrawPolicy = .onSetNeedsDisplay
        setupLayers()
    }

    required init?(coder: NSCoder) { nil }

    private func setupLayers() {
        guard let root = layer else { return }
        root.masksToBounds = true

        sphereBackdropLayer.zPosition = 0
        nodesContainerLayer.zPosition = 50

        root.addSublayer(sphereBackdropLayer)
        root.addSublayer(nodesContainerLayer)
    }

    func configure(
        items newItems: [LayoutItem],
        isDark: Bool,
        reduceMotion: Bool,
        showNames: Bool,
        magnifyEnabled: Bool = true,
        sensitivity: Double
    ) {
        let appearanceChanged = self.isDark != isDark || self.showNames != showNames || self.magnifyEnabled != magnifyEnabled
        self.isDark = isDark
        self.reduceMotion = reduceMotion
        self.showNames = showNames
        self.magnifyEnabled = magnifyEnabled
        self.sensitivity = sensitivity

        let newIDs = newItems.map(\.id)
        let listChanged = newIDs != itemIDs
        self.items = newItems

        if listChanged {
            self.itemIDs = newIDs
            self.unitPoints = SphereProjectionEngine.fibonacciPoints(count: newItems.count)
            rebuildNodeSlots()
            if !newItems.isEmpty, lockedIndex == nil {
                lockedIndex = 0
            }
            renderFrame()
        } else if appearanceChanged {
            cachedBackdropDark = nil
            updateBackdropIfNeeded()
            updateNodeLabelAppearance()
            renderFrame()
        }
    }

    private func rebuildNodeSlots() {
        CATransaction.begin()
        CATransaction.setDisableActions(true)
        for slot in slots {
            slot.feedbackCancellable?.cancel()
            slot.container.removeFromSuperlayer()
        }
        slots.removeAll(keepingCapacity: true)
        folderImageCache.removeAll(keepingCapacity: true)

        let scale = window?.backingScaleFactor ?? NSScreen.main?.backingScaleFactor ?? 2.0
        let iconSide = iconDisplaySize()
        let labelFont = NSFont.systemFont(ofSize: 11, weight: .medium)
        let boxWidth = max(iconSide + 28, 96)
        let boxHeight = iconSide + 42

        for item in items {
            let slot = NodeSlot()
            slot.itemID = item.id
            slot.container.bounds = CGRect(x: 0, y: 0, width: boxWidth, height: boxHeight)

            slot.iconLayer.bounds = CGRect(x: 0, y: 0, width: iconSide, height: iconSide)
            slot.iconLayer.position = CGPoint(x: boxWidth * 0.5, y: boxHeight * 0.5)
            slot.iconLayer.contentsGravity = .resizeAspect
            slot.iconLayer.contentsScale = scale
            slot.iconLayer.isGeometryFlipped = false
            slot.iconLayer.shadowColor = NSColor.black.cgColor
            slot.iconLayer.shadowOffset = CGSize(width: 0, height: -2)
            slot.iconLayer.shadowRadius = 4
            slot.iconLayer.shadowOpacity = 0

            let title = model.name(for: item)
            let measured = (title as NSString).size(withAttributes: [.font: labelFont]).width
            let pillWidth = min(92, max(34, ceil(measured) + 12))
            let labelY = boxHeight * 0.5 + iconSide * 0.5 + 11

            slot.labelLayer.string = title
            slot.labelLayer.font = labelFont
            slot.labelLayer.fontSize = 11
            slot.labelLayer.alignmentMode = .center
            slot.labelLayer.truncationMode = .end
            slot.labelLayer.contentsScale = scale
            slot.labelLayer.bounds = CGRect(x: 0, y: 0, width: pillWidth - 8, height: 14)
            slot.labelLayer.position = CGPoint(x: boxWidth * 0.5, y: labelY)

            slot.labelBgLayer.cornerRadius = 5
            slot.labelBgLayer.bounds = CGRect(x: 0, y: 0, width: pillWidth, height: 17)
            slot.labelBgLayer.position = CGPoint(x: boxWidth * 0.5, y: labelY - 0.5)

            slot.container.addSublayer(slot.iconLayer)
            slot.container.addSublayer(slot.labelBgLayer)
            slot.container.addSublayer(slot.labelLayer)

            assignIcon(to: slot, for: item, scale: scale)

            nodesContainerLayer.addSublayer(slot.container)
            slots.append(slot)
        }
        updateNodeLabelAppearance()
        CATransaction.commit()
    }

    private func iconDisplaySize() -> CGFloat {
        let base = model.preferences.iconPoints(fullscreen: model.isFullscreen) * 0.72
        let densityFactor: CGFloat = items.count > 72 ? 0.88 : (items.count > 36 ? 0.94 : 1.0)
        return min(62, max(38, (base * densityFactor).rounded()))
    }

    private func assignIcon(to slot: NodeSlot, for item: LayoutItem, scale: CGFloat) {
        let feedback = model.dragFeedback(for: item.id)
        if item.kind == .folder {
            slot.iconLayer.contents = renderFolderCGImage(item: item, side: iconDisplaySize(), scale: scale)
            slot.feedbackCancellable = feedback.objectWillChange.sink { [weak self, weak slot] _ in
                guard let self, let slot else { return }
                DispatchQueue.main.async {
                    self.folderImageCache.removeValue(forKey: "\(item.id)-\(self.isDark)-\(Int(self.iconDisplaySize()))")
                    CATransaction.begin()
                    CATransaction.setDisableActions(true)
                    slot.iconLayer.contents = self.renderFolderCGImage(item: item, side: self.iconDisplaySize(), scale: scale)
                    CATransaction.commit()
                }
            }
            return
        }
        guard let appID = item.appID, let app = model.app(for: appID) else { return }
        let image = model.icon(for: app, notifying: feedback)
        slot.iconLayer.contents = image.cgImage(forProposedRect: nil, context: nil, hints: nil) ?? image
        slot.feedbackCancellable = feedback.objectWillChange.sink { [weak self, weak slot] _ in
            guard let self, let slot else { return }
            DispatchQueue.main.async {
                let updated = self.model.icon(for: app, notifying: feedback)
                CATransaction.begin()
                CATransaction.setDisableActions(true)
                slot.iconLayer.contents = updated.cgImage(forProposedRect: nil, context: nil, hints: nil) ?? updated
                CATransaction.commit()
            }
        }
    }

    private func renderFolderCGImage(item: LayoutItem, side: CGFloat, scale: CGFloat) -> CGImage? {
        let cacheKey = "\(item.id)-\(isDark)-\(Int(side))"
        if let cached = folderImageCache[cacheKey] { return cached }
        let px = Int((side * scale).rounded())
        guard px > 0, let ctx = CGContext(
            data: nil,
            width: px,
            height: px,
            bitsPerComponent: 8,
            bytesPerRow: 0,
            space: CGColorSpaceCreateDeviceRGB(),
            bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue
        ) else { return nil }

        ctx.scaleBy(x: scale, y: scale)
        let rect = CGRect(x: 1, y: 1, width: side - 2, height: side - 2)
        let path = CGPath(roundedRect: rect, cornerWidth: side * 0.22, cornerHeight: side * 0.22, transform: nil)
        ctx.addPath(path)
        ctx.setFillColor(isDark ? CGColor(gray: 0.24, alpha: 0.78) : CGColor(gray: 0.90, alpha: 0.88))
        ctx.fillPath()

        ctx.addPath(path)
        ctx.setStrokeColor(isDark ? CGColor(gray: 1, alpha: 0.24) : CGColor(gray: 0, alpha: 0.14))
        ctx.setLineWidth(1)
        ctx.strokePath()

        let visible = Array(item.children.prefix(9))
        let pad = side * 0.14
        let gap = side * 0.04
        let cell = (side - pad * 2 - gap * 2) / 3.0
        for (idx, childID) in visible.enumerated() {
            guard let app = model.app(for: childID) else { continue }
            let row = idx / 3
            let col = idx % 3
            let x = pad + CGFloat(col) * (cell + gap)
            let y = side - pad - cell - CGFloat(row) * (cell + gap)
            let nsImg = model.previewIcon(for: app, notifying: model.dragFeedback(for: item.id))
            if let cg = nsImg.cgImage(forProposedRect: nil, context: nil, hints: nil) {
                ctx.draw(cg, in: CGRect(x: x, y: y, width: cell, height: cell))
            }
        }
        let img = ctx.makeImage()
        if let img { folderImageCache[cacheKey] = img }
        return img
    }

    private func updateNodeLabelAppearance() {
        let fg = isDark ? NSColor(white: 0.96, alpha: 1).cgColor : NSColor(white: 0.08, alpha: 1).cgColor
        let bg = isDark
            ? CGColor(red: 0.08, green: 0.09, blue: 0.11, alpha: 0.72)
            : CGColor(red: 0.98, green: 0.99, blue: 1.0, alpha: 0.82)
        for slot in slots {
            slot.labelLayer.foregroundColor = fg
            slot.labelBgLayer.backgroundColor = bg
            slot.labelLayer.isHidden = !showNames
            slot.labelBgLayer.isHidden = !showNames
        }
    }

    // MARK: - Layout & Translucent Optical Crystal Orb Backdrop

    override func layout() {
        super.layout()
        CATransaction.begin()
        CATransaction.setDisableActions(true)
        sphereBackdropLayer.frame = bounds
        nodesContainerLayer.frame = bounds
        CATransaction.commit()

        updateBackdropIfNeeded()
        renderFrame()
    }

    override func updateTrackingAreas() {
        super.updateTrackingAreas()
        if let trackingArea { removeTrackingArea(trackingArea) }
        let area = NSTrackingArea(
            rect: bounds,
            options: [.activeInKeyWindow, .mouseMoved, .mouseEnteredAndExited, .inVisibleRect],
            owner: self,
            userInfo: nil
        )
        addTrackingArea(area)
        trackingArea = area
    }

    override func viewDidMoveToWindow() {
        super.viewDidMoveToWindow()
        if window == nil {
            stopAnimationLoop()
        } else {
            cachedBackdropDark = nil
            updateBackdropIfNeeded()
            renderFrame()
        }
    }

    private func sphereGeometry() -> (center: CGPoint, radius: CGFloat) {
        let w = bounds.width
        let h = bounds.height
        let center = CGPoint(x: w * 0.5, y: h * 0.455)
        let radius = max(88, min(w * 0.39, h * 0.405))
        return (center, radius)
    }

    /// Re-renders the pure, line-free translucent optical glass sphere ONLY on resize or theme change.
    /// Uses `startRadius: 0` and `[.drawsBeforeStartLocation, .drawsAfterEndLocation]` so the
    /// highlight origin is seamless with zero dark hole artifacts.
    private func updateBackdropIfNeeded() {
        let size = bounds.size
        guard size.width > 10, size.height > 10 else { return }
        if cachedBackdropSize == size, cachedBackdropDark == isDark { return }
        cachedBackdropSize = size
        cachedBackdropDark = isDark

        let scale = window?.backingScaleFactor ?? NSScreen.main?.backingScaleFactor ?? 2.0
        sphereBackdropLayer.contents = drawCrystalGlassOrb(size: size, scale: scale)
        sphereBackdropLayer.contentsScale = scale
    }

    private func drawCrystalGlassOrb(size: CGSize, scale: CGFloat) -> CGImage? {
        let pxW = Int((size.width * scale).rounded())
        let pxH = Int((size.height * scale).rounded())
        guard pxW > 0, pxH > 0, let ctx = CGContext(
            data: nil,
            width: pxW,
            height: pxH,
            bitsPerComponent: 8,
            bytesPerRow: 0,
            space: CGColorSpaceCreateDeviceRGB(),
            bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue
        ) else { return nil }

        // Flip context to match top-left flipped NSView coordinates.
        ctx.translateBy(x: 0, y: CGFloat(pxH))
        ctx.scaleBy(x: scale, y: -scale)

        let (center, radius) = sphereGeometry()
        let colorSpace = CGColorSpaceCreateDeviceRGB()

        // 1. Feather-soft contact shadow beneath the crystal sphere
        ctx.saveGState()
        let shadowY = center.y + radius * 1.07
        ctx.translateBy(x: center.x, y: shadowY)
        ctx.scaleBy(x: 1, y: 0.14)
        let shadowColors: [CGColor] = isDark
            ? [CGColor(gray: 0, alpha: 0.46), CGColor(gray: 0, alpha: 0.14), CGColor(gray: 0, alpha: 0)]
            : [CGColor(gray: 0.05, alpha: 0.14), CGColor(gray: 0.05, alpha: 0.04), CGColor(gray: 0.05, alpha: 0)]
        if let shadowGrad = CGGradient(colorsSpace: colorSpace, colors: shadowColors as CFArray, locations: [0, 0.55, 1]) {
            ctx.drawRadialGradient(
                shadowGrad,
                startCenter: .zero,
                startRadius: 0,
                endCenter: .zero,
                endRadius: radius * 0.82,
                options: [.drawsBeforeStartLocation]
            )
        }
        ctx.restoreGState()

        // 2. Translucent Optical Fresnel Glass Body (clear & airy center, luminous glass rim)
        let orbRect = CGRect(x: center.x - radius, y: center.y - radius, width: radius * 2, height: radius * 2)
        let spherePath = CGPath(ellipseIn: orbRect, transform: nil)

        ctx.saveGState()
        ctx.addPath(spherePath)
        ctx.clip()

        // Layer A: Airy transparent Fresnel glass body (extra-transparent core, luminous crystal rim)
        let bodyColors: [CGColor] = isDark
            ? [
                CGColor(red: 0.74, green: 0.80, blue: 0.90, alpha: 0.045),
                CGColor(red: 0.58, green: 0.65, blue: 0.78, alpha: 0.075),
                CGColor(red: 0.46, green: 0.53, blue: 0.66, alpha: 0.135),
                CGColor(red: 0.78, green: 0.86, blue: 0.98, alpha: 0.24),
                CGColor(red: 0.96, green: 0.98, blue: 1.00, alpha: 0.34)
            ]
            : [
                CGColor(red: 1.00, green: 1.00, blue: 1.00, alpha: 0.16),
                CGColor(red: 0.92, green: 0.94, blue: 0.98, alpha: 0.16),
                CGColor(red: 0.80, green: 0.84, blue: 0.91, alpha: 0.22),
                CGColor(red: 0.66, green: 0.72, blue: 0.82, alpha: 0.28),
                CGColor(red: 0.98, green: 0.99, blue: 1.00, alpha: 0.46)
            ]
        if let bodyGrad = CGGradient(colorsSpace: colorSpace, colors: bodyColors as CFArray, locations: [0.0, 0.48, 0.78, 0.94, 1.0]) {
            ctx.drawRadialGradient(
                bodyGrad,
                startCenter: center,
                startRadius: 0,
                endCenter: center,
                endRadius: radius,
                options: [.drawsBeforeStartLocation, .drawsAfterEndLocation]
            )
        }

        // Layer B: Soft overhead skylight specular glow (seamless startRadius = 0, zero hole!)
        let specOrigin = CGPoint(x: center.x - radius * 0.32, y: center.y - radius * 0.38)
        let specColors: [CGColor] = isDark
            ? [
                CGColor(red: 0.96, green: 0.98, blue: 1.00, alpha: 0.16),
                CGColor(red: 0.86, green: 0.91, blue: 0.98, alpha: 0.065),
                CGColor(red: 0.86, green: 0.91, blue: 0.98, alpha: 0.00)
            ]
            : [
                CGColor(red: 1.00, green: 1.00, blue: 1.00, alpha: 0.62),
                CGColor(red: 1.00, green: 1.00, blue: 1.00, alpha: 0.18),
                CGColor(red: 1.00, green: 1.00, blue: 1.00, alpha: 0.00)
            ]
        if let specGrad = CGGradient(colorsSpace: colorSpace, colors: specColors as CFArray, locations: [0.0, 0.45, 1.0]) {
            ctx.drawRadialGradient(
                specGrad,
                startCenter: specOrigin,
                startRadius: 0,
                endCenter: specOrigin,
                endRadius: radius * 0.88,
                options: [.drawsBeforeStartLocation]
            )
        }

        // Layer C: Gentle lower-right internal caustic bounce for crystal depth
        let causticOrigin = CGPoint(x: center.x + radius * 0.28, y: center.y + radius * 0.46)
        let causticColors: [CGColor] = isDark
            ? [
                CGColor(red: 0.72, green: 0.82, blue: 0.96, alpha: 0.11),
                CGColor(red: 0.72, green: 0.82, blue: 0.96, alpha: 0.00)
            ]
            : [
                CGColor(red: 0.85, green: 0.90, blue: 0.98, alpha: 0.24),
                CGColor(red: 0.85, green: 0.90, blue: 0.98, alpha: 0.00)
            ]
        if let causticGrad = CGGradient(colorsSpace: colorSpace, colors: causticColors as CFArray, locations: [0.0, 1.0]) {
            ctx.drawRadialGradient(
                causticGrad,
                startCenter: causticOrigin,
                startRadius: 0,
                endCenter: causticOrigin,
                endRadius: radius * 0.62,
                options: [.drawsBeforeStartLocation]
            )
        }
        ctx.restoreGState()

        // 3. Whisper-thin optical rim highlight (gives crisp crystal contour without heavy lines)
        ctx.saveGState()
        let rimPath = CGPath(ellipseIn: orbRect.insetBy(dx: 0.5, dy: 0.5), transform: nil)
        ctx.addPath(rimPath)
        ctx.setLineWidth(1.0)
        ctx.replacePathWithStrokedPath()
        ctx.clip()
        let rimColors: [CGColor] = isDark
            ? [
                CGColor(red: 1.0, green: 1.0, blue: 1.0, alpha: 0.34),
                CGColor(red: 0.82, green: 0.88, blue: 0.98, alpha: 0.14),
                CGColor(red: 1.0, green: 1.0, blue: 1.0, alpha: 0.06),
                CGColor(red: 0.86, green: 0.92, blue: 1.0, alpha: 0.18)
            ]
            : [
                CGColor(red: 1.0, green: 1.0, blue: 1.0, alpha: 0.90),
                CGColor(red: 0.55, green: 0.62, blue: 0.74, alpha: 0.22),
                CGColor(red: 0.40, green: 0.46, blue: 0.58, alpha: 0.14),
                CGColor(red: 0.85, green: 0.90, blue: 0.96, alpha: 0.45)
            ]
        if let rimGrad = CGGradient(colorsSpace: colorSpace, colors: rimColors as CFArray, locations: [0.0, 0.36, 0.70, 1.0]) {
            ctx.drawLinearGradient(
                rimGrad,
                start: CGPoint(x: center.x - radius, y: center.y - radius),
                end: CGPoint(x: center.x + radius, y: center.y + radius),
                options: []
            )
        }
        ctx.restoreGState()

        return ctx.makeImage()
    }

    // MARK: - Per-Frame GPU Render with Lens + Pointer Magnification

    func renderFrame() {
        guard bounds.width > 10, bounds.height > 10 else { return }
        let (center, radius) = sphereGeometry()

        let newFocus = SphereProjectionEngine.project(
            points: unitPoints,
            yaw: yaw,
            pitch: pitch,
            center: center,
            radius: radius,
            into: &projected
        )
        lockedIndex = newFocus

        CATransaction.begin()
        CATransaction.setDisableActions(true)

        let activeIdx = hoveredIndex ?? lockedIndex
        let labelThreshold: Double = items.count > 48 ? 0.76 : 0.60
        let hoverRadius: CGFloat = iconDisplaySize() * 2.15
        let usePointerMagnify = magnifyEnabled && !reduceMotion && !isDragging

        for i in slots.indices where i < projected.count {
            let p = projected[i]
            let slot = slots[i]
            if p.opacity <= 0.005 {
                if !slot.container.isHidden { slot.container.isHidden = true }
                continue
            }
            if slot.container.isHidden { slot.container.isHidden = false }

            let isHovered = (i == hoveredIndex) && p.isFront
            let isCenterFocus = (i == lockedIndex) && p.z > 0.25

            // Smooth pointer-proximity magnification (Dock-like optical swell) + center focus lift.
            var magnifyBoost: CGFloat = 1.0
            if usePointerMagnify, let ptr = pointerLocation, p.isFront {
                let dist = hypot(ptr.x - p.sx, ptr.y - p.sy)
                if dist < hoverRadius {
                    let norm = 1.0 - dist / hoverRadius
                    let smooth = norm * norm * (3.0 - 2.0 * norm)
                    magnifyBoost += 0.34 * smooth
                }
            }
            if isHovered {
                magnifyBoost = max(magnifyBoost, 1.32)
            } else if isCenterFocus && hoveredIndex == nil {
                magnifyBoost *= 1.12
            }

            let finalScale = p.scale * magnifyBoost
            slot.container.position = CGPoint(x: p.sx, y: p.sy)
            slot.container.transform = CATransform3DMakeScale(finalScale, finalScale, 1)
            slot.container.opacity = isHovered ? 1.0 : p.opacity
            slot.container.zPosition = isHovered
                ? 220
                : (isCenterFocus && hoveredIndex == nil
                    ? 170
                    : CGFloat(p.isFront ? 50.0 + p.z * 50.0 + Double(magnifyBoost - 1.0) * 40.0 : (p.z + 1.0) * 18.0))

            // Crisp floating shadow only on enlarged / hovered / center-focused icon.
            let elevated = isHovered || (isCenterFocus && hoveredIndex == nil)
            slot.iconLayer.shadowOpacity = elevated ? (isDark ? 0.45 : 0.24) : 0
            slot.iconLayer.shadowRadius = isHovered ? 9 : 6

            if showNames {
                let isActive = (i == activeIdx) && p.z > 0.12
                let showLabel = p.z > labelThreshold || isActive
                let labelAlpha: Float = showLabel
                    ? (isActive ? 1.0 : Float(min(1.0, (p.z - labelThreshold) / max(0.08, 1.0 - labelThreshold) * 1.35)))
                    : 0
                slot.labelLayer.opacity = labelAlpha
                slot.labelBgLayer.opacity = labelAlpha
            }
        }

        CATransaction.commit()

        let reported = hoveredIndex ?? newFocus
        if let reported, reported != lastReportedFocus {
            lastReportedFocus = reported
            onFocusedChanged?(reported)
        }
    }

    // MARK: - Animation Loop (On-Demand DisplayLink -> 0% Idle CPU)

    private func ensureAnimationLoopRunning() {
        if #available(macOS 14.0, *) {
            guard displayLinkObj == nil, window != nil else { return }
            lastTickTime = CACurrentMediaTime()
            let link = displayLink(target: self, selector: #selector(handleDisplayLink(_:)))
            link.add(to: .main, forMode: .common)
            displayLinkObj = link
        } else {
            guard fallbackTimer == nil, window != nil else { return }
            lastTickTime = CACurrentMediaTime()
            fallbackTimer = Timer.scheduledTimer(withTimeInterval: 1.0 / 60.0, repeats: true) { [weak self] _ in
                Task { @MainActor [weak self] in self?.stepAnimationTick(now: CACurrentMediaTime()) }
            }
        }
    }

    private func stopAnimationLoop() {
        if #available(macOS 14.0, *), let link = displayLinkObj as? CADisplayLink {
            link.invalidate()
        }
        displayLinkObj = nil
        fallbackTimer?.invalidate()
        fallbackTimer = nil
    }

    @available(macOS 14.0, *)
    @objc private func handleDisplayLink(_ link: CADisplayLink) {
        stepAnimationTick(now: link.timestamp)
    }

    private func stepAnimationTick(now: CFTimeInterval) {
        let dt = lastTickTime > 0 ? min(0.05, max(0.001, now - lastTickTime)) : (1.0 / 60.0)
        lastTickTime = now
        let keepRunning = advancePhysics(dt: dt)
        renderFrame()
        if !keepRunning && !isDragging {
            stopAnimationLoop()
        }
    }

    @discardableResult
    private func advancePhysics(dt: Double) -> Bool {
        if let ty = targetYaw, let tp = targetPitch {
            if reduceMotion {
                yaw = ty; pitch = tp
                targetYaw = nil; targetPitch = nil
                return false
            }
            let alpha = 1.0 - exp(-dt * 12.0)
            let dY = atan2(sin(ty - yaw), cos(ty - yaw))
            let dP = tp - pitch
            yaw += dY * alpha
            pitch = max(-SphereProjectionEngine.maxPitch, min(SphereProjectionEngine.maxPitch, pitch + dP * alpha))
            if abs(dY) < 0.002 && abs(dP) < 0.002 {
                yaw = ty; pitch = tp
                targetYaw = nil; targetPitch = nil
                return false
            }
            return true
        }

        if abs(velYaw) > 0.00015 || abs(velPitch) > 0.00015 {
            if reduceMotion {
                velYaw = 0; velPitch = 0
                return false
            }
            yaw += velYaw * dt * 60.0
            pitch = max(-SphereProjectionEngine.maxPitch, min(SphereProjectionEngine.maxPitch, pitch + velPitch * dt * 60.0))
            let decay = exp(-dt * 5.2)
            velYaw *= decay
            velPitch *= decay
            if abs(velYaw) <= 0.00015 && abs(velPitch) <= 0.00015 {
                velYaw = 0; velPitch = 0
                return false
            }
            return true
        }
        return false
    }

    /// Public benchmark hook: runs one complete real physics + projection + magnification +
    /// CoreAnimation `CATransaction` update and returns wall-clock duration in seconds.
    @discardableResult
    func benchmarkFrameStep(dt: Double = 1.0 / 120.0) -> TimeInterval {
        let start = CACurrentMediaTime()
        yaw += 0.018
        pitch = sin(yaw * 0.6) * 0.42
        renderFrame()
        return CACurrentMediaTime() - start
    }

    // MARK: - Pointer, Trackpad & Keyboard Controls

    func nudge(dx: CGFloat, dy: CGFloat) {
        velYaw = 0; velPitch = 0
        hoveredIndex = nil; pointerLocation = nil
        let step = 0.42
        let nextYaw = (targetYaw ?? yaw) + Double(dx) * step
        let nextPitch = max(-SphereProjectionEngine.maxPitch, min(SphereProjectionEngine.maxPitch, (targetPitch ?? pitch) + Double(dy) * step * 0.8))
        if reduceMotion {
            yaw = nextYaw; pitch = nextPitch
            targetYaw = nil; targetPitch = nil
            renderFrame()
        } else {
            targetYaw = nextYaw; targetPitch = nextPitch
            ensureAnimationLoopRunning()
        }
    }

    func resetOrientation() {
        velYaw = 0; velPitch = 0
        hoveredIndex = nil; pointerLocation = nil
        if reduceMotion {
            yaw = 0; pitch = 0
            targetYaw = nil; targetPitch = nil
            renderFrame()
        } else {
            targetYaw = 0; targetPitch = 0
            ensureAnimationLoopRunning()
        }
    }

    private func hitTestNode(at point: NSPoint) -> Int? {
        let halfHit = iconDisplaySize() * 0.60
        var bestIndex: Int?
        var bestZ = -Double.infinity
        for i in projected.indices {
            let p = projected[i]
            guard p.isFront else { continue }
            let r = halfHit * p.scale
            let dx = point.x - p.sx
            let dy = point.y - p.sy
            if dx * dx + dy * dy <= r * r, p.z > bestZ {
                bestZ = p.z
                bestIndex = i
            }
        }
        return bestIndex
    }

    override func mouseDown(with event: NSEvent) {
        let pt = convert(event.locationInWindow, from: nil)
        isDragging = true
        lastDragPoint = pt
        dragMovedDistance = 0
        velYaw = 0; velPitch = 0
        targetYaw = nil; targetPitch = nil
    }

    override func mouseDragged(with event: NSEvent) {
        guard isDragging else { return }
        let pt = convert(event.locationInWindow, from: nil)
        let dx = pt.x - lastDragPoint.x
        let dy = pt.y - lastDragPoint.y
        lastDragPoint = pt
        dragMovedDistance += hypot(dx, dy)
        hoveredIndex = nil
        pointerLocation = nil

        let gain = 0.0052 * (0.65 + sensitivity * 0.25)
        yaw += Double(dx) * gain
        pitch = max(-SphereProjectionEngine.maxPitch, min(SphereProjectionEngine.maxPitch, pitch - Double(dy) * gain))
        velYaw = Double(dx) * gain * 0.65
        velPitch = -Double(dy) * gain * 0.65
        renderFrame()
    }

    override func mouseUp(with event: NSEvent) {
        let wasClick = dragMovedDistance < 5.0
        isDragging = false
        let pt = convert(event.locationInWindow, from: nil)

        if wasClick, let hit = hitTestNode(at: pt), items.indices.contains(hit) {
            if event.modifierFlags.contains(.option) {
                let angles = SphereProjectionEngine.targetAngles(for: unitPoints[hit])
                targetYaw = angles.yaw
                targetPitch = angles.pitch
                ensureAnimationLoopRunning()
            } else {
                onActivate?(items[hit])
            }
            return
        }

        if !reduceMotion && (abs(velYaw) > 0.0002 || abs(velPitch) > 0.0002) {
            ensureAnimationLoopRunning()
        }
    }

    override func mouseMoved(with event: NSEvent) {
        guard !isDragging else { return }
        let pt = convert(event.locationInWindow, from: nil)
        pointerLocation = pt
        hoveredIndex = hitTestNode(at: pt)
        renderFrame()
    }

    override func mouseExited(with event: NSEvent) {
        if hoveredIndex != nil || pointerLocation != nil {
            hoveredIndex = nil
            pointerLocation = nil
            renderFrame()
        }
    }

    override func scrollWheel(with event: NSEvent) {
        targetYaw = nil; targetPitch = nil
        hoveredIndex = nil; pointerLocation = nil
        let dx = event.hasPreciseScrollingDeltas ? event.scrollingDeltaX : event.scrollingDeltaX * 14
        let dy = event.hasPreciseScrollingDeltas ? event.scrollingDeltaY : event.scrollingDeltaY * 14
        guard dx != 0 || dy != 0 else { return }

        let gain = 0.0042 * (0.55 + sensitivity * 0.35)
        yaw += Double(dx) * gain
        pitch = max(-SphereProjectionEngine.maxPitch, min(SphereProjectionEngine.maxPitch, pitch + Double(dy) * gain))
        if event.momentumPhase.isEmpty && !reduceMotion {
            velYaw = Double(dx) * gain * 0.35
            velPitch = Double(dy) * gain * 0.35
        }
        renderFrame()
        if event.phase.contains(.ended) && !reduceMotion {
            ensureAnimationLoopRunning()
        }
    }
}
