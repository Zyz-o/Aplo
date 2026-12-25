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

/// Pure, allocation-free 3D sphere projection and crosshair-locking engine.
/// Separated from AppKit layers so math and frame times can be unit-tested and benchmarked directly.
struct SphereProjectionEngine: Sendable {
    static let goldenAngle: Double = .pi * (3.0 - sqrt(5.0))
    static let maxPitch: Double = 1.18

    /// Evenly distributes `count` nodes on the unit sphere with index 0 facing directly
    /// toward the front crosshair `(0, 0, +1)` so priority items appear immediately.
    static func fibonacciPoints(count: Int) -> [SphereNodePoint] {
        guard count > 0 else { return [] }
        if count == 1 { return [SphereNodePoint(x: 0, y: 0, z: 1)] }
        var result: [SphereNodePoint] = []
        result.reserveCapacity(count)
        let denom = Double(count)
        for i in 0..<count {
            // Map index 0 straight to +Z front center, then spiral evenly toward -Z.
            let z: Double
            if i == 0 {
                z = 1.0
            } else {
                z = 1.0 - 2.0 * (Double(i) + 0.35) / denom
            }
            let clampedZ = max(-1.0, min(1.0, z))
            let r = sqrt(max(0.0, 1.0 - clampedZ * clampedZ))
            let theta = goldenAngle * Double(i)
            result.append(SphereNodePoint(x: cos(theta) * r, y: sin(theta) * r, z: clampedZ))
        }
        return result
    }

    /// Computes exact `(yaw, pitch)` angles that rotate `point` directly onto `(0, 0, +1)`
    /// (dead-center inside the crosshair locator).
    static func targetAngles(for point: SphereNodePoint) -> (yaw: Double, pitch: Double) {
        let yaw = atan2(-point.x, point.z)
        let horizontal = hypot(point.x, point.z)
        let pitch = max(-maxPitch, min(maxPitch, atan2(point.y, horizontal)))
        return (yaw, pitch)
    }

    /// Projects all unit-sphere points into view coordinates, writing into a reused buffer
    /// to avoid heap allocations during 120Hz spinning. Returns the index of the front-facing
    /// node closest to the central crosshair `(cx, cy)`.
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
        let fov = Double(radius) * 3.25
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

            let depthNorm = (z2 + 1.0) * 0.5
            let scale = CGFloat(0.56 + depthNorm * 0.48)
            let isFront = z2 >= -0.02
            // Smooth horizon fade-out across [-0.14, +0.08] eliminates cluttered back-hemisphere ghosts.
            let opacity: Float
            if z2 <= -0.14 {
                opacity = 0
            } else if z2 < 0.08 {
                opacity = Float((z2 + 0.14) / 0.22 * 0.38)
            } else {
                opacity = Float(0.38 + min(1.0, (z2 - 0.08) / 0.92) * 0.62)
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

/// Lightweight SwiftUI wrapper hosting the GPU-composited AppKit 3D sphere canvas
/// plus a quiet crosshair-locked HUD bar that only updates when the locked app changes.
struct LauncherSphereView: View {
    @ObservedObject var model: LauncherModel
    let launch: (InstalledApp) -> Void
    @Environment(\.colorScheme) private var scheme
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var lockedIndex: Int = 0
    @State private var resetTrigger: Int = 0

    private var items: [LayoutItem] { model.containerItems }
    private var lockedItem: LayoutItem? {
        items.indices.contains(lockedIndex) ? items[lockedIndex] : items.first
    }

    var body: some View {
        ZStack(alignment: .bottom) {
            LauncherSphereRepresentable(
                model: model,
                items: items,
                isDark: scheme == .dark,
                reduceMotion: reduceMotion || !model.preferences.animationsEnabled,
                showNames: model.preferences.showNames,
                sensitivity: model.preferences.gestureSensitivity,
                nudgeToken: model.sphereNudgeGeneration,
                nudgeDelta: model.sphereNudgeDelta,
                resetToken: resetTrigger,
                onLockedChanged: { idx in
                    if lockedIndex != idx {
                        lockedIndex = idx
                        model.select(idx)
                    }
                },
                onActivate: { item in
                    activate(item)
                }
            )
            .frame(maxWidth: .infinity, maxHeight: .infinity)

            if let lockedItem {
                crosshairHUD(for: lockedItem)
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

    private func crosshairHUD(for item: LayoutItem) -> some View {
        let shape = RoundedRectangle(cornerRadius: 10, style: .continuous)
        return HStack(spacing: 12) {
            HStack(spacing: 7) {
                Image(systemName: "scope")
                    .font(.system(size: 11.5, weight: .semibold))
                    .foregroundStyle(model.accentColor)
                Text(model.name(for: item))
                    .font(.system(size: 13, weight: .semibold))
                    .foregroundStyle(.primary)
                    .lineLimit(1)
            }

            Text("\(min(items.count, lockedIndex + 1)) / \(items.count)")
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
                ? Color(red: 0.10, green: 0.11, blue: 0.13).opacity(0.86)
                : Color.white.opacity(0.88),
            in: shape
        )
        .overlay(
            shape.strokeBorder(
                scheme == .dark ? Color.white.opacity(0.14) : Color.primary.opacity(0.11),
                lineWidth: 1
            )
        )
        .shadow(color: .black.opacity(scheme == .dark ? 0.34 : 0.09), radius: 10, y: 4)
    }
}

private struct LauncherSphereRepresentable: NSViewRepresentable {
    let model: LauncherModel
    let items: [LayoutItem]
    let isDark: Bool
    let reduceMotion: Bool
    let showNames: Bool
    let sensitivity: Double
    let nudgeToken: Int
    let nudgeDelta: CGPoint
    let resetToken: Int
    let onLockedChanged: (Int) -> Void
    let onActivate: (LayoutItem) -> Void

    func makeNSView(context: Context) -> LauncherSphereNSView {
        let view = LauncherSphereNSView(model: model)
        view.onLockedChanged = onLockedChanged
        view.onActivate = onActivate
        view.configure(
            items: items,
            isDark: isDark,
            reduceMotion: reduceMotion,
            showNames: showNames,
            sensitivity: sensitivity
        )
        return view
    }

    func updateNSView(_ view: LauncherSphereNSView, context: Context) {
        view.onLockedChanged = onLockedChanged
        view.onActivate = onActivate
        view.configure(
            items: items,
            isDark: isDark,
            reduceMotion: reduceMotion,
            showNames: showNames,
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

/// Native GPU-composited `NSView` rendering the 3D rotating sphere, geodesic grid,
/// precision crosshair locator (`十字定位`), and Retina icon layers at up to 120Hz.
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
    var onLockedChanged: ((Int) -> Void)?
    var onActivate: ((LayoutItem) -> Void)?

    private var items: [LayoutItem] = []
    private var itemIDs: [String] = []
    private var unitPoints: [SphereNodePoint] = []
    private var projected: ContiguousArray<SphereProjectedNode> = []
    private var slots: [NodeSlot] = []

    // CoreAnimation layer hierarchy (all GPU composited).
    private let sphereBackdropLayer = CALayer()
    private let backWireframeLayer = CAShapeLayer()
    private let frontWireframeLayer = CAShapeLayer()
    private let nodesContainerLayer = CALayer()
    private let crosshairOverlayLayer = CALayer()
    private let reticleLayer = CAShapeLayer()
    private let reticleTicksLayer = CAShapeLayer()

    // Rotation & inertial physics state.
    private(set) var yaw: Double = 0
    private(set) var pitch: Double = 0
    private var velYaw: Double = 0
    private var velPitch: Double = 0
    private var targetYaw: Double?
    private var targetPitch: Double?
    private var lastTickTime: CFTimeInterval = 0

    // Interaction state.
    private var isDragging = false
    private var dragStartPoint: NSPoint = .zero
    private var lastDragPoint: NSPoint = .zero
    private var dragMovedDistance: CGFloat = 0
    private var hoveredIndex: Int?
    private(set) var lockedIndex: Int?
    private var lastReportedLock: Int?

    // Visual config.
    private var isDark = true
    private var reduceMotion = false
    private var showNames = true
    private var sensitivity: Double = 1.6
    private var cachedBackdropSize: CGSize = .zero
    private var cachedBackdropDark: Bool?
    private var cachedAccentCG: CGColor = NSColor.systemTeal.cgColor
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
        backWireframeLayer.fillColor = nil
        backWireframeLayer.lineWidth = 0.75
        backWireframeLayer.zPosition = 5

        frontWireframeLayer.fillColor = nil
        frontWireframeLayer.lineWidth = 0.95
        frontWireframeLayer.zPosition = 12

        nodesContainerLayer.zPosition = 50

        // Calibrated crosshair axes sit cleanly on the optical glass plane just behind front icons,
        // while the accent lock-on crosshair brackets frame the focused icon above everything.
        crosshairOverlayLayer.zPosition = 28

        reticleLayer.fillColor = nil
        reticleLayer.lineWidth = 1.15
        reticleLayer.lineDashPattern = [4, 4]
        reticleLayer.zPosition = 130

        reticleTicksLayer.fillColor = nil
        reticleTicksLayer.lineWidth = 1.5
        reticleTicksLayer.zPosition = 132

        root.addSublayer(sphereBackdropLayer)
        root.addSublayer(backWireframeLayer)
        root.addSublayer(frontWireframeLayer)
        root.addSublayer(crosshairOverlayLayer)
        root.addSublayer(nodesContainerLayer)
        root.addSublayer(reticleLayer)
        root.addSublayer(reticleTicksLayer)
    }

    func configure(
        items newItems: [LayoutItem],
        isDark: Bool,
        reduceMotion: Bool,
        showNames: Bool,
        sensitivity: Double
    ) {
        let appearanceChanged = self.isDark != isDark || self.showNames != showNames
        self.isDark = isDark
        self.reduceMotion = reduceMotion
        self.showNames = showNames
        self.sensitivity = sensitivity
        self.cachedAccentCG = resolvedAccentCGColor(dark: isDark)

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

    private func resolvedAccentCGColor(dark: Bool) -> CGColor {
        let appearance = NSAppearance(named: dark ? .darkAqua : .aqua)
        var result: CGColor = NSColor.systemTeal.cgColor
        appearance?.performAsCurrentDrawingAppearance {
            result = NSColor(model.accentColor).cgColor
        }
        return result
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

            // Icon sits dead-center inside container so (p.sx, p.sy) aligns identically with the crosshair reticle.
            slot.iconLayer.bounds = CGRect(x: 0, y: 0, width: iconSide, height: iconSide)
            slot.iconLayer.position = CGPoint(x: boxWidth * 0.5, y: boxHeight * 0.5)
            slot.iconLayer.contentsGravity = .resizeAspect
            slot.iconLayer.contentsScale = scale
            slot.iconLayer.isGeometryFlipped = false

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
        let base = model.preferences.iconPoints(fullscreen: model.isFullscreen) * 0.68
        let densityFactor: CGFloat = items.count > 72 ? 0.86 : (items.count > 36 ? 0.92 : 1.0)
        return min(56, max(34, (base * densityFactor).rounded()))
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
        // Flip for AppKit-like top-left drawing inside the folder preview.
        let rect = CGRect(x: 1, y: 1, width: side - 2, height: side - 2)
        let path = CGPath(roundedRect: rect, cornerWidth: side * 0.22, cornerHeight: side * 0.22, transform: nil)
        ctx.addPath(path)
        ctx.setFillColor(isDark ? CGColor(gray: 0.24, alpha: 0.85) : CGColor(gray: 0.90, alpha: 0.92))
        ctx.fillPath()

        ctx.addPath(path)
        ctx.setStrokeColor(isDark ? CGColor(gray: 1, alpha: 0.26) : CGColor(gray: 0, alpha: 0.16))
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
            ? CGColor(red: 0.08, green: 0.09, blue: 0.11, alpha: 0.78)
            : CGColor(red: 0.98, green: 0.99, blue: 1.0, alpha: 0.82)
        for slot in slots {
            slot.labelLayer.foregroundColor = fg
            slot.labelBgLayer.backgroundColor = bg
            slot.labelLayer.isHidden = !showNames
            slot.labelBgLayer.isHidden = !showNames
        }
    }

    // MARK: - Layout & Static Backdrop Caching

    override func layout() {
        super.layout()
        CATransaction.begin()
        CATransaction.setDisableActions(true)
        sphereBackdropLayer.frame = bounds
        backWireframeLayer.frame = bounds
        frontWireframeLayer.frame = bounds
        nodesContainerLayer.frame = bounds
        crosshairOverlayLayer.frame = bounds
        reticleLayer.frame = bounds
        reticleTicksLayer.frame = bounds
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
        let center = CGPoint(x: w * 0.5, y: h * 0.45)
        let radius = max(84, min(w * 0.37, h * 0.385))
        return (center, radius)
    }

    /// Re-renders the static sphere dome + machined meridian cradle + fixed precision
    /// crosshair (`十字定位`) ONLY on resize or dark/light mode change -> 0.00ms during rotation.
    private func updateBackdropIfNeeded() {
        let size = bounds.size
        guard size.width > 10, size.height > 10 else { return }
        if cachedBackdropSize == size, cachedBackdropDark == isDark { return }
        cachedBackdropSize = size
        cachedBackdropDark = isDark

        let scale = window?.backingScaleFactor ?? NSScreen.main?.backingScaleFactor ?? 2.0
        sphereBackdropLayer.contents = drawStaticSphereBackdrop(size: size, scale: scale)
        sphereBackdropLayer.contentsScale = scale

        crosshairOverlayLayer.contents = drawStaticCrosshairOverlay(size: size, scale: scale)
        crosshairOverlayLayer.contentsScale = scale
    }

    private func drawStaticSphereBackdrop(size: CGSize, scale: CGFloat) -> CGImage? {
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

        // 1. Soft offset ambient floor shadow
        ctx.saveGState()
        let shadowX = center.x + radius * 0.06
        let shadowY = center.y + radius * 1.09
        ctx.translateBy(x: shadowX, y: shadowY)
        ctx.scaleBy(x: 1, y: 0.16)
        let shadowColors: [CGColor] = isDark
            ? [CGColor(gray: 0, alpha: 0.62), CGColor(gray: 0, alpha: 0.18), CGColor(gray: 0, alpha: 0)]
            : [CGColor(gray: 0.05, alpha: 0.16), CGColor(gray: 0.05, alpha: 0.04), CGColor(gray: 0.05, alpha: 0)]
        if let shadowGrad = CGGradient(colorsSpace: colorSpace, colors: shadowColors as CFArray, locations: [0, 0.55, 1]) {
            ctx.drawRadialGradient(shadowGrad, startCenter: .zero, startRadius: radius * 0.05, endCenter: .zero, endRadius: radius * 0.86, options: [])
        }
        ctx.restoreGState()

        // 2. Machined titanium half-meridian desk cradle with degree ticks
        ctx.saveGState()
        ctx.translateBy(x: center.x, y: center.y)
        ctx.rotate(by: 14.0 * .pi / 180.0)

        let cradleR = radius * 1.095
        ctx.setStrokeColor(isDark ? CGColor(gray: 1, alpha: 0.08) : CGColor(gray: 0.05, alpha: 0.08))
        ctx.setLineWidth(1)
        ctx.addArc(center: .zero, radius: cradleR, startAngle: 0, endAngle: .pi * 2, clockwise: false)
        ctx.strokePath()

        ctx.setStrokeColor(isDark ? CGColor(gray: 1, alpha: 0.24) : CGColor(gray: 0.05, alpha: 0.24))
        ctx.setLineWidth(1.4)
        ctx.addArc(center: .zero, radius: cradleR, startAngle: -.pi * 0.5, endAngle: .pi * 0.5, clockwise: false)
        ctx.strokePath()

        for deg in stride(from: -75, through: 75, by: 15) {
            let rad = CGFloat(deg) * .pi / 180.0
            let major = deg % 30 == 0
            let rIn = radius * (major ? 1.064 : 1.078)
            ctx.move(to: CGPoint(x: cos(rad) * rIn, y: sin(rad) * rIn))
            ctx.addLine(to: CGPoint(x: cos(rad) * cradleR, y: sin(rad) * cradleR))
            ctx.setStrokeColor(isDark
                ? CGColor(gray: 1, alpha: major ? 0.34 : 0.14)
                : CGColor(gray: 0.05, alpha: major ? 0.34 : 0.14))
            ctx.setLineWidth(major ? 1.15 : 0.75)
            ctx.strokePath()
        }

        // North/south axial pins
        for dir: CGFloat in [-1, 1] {
            ctx.move(to: CGPoint(x: 0, y: dir * radius))
            ctx.addLine(to: CGPoint(x: 0, y: dir * (radius * 1.115)))
            ctx.setStrokeColor(isDark ? CGColor(gray: 1, alpha: 0.38) : CGColor(gray: 0.05, alpha: 0.38))
            ctx.setLineWidth(1.4)
            ctx.strokePath()

            ctx.setFillColor(isDark ? CGColor(gray: 0.94, alpha: 0.86) : CGColor(gray: 0.10, alpha: 0.72))
            ctx.fillEllipse(in: CGRect(x: -2.2, y: dir * cradleR - 2.2, width: 4.4, height: 4.4))
        }
        ctx.restoreGState()

        // 3. Softened Brushed Graphite-Slate Sphere Core ("颜色不要太深": luminous, not pitch black)
        ctx.saveGState()
        let spherePath = CGPath(ellipseIn: CGRect(x: center.x - radius, y: center.y - radius, width: radius * 2, height: radius * 2), transform: nil)
        ctx.addPath(spherePath)
        ctx.clip()

        let lightOrigin = CGPoint(x: center.x - radius * 0.34, y: center.y - radius * 0.36)
        let domeColors: [CGColor] = isDark
            ? [
                CGColor(red: 0.39, green: 0.43, blue: 0.50, alpha: 0.74),
                CGColor(red: 0.22, green: 0.245, blue: 0.295, alpha: 0.80),
                CGColor(red: 0.125, green: 0.14, blue: 0.175, alpha: 0.84),
                CGColor(red: 0.175, green: 0.195, blue: 0.24, alpha: 0.82),
                CGColor(red: 0.94, green: 0.96, blue: 1.0, alpha: 0.26)
            ]
            : [
                CGColor(red: 1.0, green: 1.0, blue: 1.0, alpha: 0.92),
                CGColor(red: 0.92, green: 0.935, blue: 0.96, alpha: 0.86),
                CGColor(red: 0.82, green: 0.845, blue: 0.89, alpha: 0.86),
                CGColor(red: 0.88, green: 0.90, blue: 0.935, alpha: 0.84),
                CGColor(red: 0.10, green: 0.12, blue: 0.16, alpha: 0.16)
            ]
        if let grad = CGGradient(colorsSpace: colorSpace, colors: domeColors as CFArray, locations: [0, 0.30, 0.74, 0.94, 1.0]) {
            ctx.drawRadialGradient(grad, startCenter: lightOrigin, startRadius: radius * 0.04, endCenter: center, endRadius: radius * 1.01, options: [.drawsAfterEndLocation])
        }
        ctx.restoreGState()

        // 4. Directional specular rim stroke
        ctx.saveGState()
        ctx.addPath(spherePath)
        ctx.setLineWidth(1.35)
        ctx.setStrokeColor(isDark ? CGColor(gray: 1, alpha: 0.30) : CGColor(gray: 0.08, alpha: 0.22))
        ctx.strokePath()
        ctx.restoreGState()

        return ctx.makeImage()
    }

    /// Draws the fixed central optical precision crosshair (`十字定位`) above the icons
    /// with low-opacity calibrated axes and an open center reticle aperture.
    private func drawStaticCrosshairOverlay(size: CGSize, scale: CGFloat) -> CGImage? {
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

        ctx.translateBy(x: 0, y: CGFloat(pxH))
        ctx.scaleBy(x: scale, y: -scale)

        let (center, radius) = sphereGeometry()
        let gap: CGFloat = 16
        let extent: CGFloat = radius * 0.95

        // Calibrated horizontal & vertical hairlines
        ctx.setStrokeColor(isDark ? CGColor(gray: 0.96, alpha: 0.17) : CGColor(gray: 0.08, alpha: 0.17))
        ctx.setLineWidth(1.0)
        ctx.move(to: CGPoint(x: center.x - extent, y: center.y))
        ctx.addLine(to: CGPoint(x: center.x - gap, y: center.y))
        ctx.move(to: CGPoint(x: center.x + gap, y: center.y))
        ctx.addLine(to: CGPoint(x: center.x + extent, y: center.y))
        ctx.move(to: CGPoint(x: center.x, y: center.y - extent))
        ctx.addLine(to: CGPoint(x: center.x, y: center.y - gap))
        ctx.move(to: CGPoint(x: center.x, y: center.y + gap))
        ctx.addLine(to: CGPoint(x: center.x, y: center.y + extent))
        ctx.strokePath()

        // Minor calibration ticks along the axes (35% and 70% of radius)
        ctx.setStrokeColor(isDark ? CGColor(gray: 0.96, alpha: 0.24) : CGColor(gray: 0.08, alpha: 0.22))
        for frac: CGFloat in [0.35, 0.70] {
            let d = radius * frac
            let t: CGFloat = 3.5
            for sign: CGFloat in [-1, 1] {
                ctx.move(to: CGPoint(x: center.x + sign * d, y: center.y - t))
                ctx.addLine(to: CGPoint(x: center.x + sign * d, y: center.y + t))
                ctx.move(to: CGPoint(x: center.x - t, y: center.y + sign * d))
                ctx.addLine(to: CGPoint(x: center.x + t, y: center.y + sign * d))
            }
        }
        ctx.strokePath()

        // Central open reticle ring + 4 cardinal crosshair notches
        ctx.setStrokeColor(isDark ? CGColor(gray: 0.97, alpha: 0.38) : CGColor(gray: 0.08, alpha: 0.34))
        ctx.setLineWidth(1.15)
        ctx.addArc(center: center, radius: 11, startAngle: 0, endAngle: .pi * 2, clockwise: false)
        ctx.strokePath()

        for (dx, dy): (CGFloat, CGFloat) in [(-1, 0), (1, 0), (0, -1), (0, 1)] {
            ctx.move(to: CGPoint(x: center.x + dx * 7, y: center.y + dy * 7))
            ctx.addLine(to: CGPoint(x: center.x + dx * 15, y: center.y + dy * 15))
        }
        ctx.strokePath()

        return ctx.makeImage()
    }

    // MARK: - Per-Frame GPU Render & Geodesic Wireframe

    func renderFrame() {
        guard bounds.width > 10, bounds.height > 10 else { return }
        let (center, radius) = sphereGeometry()

        let newLock = SphereProjectionEngine.project(
            points: unitPoints,
            yaw: yaw,
            pitch: pitch,
            center: center,
            radius: radius,
            into: &projected
        )
        lockedIndex = newLock

        CATransaction.begin()
        CATransaction.setDisableActions(true)

        updateWireframePaths(center: center, radius: radius)

        let focusIdx = hoveredIndex ?? lockedIndex
        let labelThreshold: Double = items.count > 48 ? 0.78 : 0.62
        for i in slots.indices where i < projected.count {
            let p = projected[i]
            let slot = slots[i]
            if p.opacity <= 0.005 {
                if !slot.container.isHidden { slot.container.isHidden = true }
                continue
            }
            if slot.container.isHidden { slot.container.isHidden = false }

            let isFocused = (i == focusIdx) && p.z > 0.15
            let scale = isFocused ? p.scale * 1.12 : p.scale

            slot.container.position = CGPoint(x: p.sx, y: p.sy)
            slot.container.transform = CATransform3DMakeScale(scale, scale, 1)
            slot.container.opacity = p.opacity
            slot.container.zPosition = CGFloat(p.isFront ? 50.0 + p.z * 50.0 : (p.z + 1.0) * 18.0)

            if showNames {
                let showLabel = p.z > labelThreshold || isFocused
                let labelAlpha: Float = showLabel
                    ? (isFocused ? 1.0 : Float(min(1.0, (p.z - labelThreshold) / max(0.08, 1.0 - labelThreshold) * 1.35)))
                    : 0
                slot.labelLayer.opacity = labelAlpha
                slot.labelBgLayer.opacity = labelAlpha
            }
        }

        updateTargetReticle(focusIndex: focusIdx)

        CATransaction.commit()

        if let newLock, newLock != lastReportedLock {
            lastReportedLock = newLock
            onLockedChanged?(newLock)
        }
    }

    private func updateWireframePaths(center: CGPoint, radius: CGFloat) {
        let frontPath = CGMutablePath()
        let backPath = CGMutablePath()

        let cosY = cos(yaw), sinY = sin(yaw)
        let cosX = cos(pitch), sinX = sin(pitch)
        let fov = Double(radius) * 3.25
        let r = Double(radius)

        @inline(__always)
        func proj(_ x0: Double, _ y0: Double, _ z0: Double) -> (CGPoint, Double) {
            let x1 = x0 * cosY + z0 * sinY
            let z1 = -x0 * sinY + z0 * cosY
            let y2 = y0 * cosX - z1 * sinX
            let z2 = y0 * sinX + z1 * cosX
            let persp = fov / max(1.0, fov - z2 * r)
            return (CGPoint(x: center.x + CGFloat(x1 * r * persp), y: center.y + CGFloat(y2 * r * persp)), z2)
        }

        // 5 latitude parallels (24 segments each -> fast, smooth curves)
        for lat in [-60.0, -30.0, 0.0, 30.0, 60.0] {
            let rad = lat * .pi / 180.0
            let y0 = -sin(rad)
            let rLat = cos(rad)
            var prev = proj(rLat, y0, 0)
            for s in 1...28 {
                let lon = Double(s) / 28.0 * .pi * 2.0
                let cur = proj(cos(lon) * rLat, y0, sin(lon) * rLat)
                let target = (prev.1 + cur.1) >= 0 ? frontPath : backPath
                target.move(to: prev.0)
                target.addLine(to: cur.0)
                prev = cur
            }
        }

        // 8 longitude meridians (20 segments each)
        for m in 0..<8 {
            let lon = Double(m) * (.pi / 4.0)
            let cosL = cos(lon), sinL = sin(lon)
            var prev = proj(0, 1, 0)
            for s in 1...20 {
                let phi = -.pi * 0.5 + Double(s) / 20.0 * .pi
                let rPhi = cos(phi)
                let cur = proj(cosL * rPhi, -sin(phi), sinL * rPhi)
                let target = (prev.1 + cur.1) >= 0 ? frontPath : backPath
                target.move(to: prev.0)
                target.addLine(to: cur.0)
                prev = cur
            }
        }

        frontWireframeLayer.strokeColor = isDark ? CGColor(gray: 1, alpha: 0.16) : CGColor(gray: 0.08, alpha: 0.16)
        backWireframeLayer.strokeColor = isDark ? CGColor(gray: 1, alpha: 0.045) : CGColor(gray: 0.08, alpha: 0.045)
        frontWireframeLayer.path = frontPath
        backWireframeLayer.path = backPath
    }

    private func updateTargetReticle(focusIndex: Int?) {
        guard let idx = focusIndex, idx < projected.count, projected[idx].z > 0.15 else {
            reticleLayer.path = nil
            reticleTicksLayer.path = nil
            return
        }
        let p = projected[idx]
        let r: CGFloat = iconDisplaySize() * 0.62 * p.scale
        let circle = CGPath(ellipseIn: CGRect(x: p.sx - r, y: p.sy - r, width: r * 2, height: r * 2), transform: nil)
        reticleLayer.strokeColor = cachedAccentCG.copy(alpha: 0.72) ?? cachedAccentCG
        reticleLayer.path = circle

        let ticks = CGMutablePath()
        for (dx, dy): (CGFloat, CGFloat) in [(-1, 0), (1, 0), (0, -1), (0, 1)] {
            ticks.move(to: CGPoint(x: p.sx + dx * (r - 3.5), y: p.sy + dy * (r - 3.5)))
            ticks.addLine(to: CGPoint(x: p.sx + dx * (r + 5.5), y: p.sy + dy * (r + 5.5)))
        }
        reticleTicksLayer.strokeColor = cachedAccentCG
        reticleTicksLayer.path = ticks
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

    /// Public benchmark hook: runs one complete real physics + projection + wireframe +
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
        let halfHit = iconDisplaySize() * 0.56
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
        dragStartPoint = pt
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
        let hit = hitTestNode(at: pt)
        if hit != hoveredIndex {
            hoveredIndex = hit
            renderFrame()
        }
    }

    override func mouseExited(with event: NSEvent) {
        if hoveredIndex != nil {
            hoveredIndex = nil
            renderFrame()
        }
    }

    override func scrollWheel(with event: NSEvent) {
        targetYaw = nil; targetPitch = nil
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
