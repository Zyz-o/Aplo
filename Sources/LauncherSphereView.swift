import AppKit
import Combine
import QuartzCore
import SwiftUI

extension Notification.Name {
    static let aploPanelDidHide = Notification.Name("aplo.panelDidHide")
    static let aploTrimBackgroundMemory = Notification.Name("aplo.trimBackgroundMemory")
}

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
    var visualScale: CGFloat = 1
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
                visualScale: scale,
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

private struct SphereVisualStyle: Equatable {
    let isDark: Bool
    let isFullscreen: Bool
    let iconScalePercent: Double
    let textScalePercent: Double
    let showNames: Bool
    let labelFontFamily: String
    let labelWeight: LauncherLabelWeight
    let labelColor: LauncherLabelColor
    let labelColorHex: String
    let clearBackdrop: Bool
    let magnifyEnabled: Bool
    let reversePaging: Bool
    let sensitivity: Double
    let reduceMotion: Bool
}

private final class CachedSculptedPair: NSObject, @unchecked Sendable {
    let front: CGImage
    let side: CGImage
    init(front: CGImage, side: CGImage) {
        self.front = front
        self.side = side
    }
}

private final class CachedCGImage: NSObject {
    let image: CGImage
    init(_ image: CGImage) { self.image = image }
}

private struct CGImageBox: @unchecked Sendable {
    let image: CGImage
}

private final class SphereObserverBox: @unchecked Sendable {
    private let tokens: [NSObjectProtocol]
    init(_ tokens: [NSObjectProtocol]) { self.tokens = tokens }
    deinit {
        for token in tokens { NotificationCenter.default.removeObserver(token) }
    }
}

/// Weak proxy preventing `CADisplayLink` from forming a retain cycle with `LauncherSphereNSView`,
/// and invalidating the display link / timer automatically when the view deallocates.
private final class SphereAnimationDriver: NSObject, @unchecked Sendable {
    weak var owner: LauncherSphereNSView?
    private var displayLinkObj: Any?
    private var fallbackTimer: Timer?

    init(owner: LauncherSphereNSView) { self.owner = owner }

    @MainActor func start(on view: NSView) {
        if #available(macOS 14.0, *) {
            guard displayLinkObj == nil else { return }
            let link = view.displayLink(target: self, selector: #selector(tick(_:)))
            link.add(to: .main, forMode: .common)
            displayLinkObj = link
        } else {
            guard fallbackTimer == nil else { return }
            fallbackTimer = Timer.scheduledTimer(withTimeInterval: 1.0 / 60.0, repeats: true) { [weak self] _ in
                Task { @MainActor [weak self] in
                    self?.owner?.handleDisplayLinkTick(timestamp: CACurrentMediaTime())
                }
            }
        }
    }

    @MainActor func stop() {
        if #available(macOS 14.0, *), let link = displayLinkObj as? CADisplayLink {
            link.invalidate()
        }
        displayLinkObj = nil
        fallbackTimer?.invalidate()
        fallbackTimer = nil
    }

    @available(macOS 14.0, *)
    @MainActor @objc private func tick(_ link: CADisplayLink) {
        owner?.handleDisplayLinkTick(timestamp: link.timestamp)
    }

    deinit {
        if #available(macOS 14.0, *), let link = displayLinkObj as? CADisplayLink {
            link.invalidate()
        }
        fallbackTimer?.invalidate()
    }
}

/// Lightweight SwiftUI wrapper hosting the GPU-composited AppKit 3D sphere canvas
/// plus a quiet focus HUD bar that only updates when the front-most focused app changes.
struct LauncherSphereView: View {
    @ObservedObject var model: LauncherModel
    let launch: (InstalledApp) -> Void
    @Environment(\.colorScheme) private var scheme
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Environment(\.accessibilityReduceTransparency) private var reduceTransparency
    @State private var focusedIndex: Int = 0
    @State private var resetTrigger: Int = 0

    private var items: [LayoutItem] { model.containerItems }
    private var focusedItem: LayoutItem? {
        items.indices.contains(focusedIndex) ? items[focusedIndex] : items.first
    }

    private var visualStyle: SphereVisualStyle {
        let p = model.preferences
        return SphereVisualStyle(
            isDark: scheme == .dark,
            isFullscreen: model.isFullscreen,
            iconScalePercent: p.iconScalePercent,
            textScalePercent: p.textScalePercent,
            showNames: p.showNames,
            labelFontFamily: p.labelFontFamily,
            labelWeight: p.labelWeight,
            labelColor: p.labelColor,
            labelColorHex: p.labelColorHex,
            clearBackdrop: p.backgroundTransparency > 0.7 && !reduceTransparency,
            magnifyEnabled: p.magnificationEnabled,
            reversePaging: p.reversePaging,
            sensitivity: p.gestureSensitivity,
            reduceMotion: reduceMotion || !p.animationsEnabled
        )
    }

    var body: some View {
        ZStack(alignment: .bottom) {
            LauncherSphereRepresentable(
                model: model,
                items: items,
                style: visualStyle,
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
    let style: SphereVisualStyle
    let nudgeToken: Int
    let nudgeDelta: CGPoint
    let resetToken: Int
    let onFocusedChanged: (Int) -> Void
    let onActivate: (LayoutItem) -> Void

    func makeNSView(context: Context) -> LauncherSphereNSView {
        let view = LauncherSphereNSView(model: model)
        view.onFocusedChanged = onFocusedChanged
        view.onActivate = onActivate
        view.apply(items: items, style: style)
        return view
    }

    func updateNSView(_ view: LauncherSphereNSView, context: Context) {
        view.onFocusedChanged = onFocusedChanged
        view.onActivate = onActivate
        view.apply(items: items, style: style)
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
/// Retina peak-resolution trilinear filtering and off-main icon sculpting at 120Hz.
@MainActor
final class LauncherSphereNSView: NSView {
    /// Layers are authored at `peakDesignScale` (1.75x) so even at maximum center + hover
    /// magnification, CoreAnimation scales <= 1.0x with GPU trilinear mipmaps — zero upscale blur.
    private static let peakDesignScale: CGFloat = 1.75
    /// Two stacked extrusion layers preserve 3D slab depth while cutting CALayer count by ~30%.
    private nonisolated static let extrusionDepths: [CGFloat] = [-3.4, -7.2]
    /// Maximum sculpted front bitmap edge in pixels; crisp at Retina while cutting RAM ~57% vs 220px.
    private static let maxSculptPixels = 144

    @MainActor
    private final class NodeSlot {
        let container = CATransformLayer()
        let extrusionLayers: [CALayer] = (0..<LauncherSphereNSView.extrusionDepths.count).map { _ in CALayer() }
        let iconLayer = CALayer()
        let labelLayer = CATextLayer()
        var itemID: String = ""
        var iconAssigned = false
        var sculptToken = UUID()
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
    private var scrollMomentumActive = false

    // Visual config.
    private var style = SphereVisualStyle(
        isDark: true, isFullscreen: false, iconScalePercent: 100, textScalePercent: 100,
        showNames: true, labelFontFamily: "", labelWeight: .regular, labelColor: .automatic,
        labelColorHex: "#FFFFFF", clearBackdrop: false, magnifyEnabled: true,
        reversePaging: false, sensitivity: 1.6, reduceMotion: false
    )
    private var trackingArea: NSTrackingArea?

    // Display-synced animation driver (CADisplayLink on macOS 14+, Timer fallback on macOS 13).
    private lazy var animationDriver = SphereAnimationDriver(owner: self)

    // Bounded caches + off-main sculpting queue to eliminate main-thread stalls and cap RAM.
    private let sculptQueue: OperationQueue = {
        let q = OperationQueue()
        q.name = "Aplo.SphereIconSculpt"
        q.maxConcurrentOperationCount = 3
        q.qualityOfService = .userInitiated
        return q
    }()
    private let folderImageCache: NSCache<NSString, CachedCGImage> = {
        let cache = NSCache<NSString, CachedCGImage>()
        cache.countLimit = 40
        cache.totalCostLimit = 4 * 1024 * 1024
        return cache
    }()
    private let sculptedIconCache: NSCache<NSString, CachedSculptedPair> = {
        let cache = NSCache<NSString, CachedSculptedPair>()
        cache.countLimit = 128
        cache.totalCostLimit = 12 * 1024 * 1024
        return cache
    }()
    private var cachedPeakSide: CGFloat = 80
    private var cachedScreenScale: CGFloat = 2.0
    private var observerBox: SphereObserverBox?
    private var contextMenuItem: LayoutItem?

    override var isFlipped: Bool { true }
    override var acceptsFirstResponder: Bool { false }

    init(model: LauncherModel) {
        self.model = model
        super.init(frame: .zero)
        wantsLayer = true
        layerContentsRedrawPolicy = .onSetNeedsDisplay
        setupLayers()
        installLifecycleObservers()
    }

    required init?(coder: NSCoder) { nil }

    deinit {
        sculptQueue.cancelAllOperations()
    }

    private func installLifecycleObservers() {
        let hideToken = NotificationCenter.default.addObserver(
            forName: .aploPanelDidHide, object: nil, queue: .main
        ) { [weak self] _ in
            MainActor.assumeIsolated { self?.handlePanelHidden() }
        }
        let trimToken = NotificationCenter.default.addObserver(
            forName: .aploTrimBackgroundMemory, object: nil, queue: .main
        ) { [weak self] _ in
            MainActor.assumeIsolated { self?.trimMemoryForBackground() }
        }
        observerBox = SphereObserverBox([hideToken, trimToken])
    }

    private func handlePanelHidden() {
        velYaw = 0; velPitch = 0
        targetYaw = nil; targetPitch = nil
        hoveredIndex = nil; pointerLocation = nil
        stopAnimationLoop()
    }

    func trimMemoryForBackground() {
        sculptQueue.cancelAllOperations()
        sculptedIconCache.removeAllObjects()
        folderImageCache.removeAllObjects()
    }

    private func setupLayers() {
        guard let root = layer else { return }
        root.masksToBounds = true
        root.backgroundColor = nil

        nodesContainerLayer.zPosition = 50
        nodesContainerLayer.masksToBounds = false
        nodesContainerLayer.backgroundColor = nil

        root.addSublayer(nodesContainerLayer)
    }

    /// Public entry retained for unit tests and benchmarks.
    func configure(
        items newItems: [LayoutItem],
        isDark: Bool,
        reduceMotion: Bool,
        showNames: Bool,
        magnifyEnabled: Bool = true,
        sensitivity: Double
    ) {
        let nextStyle = SphereVisualStyle(
            isDark: isDark,
            isFullscreen: model.isFullscreen,
            iconScalePercent: model.preferences.iconScalePercent,
            textScalePercent: model.preferences.textScalePercent,
            showNames: showNames,
            labelFontFamily: model.preferences.labelFontFamily,
            labelWeight: model.preferences.labelWeight,
            labelColor: model.preferences.labelColor,
            labelColorHex: model.preferences.labelColorHex,
            clearBackdrop: model.preferences.backgroundTransparency > 0.7,
            magnifyEnabled: magnifyEnabled,
            reversePaging: model.preferences.reversePaging,
            sensitivity: sensitivity,
            reduceMotion: reduceMotion
        )
        apply(items: newItems, style: nextStyle)
    }

    fileprivate func apply(items newItems: [LayoutItem], style nextStyle: SphereVisualStyle) {
        let oldStyle = self.style
        let geometryChanged = oldStyle.iconScalePercent != nextStyle.iconScalePercent
            || oldStyle.textScalePercent != nextStyle.textScalePercent
            || oldStyle.isFullscreen != nextStyle.isFullscreen
        let themeChanged = oldStyle.isDark != nextStyle.isDark
        let labelChanged = oldStyle.showNames != nextStyle.showNames
            || oldStyle.labelFontFamily != nextStyle.labelFontFamily
            || oldStyle.labelWeight != nextStyle.labelWeight
            || oldStyle.labelColor != nextStyle.labelColor
            || oldStyle.labelColorHex != nextStyle.labelColorHex
            || oldStyle.clearBackdrop != nextStyle.clearBackdrop
            || oldStyle.textScalePercent != nextStyle.textScalePercent
            || themeChanged

        self.style = nextStyle
        let newIDs = newItems.map(\.id)
        let listChanged = newIDs != itemIDs
        self.items = newItems

        if listChanged || geometryChanged {
            self.itemIDs = newIDs
            if listChanged {
                self.unitPoints = SphereProjectionEngine.fibonacciPoints(count: newItems.count)
            }
            rebuildNodeSlots()
            if !newItems.isEmpty, lockedIndex == nil {
                lockedIndex = 0
            }
            renderFrame()
        } else if themeChanged {
            sculptQueue.cancelAllOperations()
            sculptedIconCache.removeAllObjects()
            folderImageCache.removeAllObjects()
            CATransaction.begin()
            CATransaction.setDisableActions(true)
            for slot in slots {
                slot.iconAssigned = false
                slot.feedbackCancellable?.cancel()
                slot.feedbackCancellable = nil
                slot.iconLayer.contents = nil
                for slice in slot.extrusionLayers { slice.contents = nil }
            }
            updateNodeLabelAppearance()
            CATransaction.commit()
            renderFrame()
        } else if labelChanged {
            CATransaction.begin()
            CATransaction.setDisableActions(true)
            updateNodeLabelAppearance()
            CATransaction.commit()
            renderFrame()
        } else if oldStyle.magnifyEnabled != nextStyle.magnifyEnabled || oldStyle.reduceMotion != nextStyle.reduceMotion {
            renderFrame()
        }
    }

    private func resolvedLabelFont(size: CGFloat) -> NSFont {
        let nativeWeight: Int
        let weight: NSFont.Weight
        switch style.labelWeight {
        case .light: weight = .light; nativeWeight = 3
        case .regular: weight = .regular; nativeWeight = 5
        case .medium: weight = .medium; nativeWeight = 6
        case .semibold: weight = .semibold; nativeWeight = 8
        case .bold: weight = .bold; nativeWeight = 9
        }
        let family = style.labelFontFamily
        if !family.isEmpty {
            if let exact = NSFontManager.shared.font(withFamily: family, traits: [], weight: nativeWeight, size: size) {
                return exact
            }
            if let fallback = NSFontManager.shared.font(withFamily: family, traits: [], weight: 5, size: size)
                ?? (NSFontManager.shared.availableMembers(ofFontFamily: family)?.first?.first as? String).flatMap({ NSFont(name: $0, size: size) })
                ?? NSFont(name: family, size: size) {
                return fallback
            }
        }
        return NSFont.systemFont(ofSize: size, weight: weight)
    }

    private func resolvedLabelColor() -> CGColor {
        switch style.labelColor {
        case .automatic:
            if style.clearBackdrop || style.isDark {
                return NSColor(white: 0.96, alpha: 1).cgColor
            }
            return NSColor(white: 0.08, alpha: 1).cgColor
        case .white:
            return NSColor.white.cgColor
        case .black:
            return NSColor.black.cgColor
        case .custom:
            let rgb = UInt64(style.labelColorHex.dropFirst(), radix: 16) ?? 0xFFFFFF
            return NSColor(
                srgbRed: CGFloat((rgb >> 16) & 255) / 255,
                green: CGFloat((rgb >> 8) & 255) / 255,
                blue: CGFloat(rgb & 255) / 255,
                alpha: 1
            ).cgColor
        }
    }

    private func rebuildNodeSlots() {
        sculptQueue.cancelAllOperations()
        CATransaction.begin()
        CATransaction.setDisableActions(true)
        for slot in slots {
            slot.feedbackCancellable?.cancel()
            slot.container.removeFromSuperlayer()
        }
        slots.removeAll(keepingCapacity: true)
        folderImageCache.removeAllObjects()

        let screenScale = window?.backingScaleFactor ?? NSScreen.main?.backingScaleFactor ?? 2.0
        let peak = Self.peakDesignScale
        let baseSide = iconDisplaySize()
        let peakSide = (baseSide * peak).rounded()
        cachedPeakSide = peakSide
        cachedScreenScale = screenScale
        let peakFontSize = (11.2 * CGFloat(style.textScalePercent / 100) * peak).rounded()
        let peakFont = resolvedLabelFont(size: peakFontSize)
        let boxWidth = max(peakSide + 44, (104 * peak).rounded())
        let boxHeight = peakSide + (44 * peak).rounded()
        let centerPt = CGPoint(x: boxWidth * 0.5, y: boxHeight * 0.5)
        let iconRect = CGRect(x: 0, y: 0, width: peakSide, height: peakSide)
        // Explicit shadowPath prevents expensive per-frame alpha offscreen shadow rasterization.
        let iconShadowPath = CGPath(
            roundedRect: iconRect.insetBy(dx: peakSide * 0.08, dy: peakSide * 0.08),
            cornerWidth: peakSide * 0.21,
            cornerHeight: peakSide * 0.21,
            transform: nil
        )

        for item in items {
            let slot = NodeSlot()
            slot.itemID = item.id
            slot.container.bounds = CGRect(x: 0, y: 0, width: boxWidth, height: boxHeight)

            // 3D stacked side-wall extrusion slices behind the front icon face.
            // Linear filtering avoids allocating full GPU mipmap pyramids for beveled edges.
            for (sliceIdx, depthZ) in Self.extrusionDepths.enumerated() {
                let slice = slot.extrusionLayers[sliceIdx]
                slice.bounds = iconRect
                slice.position = centerPt
                slice.zPosition = depthZ
                slice.contentsGravity = .resizeAspect
                slice.contentsScale = screenScale
                slice.minificationFilter = .linear
                slice.magnificationFilter = .linear
                slice.allowsEdgeAntialiasing = true
                slice.isGeometryFlipped = false
                if sliceIdx == Self.extrusionDepths.count - 1 {
                    slice.shadowPath = iconShadowPath
                    slice.shadowColor = NSColor.black.cgColor
                    slice.shadowOffset = CGSize(width: 2, height: -9)
                    slice.shadowRadius = 12
                    slice.shadowOpacity = 0
                }
                slot.container.addSublayer(slice)
            }

            // Front icon face at z = 0 with crisp Retina filtering + explicit shadowPath.
            slot.iconLayer.bounds = iconRect
            slot.iconLayer.position = centerPt
            slot.iconLayer.zPosition = 0
            slot.iconLayer.contentsGravity = .resizeAspect
            slot.iconLayer.contentsScale = screenScale
            slot.iconLayer.minificationFilter = .linear
            slot.iconLayer.magnificationFilter = .linear
            slot.iconLayer.allowsEdgeAntialiasing = true
            slot.iconLayer.isGeometryFlipped = false
            slot.iconLayer.shadowPath = iconShadowPath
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
            // Start hidden so CoreAnimation only allocates raster backing stores for visible labels.
            slot.labelLayer.isHidden = true

            slot.container.addSublayer(slot.iconLayer)
            slot.container.addSublayer(slot.labelLayer)

            nodesContainerLayer.addSublayer(slot.container)
            slots.append(slot)
        }
        updateNodeLabelAppearance()
        CATransaction.commit()
    }

    private func iconDisplaySize() -> CGFloat {
        let base = model.preferences.iconPoints(fullscreen: style.isFullscreen) * 0.70
        let densityFactor: CGFloat = items.count > 72 ? 0.80 : (items.count > 36 ? 0.88 : 1.0)
        return min(68, max(34, (base * densityFactor).rounded()))
    }

    private func applySculptedIcon(_ cgImage: CGImage?, isPlaceholder: Bool, to slot: NodeSlot, cacheKey: String, peakSide: CGFloat, scale: CGFloat) {
        guard let cgImage else { return }
        // Never waste CPU or cache space sculpting placeholder symbols.
        if isPlaceholder {
            slot.sculptToken = UUID()
            slot.iconLayer.contents = cgImage
            for slice in slot.extrusionLayers { slice.contents = nil }
            return
        }
        let nsKey = cacheKey as NSString
        if let cached = sculptedIconCache.object(forKey: nsKey) {
            slot.iconLayer.contents = cached.front
            for slice in slot.extrusionLayers { slice.contents = cached.side }
            return
        }
        // Display raw icon immediately with zero main-thread blocking, then upgrade asynchronously.
        slot.iconLayer.contents = cgImage
        for slice in slot.extrusionLayers { slice.contents = nil }

        let token = UUID()
        slot.sculptToken = token
        let dark = style.isDark
        let box = CGImageBox(image: cgImage)
        let px = min(Self.maxSculptPixels, max(48, Int((peakSide * scale).rounded())))
        let sidePx = max(36, px / 2)
        let cost = px * px * 4 + sidePx * sidePx * 4
        let keyCopy = cacheKey
        sculptQueue.addOperation { [weak self] in
            guard let pair = Self.buildSculptedIconAssets(from: box.image, px: px, sidePx: sidePx, dark: dark) else { return }
            Task { @MainActor [weak self] in
                guard let self else { return }
                self.sculptedIconCache.setObject(pair, forKey: keyCopy as NSString, cost: cost)
                guard let targetSlot = self.slots.first(where: { $0.sculptToken == token }) else { return }
                CATransaction.begin()
                CATransaction.setDisableActions(true)
                targetSlot.iconLayer.contents = pair.front
                for slice in targetSlot.extrusionLayers { slice.contents = pair.side }
                CATransaction.commit()
            }
        }
    }

    /// Generates two exact-alpha Retina assets off the main actor:
    /// 1) `front`: crisp app icon with directional upper-left 3D convex glass sheen & lower-right bevel depth;
    /// 2) `side`: half-resolution anodized metallic extrusion silhouette (4x smaller RAM, identical edge depth).
    nonisolated private static func buildSculptedIconAssets(from source: CGImage, px: Int, sidePx: Int, dark: Bool) -> CachedSculptedPair? {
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
        frontCtx.draw(source, in: CGRect(x: 0, y: 0, width: px, height: px))

        let invSpan = 1.0 / Double(max(1, px - 1))
        for y in 0..<px {
            let ny = Double(y) * invSpan
            let rowOffset = y * bytesPerRow
            for x in 0..<px {
                let idx = rowOffset + x * 4
                let srcA = raw[idx + 3]
                guard srcA > 145 else { continue }
                let nx = Double(x) * invSpan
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

        let sideBytesPerRow = sidePx * 4
        var sidePixels = [UInt8](repeating: 0, count: sidePx * sideBytesPerRow)
        let sideInvSpan = 1.0 / Double(max(1, sidePx - 1))
        for sy in 0..<sidePx {
            let ny = Double(sy) * sideInvSpan
            let srcY = min(px - 1, Int((ny * Double(px - 1)).rounded()))
            let srcRow = srcY * bytesPerRow
            let dstRow = sy * sideBytesPerRow
            for sx in 0..<sidePx {
                let nx = Double(sx) * sideInvSpan
                let srcX = min(px - 1, Int((nx * Double(px - 1)).rounded()))
                let srcA = raw[srcRow + srcX * 4 + 3]
                guard srcA > 145 else { continue }
                let light = max(0.0, min(1.0, 1.0 - (nx * 0.55 + ny * 0.65)))
                let maskA: UInt8 = srcA >= 210 ? 255 : UInt8((Int(srcA) - 145) * 255 / 65)
                let aNorm = Double(maskA) / 255.0
                let baseR: Double = dark ? (0.085 + light * 0.34) : (0.30 + light * 0.42)
                let baseG: Double = dark ? (0.095 + light * 0.36) : (0.32 + light * 0.43)
                let baseB: Double = dark ? (0.115 + light * 0.41) : (0.37 + light * 0.45)
                let dst = dstRow + sx * 4
                sidePixels[dst] = UInt8(min(255.0, baseR * 255.0 * aNorm))
                sidePixels[dst + 1] = UInt8(min(255.0, baseG * 255.0 * aNorm))
                sidePixels[dst + 2] = UInt8(min(255.0, baseB * 255.0 * aNorm))
                sidePixels[dst + 3] = maskA
            }
        }

        guard let sideCtx = CGContext(
            data: &sidePixels,
            width: sidePx,
            height: sidePx,
            bitsPerComponent: 8,
            bytesPerRow: sideBytesPerRow,
            space: colorSpace,
            bitmapInfo: bitmapInfo
        ), let sideImg = sideCtx.makeImage() else {
            return CachedSculptedPair(front: frontImg, side: frontImg)
        }
        return CachedSculptedPair(front: frontImg, side: sideImg)
    }

    private func assignIcon(to slot: NodeSlot, for item: LayoutItem, scale: CGFloat, peakSide: CGFloat) {
        let feedback = model.dragFeedback(for: item.id)
        if item.kind == .folder {
            let folderCG = renderFolderCGImage(item: item, side: peakSide, scale: scale)
            let sKey = "folder-\(item.id)-\(style.isDark)-\(Int(peakSide))"
            applySculptedIcon(folderCG, isPlaceholder: false, to: slot, cacheKey: sKey, peakSide: peakSide, scale: scale)
            slot.feedbackCancellable = feedback.objectWillChange.sink { [weak self, weak slot] _ in
                guard let self, let slot else { return }
                DispatchQueue.main.async {
                    let fKey = "\(item.id)-\(self.style.isDark)-\(Int(peakSide))" as NSString
                    let sKey = "folder-\(item.id)-\(self.style.isDark)-\(Int(peakSide))"
                    self.folderImageCache.removeObject(forKey: fKey)
                    self.sculptedIconCache.removeObject(forKey: sKey as NSString)
                    CATransaction.begin()
                    CATransaction.setDisableActions(true)
                    let updated = self.renderFolderCGImage(item: item, side: peakSide, scale: scale)
                    self.applySculptedIcon(updated, isPlaceholder: false, to: slot, cacheKey: sKey, peakSide: peakSide, scale: scale)
                    CATransaction.commit()
                }
            }
            return
        }
        guard let appID = item.appID, let app = model.app(for: appID) else { return }
        let requestedPixels = min(Self.maxSculptPixels, max(96, Int((peakSide * scale).rounded())))
        let image = model.icon(for: app, preferredPixels: requestedPixels, notifying: feedback)
        let isPending = (image === IconProvider.pendingIcon)
        let cg = image.cgImage(forProposedRect: nil, context: nil, hints: nil)
        let key = "app-\(app.id)-\(style.isDark)-\(Int(peakSide))"
        applySculptedIcon(cg, isPlaceholder: isPending, to: slot, cacheKey: key, peakSide: peakSide, scale: scale)
        slot.feedbackCancellable = feedback.objectWillChange.sink { [weak self, weak slot] _ in
            guard let self, let slot else { return }
            DispatchQueue.main.async {
                let updated = self.model.icon(for: app, preferredPixels: requestedPixels, notifying: feedback)
                let stillPending = (updated === IconProvider.pendingIcon)
                let updatedCG = updated.cgImage(forProposedRect: nil, context: nil, hints: nil)
                let key = "app-\(app.id)-\(self.style.isDark)-\(Int(peakSide))"
                self.sculptedIconCache.removeObject(forKey: key as NSString)
                CATransaction.begin()
                CATransaction.setDisableActions(true)
                self.applySculptedIcon(updatedCG, isPlaceholder: stillPending, to: slot, cacheKey: key, peakSide: peakSide, scale: scale)
                CATransaction.commit()
            }
        }
    }

    private func renderFolderCGImage(item: LayoutItem, side: CGFloat, scale: CGFloat) -> CGImage? {
        let cacheKey = "\(item.id)-\(style.isDark)-\(Int(side))" as NSString
        if let cached = folderImageCache.object(forKey: cacheKey) { return cached.image }
        let px = min(Self.maxSculptPixels, max(48, Int((side * scale).rounded())))
        let effectiveScale = CGFloat(px) / max(1, side)
        guard px > 0, let ctx = CGContext(
            data: nil,
            width: px,
            height: px,
            bitsPerComponent: 8,
            bytesPerRow: 0,
            space: CGColorSpaceCreateDeviceRGB(),
            bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue
        ) else { return nil }

        ctx.scaleBy(x: effectiveScale, y: effectiveScale)
        let rect = CGRect(x: 1, y: 1, width: side - 2, height: side - 2)
        let path = CGPath(roundedRect: rect, cornerWidth: side * 0.22, cornerHeight: side * 0.22, transform: nil)
        ctx.addPath(path)
        ctx.setFillColor(style.isDark ? CGColor(gray: 0.16, alpha: 0.88) : CGColor(gray: 0.90, alpha: 0.92))
        ctx.fillPath()

        ctx.addPath(path)
        ctx.setStrokeColor(style.isDark ? CGColor(gray: 1, alpha: 0.22) : CGColor(gray: 0, alpha: 0.14))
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
        if let img { folderImageCache.setObject(CachedCGImage(img), forKey: cacheKey, cost: px * px * 4) }
        return img
    }

    private func updateNodeLabelAppearance() {
        let fg = resolvedLabelColor()
        let peak = Self.peakDesignScale
        let peakFontSize = (11.2 * CGFloat(style.textScalePercent / 100) * peak).rounded()
        let peakFont = resolvedLabelFont(size: peakFontSize)
        let labelHeight = ceil(peakFontSize * 1.35)
        let shadowColor: CGColor = {
            if style.labelColor == .black { return NSColor.white.withAlphaComponent(0.75).cgColor }
            return NSColor.black.cgColor
        }()
        for (idx, slot) in slots.enumerated() {
            slot.labelLayer.font = peakFont
            slot.labelLayer.fontSize = peakFontSize
            slot.labelLayer.foregroundColor = fg
            slot.labelLayer.shadowColor = shadowColor
            slot.labelLayer.shadowOpacity = (style.isDark || style.clearBackdrop) ? 0.70 : 0
            slot.labelLayer.isHidden = !style.showNames
            if idx < items.count {
                let title = model.name(for: items[idx])
                let measured = (title as NSString).size(withAttributes: [.font: peakFont]).width
                let boxWidth = slot.container.bounds.width
                let labelWidth = min(boxWidth - 8, max(56 * peak, ceil(measured) + 12))
                slot.labelLayer.string = title
                slot.labelLayer.bounds = CGRect(x: 0, y: 0, width: labelWidth, height: labelHeight)
            }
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
        let usePointerMagnify = style.magnifyEnabled && !style.reduceMotion && !isDragging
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
            // Lazily load and sculpt only nodes that actually enter the visible hemisphere.
            if !slot.iconAssigned, i < items.count {
                slot.iconAssigned = true
                assignIcon(to: slot, for: items[i], scale: cachedScreenScale, peakSide: cachedPeakSide)
            }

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

            let effectiveScale = p.scale * magnifyBoost
            projected[i].visualScale = effectiveScale

            // Divide by `peakDesignScale` so CoreAnimation always downscales (<= 1.0)
            // using GPU trilinear mipmaps -> razor-sharp Retina icons & text at every zoom level.
            let renderScale = min(1.0, effectiveScale * invPeak)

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
                slice.opacity = sliceFade * (1.0 - Float(sIdx) * 0.12)
            }

            // Two-tier physical lighting using precomputed shadowPath (zero offscreen alpha blur).
            let frontWeight = Float(max(0.0, min(1.0, (p.z - 0.12) / 0.88)))
            slot.iconLayer.shadowOpacity = frontWeight > 0 ? (style.isDark ? 0.50 : 0.20) * frontWeight : 0
            if let baseSlice = slot.extrusionLayers.last {
                if frontWeight > 0 || isHovered {
                    let liftOffset = CGFloat(isHovered ? 13 : (isCenterFocus ? 10 : 7))
                    baseSlice.shadowOffset = CGSize(width: CGFloat(p.nx * 4.5 + 2.0), height: -liftOffset)
                    baseSlice.shadowRadius = isHovered ? 16 : (isCenterFocus ? 13 : 9)
                    baseSlice.shadowOpacity = isHovered
                        ? (style.isDark ? 0.78 : 0.32)
                        : (style.isDark ? 0.58 : 0.22) * frontWeight
                } else {
                    baseSlice.shadowOpacity = 0
                }
            }

            if style.showNames {
                let isActive = (i == activeIdx) && p.z > 0.12
                let showLabel = p.z > labelThreshold || isActive
                let labelAlpha: Float = showLabel
                    ? (isActive ? 1.0 : Float(min(1.0, (p.z - labelThreshold) / max(0.08, 1.0 - labelThreshold) * 1.35))) * nodeOpacity
                    : 0
                let hideLabel = labelAlpha <= 0.005
                if slot.labelLayer.isHidden != hideLabel { slot.labelLayer.isHidden = hideLabel }
                if !hideLabel { slot.labelLayer.opacity = labelAlpha }
            } else if !slot.labelLayer.isHidden {
                slot.labelLayer.isHidden = true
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
        guard let window, window.isVisible else { return }
        lastTickTime = CACurrentMediaTime()
        animationDriver.start(on: self)
    }

    private func stopAnimationLoop() {
        animationDriver.stop()
    }

    fileprivate func handleDisplayLinkTick(timestamp: CFTimeInterval) {
        stepAnimationTick(now: timestamp)
    }

    private func stepAnimationTick(now: CFTimeInterval) {
        guard window?.isVisible == true else {
            stopAnimationLoop()
            return
        }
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
            if style.reduceMotion {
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
            if style.reduceMotion {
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

    // MARK: - Pointer, Trackpad, Context Menu & Keyboard Controls

    func nudge(dx: CGFloat, dy: CGFloat) {
        velYaw = 0; velPitch = 0
        hoveredIndex = nil; pointerLocation = nil
        let step = 0.42
        let nextYaw = (targetYaw ?? yaw) + Double(dx) * step
        let nextPitch = max(-SphereProjectionEngine.maxPitch, min(SphereProjectionEngine.maxPitch, (targetPitch ?? pitch) + Double(dy) * step * 0.8))
        if style.reduceMotion {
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
        if style.reduceMotion {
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
            guard p.isFront, p.opacity > 0.05 else { continue }
            // Match actual magnified visual size so hovered icons never miss edge clicks.
            let r = halfHit * max(p.scale, p.visualScale)
            let dx = point.x - p.sx
            let dy = point.y - p.sy
            if dx * dx + dy * dy <= r * r, p.z > bestZ {
                bestZ = p.z
                bestIndex = i
            }
        }
        return bestIndex
    }

    override func menu(for event: NSEvent) -> NSMenu? {
        let pt = convert(event.locationInWindow, from: nil)
        guard let hit = hitTestNode(at: pt), items.indices.contains(hit) else { return nil }
        let item = items[hit]
        contextMenuItem = item
        hoveredIndex = hit
        onFocusedChanged?(hit)
        renderFrame()

        let menu = NSMenu()
        func addItem(_ title: String, action: Selector, represented: Any? = nil, enabled: Bool = true) {
            let entry = NSMenuItem(title: model.text(title), action: enabled ? action : nil, keyEquivalent: "")
            entry.target = self
            entry.representedObject = represented
            entry.isEnabled = enabled
            menu.addItem(entry)
        }

        if model.preferences.automaticCategories {
            if let appID = item.appID, let app = model.app(for: appID) {
                addItem("在访达中显示", action: #selector(ctxRevealInFinder(_:)), represented: app.url)
            }
            addItem("分类与排列设置", action: #selector(ctxOpenSettings))
        } else if item.kind == .folder {
            addItem("重命名", action: #selector(ctxRenameFolder))
            addItem("解散文件夹", action: #selector(ctxDissolveFolder))
        } else if let appID = item.appID {
            if let app = model.app(for: appID) {
                addItem("在访达中显示", action: #selector(ctxRevealInFinder(_:)), represented: app.url)
                menu.addItem(.separator())
            }
            if model.layout.folders.contains(where: { $0.children.contains(appID) }) {
                addItem("移出文件夹", action: #selector(ctxMoveOutOfFolder))
            } else {
                addItem("新建文件夹", action: #selector(ctxCreateFolder))
            }
            let targetFolders = model.layout.folders.filter { $0.id != model.openFolderID }
            if !targetFolders.isEmpty {
                let submenuItem = NSMenuItem(title: model.text("移入文件夹"), action: nil, keyEquivalent: "")
                let submenu = NSMenu()
                for folder in targetFolders {
                    let entry = NSMenuItem(title: model.name(for: folder), action: #selector(ctxMoveToFolder(_:)), keyEquivalent: "")
                    entry.target = self
                    entry.representedObject = folder.id
                    submenu.addItem(entry)
                }
                submenuItem.submenu = submenu
                menu.addItem(submenuItem)
            }
        }

        if let appID = item.appID {
            menu.addItem(.separator())
            addItem("隐藏应用", action: #selector(ctxHideApp))
            if let app = model.app(for: appID) {
                menu.addItem(.separator())
                addItem("应用速览", action: #selector(ctxInspectApp))
                addItem("显示包内容", action: #selector(ctxShowPackageContents(_:)), represented: app.url)
                addItem("拷贝路径", action: #selector(ctxCopyPath(_:)), represented: app.url.path)
                addItem("在终端中打开所在目录", action: #selector(ctxOpenInTerminal(_:)), represented: app.url)
                let removable = !app.isSystemApplication && app.bundleIdentifier != AppCatalog.ownBundleIdentifier
                addItem(model.preferences.uninstallerPath.isEmpty ? "移至废纸篓…" : "使用卸载工具…",
                        action: #selector(ctxTrashApp), enabled: removable)
            }
        }
        return menu.items.isEmpty ? nil : menu
    }

    @objc private func ctxRevealInFinder(_ sender: NSMenuItem) {
        if let url = sender.representedObject as? URL { NSWorkspace.shared.activateFileViewerSelecting([url]) }
    }
    @objc private func ctxOpenSettings() { model.openSettings() }
    @objc private func ctxRenameFolder() {
        if let item = contextMenuItem, item.kind == .folder { model.beginRename(item) }
    }
    @objc private func ctxDissolveFolder() {
        if let item = contextMenuItem, item.kind == .folder { model.dissolve(item.id) }
    }
    @objc private func ctxMoveOutOfFolder() {
        if let appID = contextMenuItem?.appID { model.moveApp(appID, toFolder: nil) }
    }
    @objc private func ctxCreateFolder() {
        if let appID = contextMenuItem?.appID { model.createFolder(containing: appID) }
    }
    @objc private func ctxMoveToFolder(_ sender: NSMenuItem) {
        if let appID = contextMenuItem?.appID, let folderID = sender.representedObject as? String {
            model.moveApp(appID, toFolder: folderID)
        }
    }
    @objc private func ctxHideApp() {
        if let appID = contextMenuItem?.appID { model.setAppHidden(appID, hidden: true) }
    }
    @objc private func ctxInspectApp() {
        if let appID = contextMenuItem?.appID, let app = model.app(for: appID) { model.inspectingApp = app }
    }
    @objc private func ctxShowPackageContents(_ sender: NSMenuItem) {
        if let url = sender.representedObject as? URL {
            NSWorkspace.shared.open(url.appendingPathComponent("Contents", isDirectory: true))
        }
    }
    @objc private func ctxCopyPath(_ sender: NSMenuItem) {
        if let path = sender.representedObject as? String {
            NSPasteboard.general.clearContents()
            NSPasteboard.general.setString(path, forType: .string)
        }
    }
    @objc private func ctxOpenInTerminal(_ sender: NSMenuItem) {
        if let url = sender.representedObject as? URL {
            NSWorkspace.shared.open(
                [url.deletingLastPathComponent()],
                withApplicationAt: URL(fileURLWithPath: "/System/Applications/Utilities/Terminal.app"),
                configuration: NSWorkspace.OpenConfiguration()
            )
        }
    }
    @objc private func ctxTrashApp() {
        if let appID = contextMenuItem?.appID, let app = model.app(for: appID) {
            model.onTrashApplication?(app)
        }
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

        let gain = 0.0052 * (0.65 + style.sensitivity * 0.25)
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

        if !style.reduceMotion && (abs(velYaw) > 0.0002 || abs(velPitch) > 0.0002) {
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
        let sign: CGFloat = style.reversePaging ? -1 : 1
        let rawDX = event.hasPreciseScrollingDeltas ? event.scrollingDeltaX : event.scrollingDeltaX * 14
        let rawDY = event.hasPreciseScrollingDeltas ? event.scrollingDeltaY : event.scrollingDeltaY * 14
        let dx = rawDX * sign
        let dy = rawDY * sign
        guard dx != 0 || dy != 0 else { return }

        let gain = 0.0042 * (0.55 + style.sensitivity * 0.35)
        yaw += Double(dx) * gain
        pitch = max(-SphereProjectionEngine.maxPitch, min(SphereProjectionEngine.maxPitch, pitch + Double(dy) * gain))

        if !event.momentumPhase.isEmpty {
            // System trackpad already drives native momentum; do not stack custom inertia on top.
            scrollMomentumActive = true
            velYaw = 0; velPitch = 0
            stopAnimationLoop()
            renderFrame()
            return
        }

        if event.phase.contains(.began) {
            scrollMomentumActive = false
            velYaw = 0; velPitch = 0
        }

        // Only compute synthetic velocity for discrete wheel mice (no system momentum phase).
        if !event.hasPreciseScrollingDeltas && !style.reduceMotion {
            velYaw = Double(dx) * gain * 0.35
            velPitch = Double(dy) * gain * 0.35
            ensureAnimationLoopRunning()
        } else if event.phase.contains(.ended) || event.phase.contains(.cancelled) {
            scrollMomentumActive = false
            velYaw = 0; velPitch = 0
            stopAnimationLoop()
        }
        renderFrame()
    }
}
