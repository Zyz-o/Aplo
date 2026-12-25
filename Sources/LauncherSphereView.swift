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

/// Per-frame perspective-projected node state in view coordinates plus rotated unit normal
/// so each icon conforms tangentially to the 3D curvature of the sphere surface.
struct SphereProjectedNode: Sendable {
    var sx: CGFloat = 0
    var sy: CGFloat = 0
    var nx: Double = 0
    var ny: Double = 0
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

    /// Computes exact `(yaw, pitch)` angles that rotate `point` directly onto `(0, 0, +1)`.
    static func targetAngles(for point: SphereNodePoint) -> (yaw: Double, pitch: Double) {
        let yaw = atan2(-point.x, point.z)
        let horizontal = hypot(point.x, point.z)
        let pitch = max(-maxPitch, min(maxPitch, atan2(point.y, horizontal)))
        return (yaw, pitch)
    }

    /// Projects all unit-sphere points into view coordinates with optical center magnification
    /// and outputs each node's rotated unit surface normal `(nx, ny, z)`.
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
        let fov = Double(radius) * 2.55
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

            // Richer 3D depth magnification: recedes deeper around the invisible limb
            // and swells boldly toward the viewer at the front apex.
            let frontNorm = max(0.0, min(1.0, (z2 + 0.10) / 1.10))
            let lensCurve = frontNorm * frontNorm * (3.0 - 2.0 * frontNorm)
            let centerBoost = pow(max(0.0, z2), 2.6) * 0.28
            let scale = CGFloat(0.44 + lensCurve * 0.62 + centerBoost)

            // Keep front-hemisphere icons at full crisp 1.0 opacity (zero foggy washout);
            // fade cleanly only along the outer curved horizon limb [-0.10, +0.26].
            let isFront = z2 >= -0.02
            let opacity: Float
            if z2 <= -0.10 {
                opacity = 0
            } else if z2 < 0.26 {
                let t = (z2 + 0.10) / 0.36
                opacity = Float(t * t * (3.0 - 2.0 * t))
            } else {
                opacity = 1.0
            }

            buffer[i] = SphereProjectedNode(
                sx: sx,
                sy: sy,
                nx: x2,
                ny: y2,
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
            }
            .settingsButton(.accent(model.accentColor), compact: true)

            Button {
                resetTrigger &+= 1
            } label: {
                Image(systemName: "arrow.counterclockwise")
                    .font(.system(size: 11, weight: .semibold))
            }
            .settingsButton(.secondary, compact: true)
            .help(model.text("复位球体视角"))
            .accessibilityLabel(model.text("复位球体视角"))
        }
        .padding(.horizontal, 12)
        .padding(.vertical, 8)
        .background(
            scheme == .dark
                ? Color(red: 0.095, green: 0.100, blue: 0.115).opacity(0.92)
                : Color.white.opacity(0.92),
            in: shape
        )
        .overlay(
            shape.strokeBorder(
                scheme == .dark ? Color.white.opacity(0.12) : Color.primary.opacity(0.10),
                lineWidth: 1
            )
        )
        .shadow(color: .black.opacity(scheme == .dark ? 0.30 : 0.08), radius: 8, y: 3)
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

/// Native GPU-composited `NSView` rendering a borderless 3D spherical cloud of app icons
/// where every icon wraps tangentially onto the curved spherical surface with
/// Retina peak-resolution trilinear filtering (never upscaled blurry) at 120Hz.
@MainActor
final class LauncherSphereNSView: NSView {
    /// Layers are authored at `peakDesignScale` (1.75x) so even at maximum center + hover
    /// magnification, CoreAnimation scales <= 1.0x with GPU trilinear mipmaps — zero upscale blur.
    private static let peakDesignScale: CGFloat = 1.75
    /// Depth offsets (in peak-design points along -Z) forming a solid 3D machined tile slab.
    private static let extrusionDepths: [CGFloat] = [-2.2, -4.4, -6.6, -8.8]

    private final class NodeSlot {
        let container = CATransformLayer()
        let extrusionLayers: [CALayer] = (0..<4).map { _ in CALayer() }
        let iconLayer = CALayer()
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

    // Borderless GPU-composited node layer directly over the native window backdrop.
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
    private var trackingArea: NSTrackingArea?

    // Display-synced animation timer (CADisplayLink on macOS 14+, Timer fallback on macOS 13).
    private var displayLinkObj: Any?
    private var fallbackTimer: Timer?
    private var folderImageCache: [String: CGImage] = [:]
    private var sculptedIconCache: [String: (front: CGImage, side: CGImage)] = [:]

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
        root.backgroundColor = nil

        nodesContainerLayer.zPosition = 50
        nodesContainerLayer.masksToBounds = false
        nodesContainerLayer.backgroundColor = nil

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
            sculptedIconCache.removeAll(keepingCapacity: true)
            folderImageCache.removeAll(keepingCapacity: true)
            let screenScale = window?.backingScaleFactor ?? NSScreen.main?.backingScaleFactor ?? 2.0
            let peakSide = (iconDisplaySize() * Self.peakDesignScale).rounded()
            CATransaction.begin()
            CATransaction.setDisableActions(true)
            for (idx, slot) in slots.enumerated() where idx < items.count {
                assignIcon(to: slot, for: items[idx], scale: screenScale, peakSide: peakSide)
            }
            updateNodeLabelAppearance()
            CATransaction.commit()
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
        sculptedIconCache.removeAll(keepingCapacity: true)

        let screenScale = window?.backingScaleFactor ?? NSScreen.main?.backingScaleFactor ?? 2.0
        let peak = Self.peakDesignScale
        let baseSide = iconDisplaySize()
        let peakSide = (baseSide * peak).rounded()
        let peakFontSize = (11.2 * peak).rounded()
        let peakFont = NSFont.systemFont(ofSize: peakFontSize, weight: .medium)
        let boxWidth = max(peakSide + 44, (104 * peak).rounded())
        let boxHeight = peakSide + (44 * peak).rounded()
        let centerPt = CGPoint(x: boxWidth * 0.5, y: boxHeight * 0.5)

        for item in items {
            let slot = NodeSlot()
            slot.itemID = item.id
            slot.container.bounds = CGRect(x: 0, y: 0, width: boxWidth, height: boxHeight)

            // 3D stacked side-wall extrusion slices behind the front icon face.
            for (sliceIdx, depthZ) in Self.extrusionDepths.enumerated() {
                let slice = slot.extrusionLayers[sliceIdx]
                slice.bounds = CGRect(x: 0, y: 0, width: peakSide, height: peakSide)
                slice.position = centerPt
                slice.zPosition = depthZ
                slice.contentsGravity = .resizeAspect
                slice.contentsScale = screenScale
                slice.minificationFilter = .trilinear
                slice.magnificationFilter = .trilinear
                slice.allowsEdgeAntialiasing = true
                slice.isGeometryFlipped = false
                if sliceIdx == Self.extrusionDepths.count - 1 {
                    slice.shadowColor = NSColor.black.cgColor
                    slice.shadowOffset = CGSize(width: 2, height: -9)
                    slice.shadowRadius = 15
                    slice.shadowOpacity = 0
                }
                slot.container.addSublayer(slice)
            }

            // Front icon face at z = 0 with peak Retina sharpness + crisp directional contact edge.
            slot.iconLayer.bounds = CGRect(x: 0, y: 0, width: peakSide, height: peakSide)
            slot.iconLayer.position = centerPt
            slot.iconLayer.zPosition = 0
            slot.iconLayer.contentsGravity = .resizeAspect
            slot.iconLayer.contentsScale = screenScale
            slot.iconLayer.minificationFilter = .trilinear
            slot.iconLayer.magnificationFilter = .trilinear
            slot.iconLayer.minificationFilterBias = -0.35
            slot.iconLayer.allowsEdgeAntialiasing = true
            slot.iconLayer.isGeometryFlipped = false
            slot.iconLayer.shadowColor = NSColor.black.cgColor
            slot.iconLayer.shadowOffset = CGSize(width: 0, height: -2)
            slot.iconLayer.shadowRadius = 3
            slot.iconLayer.shadowOpacity = 0

            let title = model.name(for: item)
            let measured = (title as NSString).size(withAttributes: [.font: peakFont]).width
            let labelWidth = min(boxWidth - 8, max(56 * peak, ceil(measured) + 12))
            let labelY = boxHeight * 0.5 + peakSide * 0.5 + 12 * peak

            slot.labelLayer.string = title
            slot.labelLayer.font = peakFont
            slot.labelLayer.fontSize = peakFontSize
            slot.labelLayer.alignmentMode = .center
            slot.labelLayer.truncationMode = .end
            slot.labelLayer.contentsScale = screenScale
            slot.labelLayer.allowsEdgeAntialiasing = true
            slot.labelLayer.backgroundColor = nil
            slot.labelLayer.bounds = CGRect(x: 0, y: 0, width: labelWidth, height: ceil(peakFontSize * 1.35))
            slot.labelLayer.position = CGPoint(x: boxWidth * 0.5, y: labelY)
            slot.labelLayer.zPosition = 2.0
            slot.labelLayer.shadowColor = NSColor.black.cgColor
            slot.labelLayer.shadowOffset = CGSize(width: 0, height: -1.5)
            slot.labelLayer.shadowRadius = 3.0

            slot.container.addSublayer(slot.iconLayer)
            slot.container.addSublayer(slot.labelLayer)

            assignIcon(to: slot, for: item, scale: screenScale, peakSide: peakSide)

            nodesContainerLayer.addSublayer(slot.container)
            slots.append(slot)
        }
        updateNodeLabelAppearance()
        CATransaction.commit()
    }

    private func iconDisplaySize() -> CGFloat {
        let base = model.preferences.iconPoints(fullscreen: model.isFullscreen) * 0.70
        let densityFactor: CGFloat = items.count > 72 ? 0.80 : (items.count > 36 ? 0.88 : 1.0)
        return min(58, max(36, (base * densityFactor).rounded()))
    }

    private func applySculptedIcon(_ cgImage: CGImage?, to slot: NodeSlot, cacheKey: String, peakSide: CGFloat, scale: CGFloat) {
        guard let cgImage else { return }
        let pair: (front: CGImage, side: CGImage)
        if let cached = sculptedIconCache[cacheKey] {
            pair = cached
        } else if let built = buildSculptedIconAssets(from: cgImage, side: peakSide, scale: scale, dark: isDark) {
            sculptedIconCache[cacheKey] = built
            pair = built
        } else {
            slot.iconLayer.contents = cgImage
            for slice in slot.extrusionLayers { slice.contents = nil }
            return
        }
        slot.iconLayer.contents = pair.front
        for slice in slot.extrusionLayers {
            slice.contents = pair.side
        }
    }

    /// Generates two exact-alpha Retina assets once per icon:
    /// 1) `front`: crisp app icon with directional upper-left 3D convex glass sheen & lower-right bevel depth;
    /// 2) `side`: solid anodized metallic-graphite extrusion silhouette matching only opaque icon pixels
    ///    (ignoring faint outer `.icns` drop-shadow alpha) so tilted icons reveal authentic 3D tile thickness.
    private func buildSculptedIconAssets(from source: CGImage, side: CGFloat, scale: CGFloat, dark: Bool) -> (front: CGImage, side: CGImage)? {
        let px = min(220, max(32, Int((side * scale).rounded())))
        let bytesPerRow = px * 4
        var raw = [UInt8](repeating: 0, count: px * bytesPerRow)
        let colorSpace = CGColorSpaceCreateDeviceRGB()
        let bitmapInfo = CGImageAlphaInfo.premultipliedLast.rawValue

        guard let frontCtx = CGContext(
            data: &raw,
            width: px,
            height: px,
            bitsPerComponent: 8,
            bytesPerRow: bytesPerRow,
            space: colorSpace,
            bitmapInfo: bitmapInfo
        ) else { return nil }

        frontCtx.interpolationQuality = .high
        let drawRect = CGRect(x: 0, y: 0, width: px, height: px)
        frontCtx.draw(source, in: drawRect)

        // Build side-wall anodized metallic extrusion directly from the opaque core alpha (> 150)
        // so baked outer drop-shadows in macOS `.icns` never create murky halos.
        var sidePixels = [UInt8](repeating: 0, count: px * bytesPerRow)
        let invSpan = 1.0 / Double(max(1, px - 1))

        for y in 0..<px {
            // CGContext buffer row 0 is top of image in memory.
            let ny = Double(y) * invSpan
            let rowOffset = y * bytesPerRow
            for x in 0..<px {
                let idx = rowOffset + x * 4
                let srcA = raw[idx + 3]
                guard srcA > 145 else { continue }

                let nx = Double(x) * invSpan
                // Upper-left key light -> bright metallic titanium rim top-left, deep obsidian bottom-right.
                let light = max(0.0, min(1.0, 1.0 - (nx * 0.55 + ny * 0.65)))
                let maskA: UInt8 = srcA >= 210 ? 255 : UInt8((Int(srcA) - 145) * 255 / 65)
                let aNorm = Double(maskA) / 255.0

                let baseR: Double
                let baseG: Double
                let baseB: Double
                if dark {
                    baseR = 0.085 + light * 0.34
                    baseG = 0.095 + light * 0.36
                    baseB = 0.115 + light * 0.41
                } else {
                    baseR = 0.30 + light * 0.42
                    baseG = 0.32 + light * 0.43
                    baseB = 0.37 + light * 0.45
                }
                sidePixels[idx] = UInt8(min(255.0, baseR * 255.0 * aNorm))
                sidePixels[idx + 1] = UInt8(min(255.0, baseG * 255.0 * aNorm))
                sidePixels[idx + 2] = UInt8(min(255.0, baseB * 255.0 * aNorm))
                sidePixels[idx + 3] = maskA

                // Subtle 3D convex glass lighting directly on opaque front pixels (zero color washout).
                let sheen = pow(max(0.0, 1.0 - hypot(nx - 0.18, ny - 0.14) * 1.45), 2.2) * (dark ? 0.14 : 0.12)
                let shade = max(0.0, (nx * 0.55 + ny * 0.65) - 0.52) * (dark ? 0.24 : 0.14)
                let aSrc = Double(srcA) / 255.0
                if sheen > 0.002 || shade > 0.002 {
                    let mult = 1.0 - shade
                    let add = sheen * 255.0 * aSrc
                    raw[idx] = UInt8(max(0.0, min(255.0, Double(raw[idx]) * mult + add)))
                    raw[idx + 1] = UInt8(max(0.0, min(255.0, Double(raw[idx + 1]) * mult + add)))
                    raw[idx + 2] = UInt8(max(0.0, min(255.0, Double(raw[idx + 2]) * mult + add)))
                }
            }
        }

        guard let frontImg = frontCtx.makeImage() else { return nil }
        guard let sideCtx = CGContext(
            data: &sidePixels,
            width: px,
            height: px,
            bitsPerComponent: 8,
            bytesPerRow: bytesPerRow,
            space: colorSpace,
            bitmapInfo: bitmapInfo
        ), let sideImg = sideCtx.makeImage() else {
            return (frontImg, frontImg)
        }
        return (frontImg, sideImg)
    }

    private func assignIcon(to slot: NodeSlot, for item: LayoutItem, scale: CGFloat, peakSide: CGFloat) {
        let feedback = model.dragFeedback(for: item.id)
        if item.kind == .folder {
            let folderCG = renderFolderCGImage(item: item, side: peakSide, scale: scale)
            applySculptedIcon(folderCG, to: slot, cacheKey: "folder-\(item.id)-\(isDark)-\(Int(peakSide))", peakSide: peakSide, scale: scale)
            slot.feedbackCancellable = feedback.objectWillChange.sink { [weak self, weak slot] _ in
                guard let self, let slot else { return }
                DispatchQueue.main.async {
                    let fKey = "\(item.id)-\(self.isDark)-\(Int(peakSide))"
                    let sKey = "folder-\(item.id)-\(self.isDark)-\(Int(peakSide))"
                    self.folderImageCache.removeValue(forKey: fKey)
                    self.sculptedIconCache.removeValue(forKey: sKey)
                    CATransaction.begin()
                    CATransaction.setDisableActions(true)
                    let updated = self.renderFolderCGImage(item: item, side: peakSide, scale: scale)
                    self.applySculptedIcon(updated, to: slot, cacheKey: sKey, peakSide: peakSide, scale: scale)
                    CATransaction.commit()
                }
            }
            return
        }
        guard let appID = item.appID, let app = model.app(for: appID) else { return }
        let image = model.icon(for: app, notifying: feedback)
        let cg = image.cgImage(forProposedRect: nil, context: nil, hints: nil)
        let key = "app-\(app.id)-\(isDark)-\(Int(peakSide))"
        applySculptedIcon(cg, to: slot, cacheKey: key, peakSide: peakSide, scale: scale)
        slot.feedbackCancellable = feedback.objectWillChange.sink { [weak self, weak slot] _ in
            guard let self, let slot else { return }
            DispatchQueue.main.async {
                let updated = self.model.icon(for: app, notifying: feedback)
                let updatedCG = updated.cgImage(forProposedRect: nil, context: nil, hints: nil)
                let key = "app-\(app.id)-\(self.isDark)-\(Int(peakSide))"
                self.sculptedIconCache.removeValue(forKey: key)
                CATransaction.begin()
                CATransaction.setDisableActions(true)
                self.applySculptedIcon(updatedCG, to: slot, cacheKey: key, peakSide: peakSide, scale: scale)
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
        ctx.setFillColor(isDark ? CGColor(gray: 0.16, alpha: 0.88) : CGColor(gray: 0.90, alpha: 0.92))
        ctx.fillPath()

        ctx.addPath(path)
        ctx.setStrokeColor(isDark ? CGColor(gray: 1, alpha: 0.22) : CGColor(gray: 0, alpha: 0.14))
        ctx.setLineWidth(1.2)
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
        for slot in slots {
            slot.labelLayer.foregroundColor = fg
            slot.labelLayer.shadowOpacity = isDark ? 0.70 : 0
            slot.labelLayer.isHidden = !showNames
        }
    }

    // MARK: - Layout & Borderless Sphere Geometry

    override func layout() {
        super.layout()
        CATransaction.begin()
        CATransaction.setDisableActions(true)
        nodesContainerLayer.frame = bounds
        CATransaction.commit()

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

    // MARK: - Per-Frame GPU Render with True 3D Spherical Surface Wrap & Crisp Downscaling

    func renderFrame() {
        guard bounds.width > 10, bounds.height > 10 else { return }
        let (center, radius) = sphereGeometry()
        let iconSphereRadius = radius * 0.90

        let newFocus = SphereProjectionEngine.project(
            points: unitPoints,
            yaw: yaw,
            pitch: pitch,
            center: center,
            radius: iconSphereRadius,
            into: &projected
        )
        lockedIndex = newFocus

        CATransaction.begin()
        CATransaction.setDisableActions(true)

        let activeIdx = hoveredIndex ?? lockedIndex
        let labelThreshold: Double = items.count > 48 ? 0.78 : 0.62
        let hoverRadius: CGFloat = iconDisplaySize() * 2.15
        let usePointerMagnify = magnifyEnabled && !reduceMotion && !isDragging
        let invPeak = 1.0 / Self.peakDesignScale
        let perspectiveM34: CGFloat = -1.0 / max(220, radius * 2.05)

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

            // Smooth pointer-proximity magnification + center focus swell.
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
                magnifyBoost *= 1.14
            }

            // Divide by `peakDesignScale` so CoreAnimation always downscales (<= 1.0)
            // using GPU trilinear mipmaps -> razor-sharp Retina icons & text at every zoom level.
            let renderScale = min(1.0, p.scale * magnifyBoost * invPeak)

            // True 3D spherical surface wrap with proportional Z-extrusion scaling so each icon
            // projects as a solid 3D machined tile conforming around the invisible globe.
            var t = CATransform3DIdentity
            t.m34 = perspectiveM34
            let clampedZ = max(-1.0, min(1.0, p.z))
            let surfaceAngle = acos(clampedZ)
            let conformStrength: Double = isHovered ? 0.22 : 0.92
            let tiltAngle = CGFloat(surfaceAngle * conformStrength)
            let axisLen = hypot(p.nx, p.ny)
            if tiltAngle > 0.002, axisLen > 0.0001 {
                t = CATransform3DRotate(t, tiltAngle, CGFloat(-p.ny / axisLen), CGFloat(p.nx / axisLen), 0)
            }
            t = CATransform3DScale(t, renderScale, renderScale, renderScale)

            let nodeOpacity: Float = isHovered ? 1.0 : p.opacity
            slot.container.position = CGPoint(x: p.sx, y: p.sy)
            slot.container.transform = t
            slot.container.zPosition = isHovered
                ? 240
                : (isCenterFocus && hoveredIndex == nil
                    ? 180
                    : CGFloat(p.isFront ? 50.0 + p.z * 55.0 + Double(magnifyBoost - 1.0) * 42.0 : (p.z + 1.0) * 18.0))

            // CATransformLayer ignores its own opacity; propagate smoothly to child slices.
            slot.iconLayer.opacity = nodeOpacity
            let sliceFade = nodeOpacity * Float(0.84 + 0.16 * max(0.0, p.z))
            for (sIdx, slice) in slot.extrusionLayers.enumerated() {
                slice.opacity = sliceFade * (1.0 - Float(sIdx) * 0.09)
            }

            // Two-tier physical lighting: tight crisp contact rim on front face + deep floating
            // elevation shadow cast from the deepest extruded baseplate.
            let frontWeight = Float(max(0.0, min(1.0, (p.z - 0.05) / 0.95)))
            slot.iconLayer.shadowOpacity = (isDark ? 0.56 : 0.22) * frontWeight
            if let baseSlice = slot.extrusionLayers.last {
                let liftOffset = CGFloat(isHovered ? 13 : (isCenterFocus ? 10 : 7))
                baseSlice.shadowOffset = CGSize(width: CGFloat(p.nx * 4.5 + 2.0), height: -liftOffset)
                baseSlice.shadowRadius = isHovered ? 18 : (isCenterFocus ? 15 : 11)
                baseSlice.shadowOpacity = isHovered
                    ? (isDark ? 0.80 : 0.34)
                    : (isDark ? 0.64 : 0.24) * frontWeight
            }

            if showNames {
                let isActive = (i == activeIdx) && p.z > 0.12
                let showLabel = p.z > labelThreshold || isActive
                let labelAlpha: Float = showLabel
                    ? (isActive ? 1.0 : Float(min(1.0, (p.z - labelThreshold) / max(0.08, 1.0 - labelThreshold) * 1.35))) * nodeOpacity
                    : 0
                slot.labelLayer.opacity = labelAlpha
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

    /// Public benchmark hook: runs one complete real physics + projection + 3D surface wrap +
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
