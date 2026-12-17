import AppKit
import SwiftUI

private struct TileAppearanceKey: Equatable, Sendable {
    let iconSize: CGFloat
    let labelHeight: CGFloat
    let textScale: Double
    let showNames: Bool
    let font: String
    let weight: LauncherLabelWeight
    let color: LauncherLabelColor
    let colorHex: String
    let transparentLabels: Bool
    let vision: LauncherColorVision
    let magnify: Bool
    let animate: Bool
}
struct LauncherTile: View, Equatable {
    let model: LauncherModel
    @ObservedObject private var dragFeedback: TileDragFeedback
    let item: LayoutItem
    let selected: Bool
    let keyboardSelected: Bool
    let index: Int
    let displayName: String
    let accessibilityName: String
    private let appearance: TileAppearanceKey
    private let editing: Bool
    private let draggingID: String?
    private let freePlacement: Bool
    private let continuous: Bool
    /// Jiggle only when the user deliberately opened organize mode. Dragging an icon
    /// also sets `editing` so drop targets work, but must not start the wobble.
    private let wigglesInEditMode: Bool
    let action: () -> Void
    init(model: LauncherModel, item: LayoutItem, index: Int, selected: Bool, action: @escaping () -> Void) {
        self.model = model; self.item = item; self.index = index; self.selected = selected; self.keyboardSelected = selected && model.keyboardSelectionActive; self.action = action
        self.displayName = model.name(for: item)
        self.accessibilityName = model.text(item.kind == .folder ? "打开文件夹 " : "打开 ") + displayName
        self.editing = model.editing; self.draggingID = model.draggingID
        self.wigglesInEditMode = model.editing && model.organizesExplicitly && model.preferences.organizeWiggleEnabled
        self.freePlacement = model.usesFreePlacement; self.continuous = model.isContinuousScrolling
        let p = model.preferences
        self.appearance = TileAppearanceKey(iconSize: min(p.iconPoints(fullscreen: model.isFullscreen), max(24, model.tileWidth - 18)), labelHeight: p.labelHeight, textScale: p.textScalePercent, showNames: p.showNames, font: p.labelFontFamily, weight: p.labelWeight, color: p.labelColor, colorHex: p.labelColorHex, transparentLabels: p.backgroundTransparency > 0.7, vision: p.colorVision, magnify: p.magnificationEnabled, animate: p.animationsEnabled)
        self.dragFeedback = model.dragFeedback(for: item.id)
    }
    nonisolated static func == (lhs: Self, rhs: Self) -> Bool {
        lhs.model === rhs.model && lhs.item == rhs.item && lhs.index == rhs.index && lhs.selected == rhs.selected && lhs.keyboardSelected == rhs.keyboardSelected && lhs.displayName == rhs.displayName && lhs.accessibilityName == rhs.accessibilityName && lhs.appearance == rhs.appearance && lhs.editing == rhs.editing && lhs.draggingID == rhs.draggingID && lhs.freePlacement == rhs.freePlacement && lhs.continuous == rhs.continuous && lhs.wigglesInEditMode == rhs.wigglesInEditMode
    }
    private var iconSize: CGFloat { appearance.iconSize }
    @State private var hovered = false
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Environment(\.accessibilityReduceTransparency) private var reduceTransparency
    private var clearBackdrop: Bool { model.preferences.backgroundTransparency > 0.7 && !reduceTransparency }
    @Environment(\.colorScheme) private var colorScheme
    /// Folder artwork outline: stronger in dark mode and stronger still when the
    /// system increase-contrast option is on.
    private var folderStroke: Color {
        model.accentColor.opacity(AploVisual.tileStroke(dark: colorScheme == .dark,
                                                        increaseContrast: AploAccessibility.increasesContrast))
    }
    private var previewChildren: [String]? {
        guard dragFeedback.isMergeTarget,
              let sourceID = model.draggingID else { return nil }
        let source = model.browsingLayout.allItems.first { $0.id == sourceID }
        let incoming = source.map { $0.kind == .folder ? $0.children : [$0.appID].compactMap { $0 } }
            ?? (sourceID.hasPrefix("app:") ? [String(sourceID.dropFirst(4))] : [])
        let current = item.kind == .folder ? item.children : [item.appID].compactMap { $0 }
        var seen = Set<String>()
        return (current + incoming).filter { seen.insert($0).inserted }
    }
    /// The 3×3 folder preview. Built from plain stacks so laying it out costs nothing
    /// more than fixed frames; a fixed-column grid would run its own layout each pass.
    @ViewBuilder private func folderPreview(_ ids: [String]) -> some View {
        let side = iconSize * 0.23
        let visible = Array(ids.prefix(9))
        let rows = max(1, (visible.count + 2) / 3)
        VStack(spacing: 2) {
            ForEach(0..<rows, id: \.self) { row in
                HStack(spacing: 2) {
                    ForEach(0..<3, id: \.self) { column in
                        let index = row * 3 + column
                        if visible.indices.contains(index), let app = model.app(for: visible[index]) {
                            Image(nsImage: model.previewIcon(for: app, notifying: dragFeedback))
                                .resizable().interpolation(.high)
                                .frame(width: side, height: side)
                        } else {
                            Color.clear.frame(width: side, height: side)
                        }
                    }
                }
            }
        }.padding(4)
    }
    private var nativeIcon: NSImage? {
        guard item.kind == .app, previewChildren == nil, let id = item.appID, let app = model.app(for: id) else { return nil }
        return model.icon(for: app, notifying: dragFeedback)
    }
    private func iconIdentity(_ image: NSImage?) -> IconRenderIdentity {
        let preview = previewChildren
        var images: [ObjectIdentifier] = []
        if let image {
            images.append(ObjectIdentifier(image))
        } else {
            for id in (preview ?? item.children).prefix(9) {
                guard let app = model.app(for: id) else { continue }
                images.append(model.cachedIconIdentity(for: app))
            }
        }
        return IconRenderIdentity(item: item, children: preview,
                                  images: images,
                                  size: iconSize, colorVision: appearance.vision,
                                  badgePoints: 8 * appearance.textScale / 100, dark: colorScheme == .dark)
    }
    var body: some View {
        // Read the preference bundle once instead of copying the whole struct for every
        // modifier below; this body runs for every visible tile on every scroll frame.
        let p = appearance
        let image = nativeIcon
        let dragging = model.draggingID
        return Button(action: action) {
            VStack(spacing: 4) {
                DockMagnifiedIcon(identity: iconIdentity(image), image: image, enabled: p.magnify && !model.editing && dragging == nil && !reduceMotion,
                                  animated: p.animate && !reduceMotion,
                                  wiggling: wigglesInEditMode && draggingID == nil && p.animate && !reduceMotion) {
                Group {
                if item.kind == .folder || previewChildren != nil {
                    let folderRadius = AploVisual.folderRadius(for: iconSize)
                    let folderShape = RoundedRectangle(cornerRadius: folderRadius, style: .continuous)
                    let isMerging = previewChildren != nil
                    ZStack {
                        folderShape.fill(.ultraThinMaterial)
                        folderShape.fill(
                            LinearGradient(
                                colors: [
                                    model.accentColor.opacity(colorScheme == .dark ? 0.24 : 0.16),
                                    model.accentColor.opacity(colorScheme == .dark ? 0.06 : 0.04)
                                ],
                                startPoint: .topLeading,
                                endPoint: .bottomTrailing
                            )
                        )
                        folderShape.fill(
                            LinearGradient(
                                colors: [.white.opacity(colorScheme == .dark ? 0.14 : 0.48), .clear],
                                startPoint: .top,
                                endPoint: .center
                            )
                        )
                        folderShape.strokeBorder(
                            isMerging
                                ? AnyShapeStyle(model.accentColor.opacity(0.90))
                                : AnyShapeStyle(LinearGradient(
                                    colors: [.white.opacity(colorScheme == .dark ? 0.34 : 0.78), folderStroke],
                                    startPoint: .topLeading,
                                    endPoint: .bottomTrailing
                                )),
                            lineWidth: isMerging ? 1.8 : 1
                        )
                        // Plain stacks instead of a fixed VGrid: the grid runs its own
                        // column layout on every pass, while three rows of fixed frames
                        // produce the identical 3×3 preview for a fraction of the cost.
                        folderPreview(previewChildren ?? item.children)
                    }
                    .frame(width: iconSize, height: iconSize)
                    .shadow(color: .black.opacity(colorScheme == .dark ? 0.22 : 0.08), radius: AploVisual.hoverShadowRadius, y: 2)
                    .scaleEffect(isMerging && !reduceMotion ? 1.07 : (hovered && p.magnify && !model.editing && !reduceMotion ? 1.05 : 1))
                    .animation(reduceMotion || !p.animate || continuous ? nil : .easeOut(duration: 0.12), value: hovered)
                    .animation(reduceMotion || !p.animate ? nil : .spring(response: 0.24, dampingFraction: 0.76), value: isMerging)
                    .overlay(alignment: .topTrailing) {
                        if !isMerging {
                            Text("\(item.children.count)")
                                .lineLimit(1)
                                .minimumScaleFactor(0.5)
                                .font(.system(size: max(9, 8.5 * p.textScale / 100), weight: .bold, design: .rounded))
                                .monospacedDigit()
                                .padding(.horizontal, 5.5)
                                .padding(.vertical, 1.5)
                                .background(.regularMaterial, in: Capsule())
                                .overlay(
                                    Capsule().strokeBorder(
                                        LinearGradient(
                                            colors: [.white.opacity(colorScheme == .dark ? 0.28 : 0.75), .primary.opacity(0.14)],
                                            startPoint: .top,
                                            endPoint: .bottom
                                        ),
                                        lineWidth: 1
                                    )
                                )
                                .shadow(color: .black.opacity(0.16), radius: 2, y: 1)
                                .offset(x: 4, y: -4)
                        }
                    }
                } else if let id = item.appID, let app = model.app(for: id) {
                    Image(nsImage: model.icon(for: app, notifying: dragFeedback)).resizable().interpolation(.high).frame(width: iconSize, height: iconSize)
                }
                }
                }.frame(width: iconSize, height: iconSize)
                    .allowsHitTesting(false)
                    .opacity(dragging == item.id && !model.usesFreePlacement ? 0.25 : 1)
                Text(displayName).font(model.applicationLabelFont)
                    .foregroundStyle(model.applicationLabelColor)
                    .lineLimit(2).multilineTextAlignment(.center)
                    .padding(.horizontal, clearBackdrop ? 4 : 0)
                    .shadow(color: clearBackdrop && !model.pageTransitionActive
                            ? LauncherModel.applicationLabelShadow(color: p.color, hex: p.colorHex) : .clear,
                            radius: continuous ? 0 : 1, y: 1)
                    .frame(height: p.labelHeight, alignment: .top)
                    .opacity(p.showNames ? 1 : 0).accessibilityHidden(!p.showNames)
            }
            .padding(.top, 10).padding(.bottom, 4).frame(maxWidth: .infinity)
            .contentShape(Rectangle())
        }
        .zIndex(hovered ? 1 : 0)
        .buttonStyle(LauncherPressStyle(animated: p.animate && !reduceMotion, externallyPressed: dragFeedback.isPressed))
        .modifier(TilePointerFeedback(continuous: continuous, hovered: $hovered,
                                      tooltip: p.showNames ? nil : displayName))
        .animation(reduceMotion || continuous || !p.animate || dragging != nil ? nil : .easeOut(duration: 0.12), value: hovered)
        .overlay {
            if let indicator = dragFeedback.indicator {
                if indicator == .merge {
                    RoundedRectangle(cornerRadius: AploVisual.highlightRadius).strokeBorder(model.accentColor, lineWidth: 2)
                        .padding(3).allowsHitTesting(false)
                } else {
                    Capsule().fill(model.accentColor).frame(width: 3)
                        .padding(.vertical, 8)
                        .frame(maxWidth: .infinity, alignment: indicator == .before ? .leading : .trailing)
                        .allowsHitTesting(false)
                }
            } else if keyboardSelected {
                // Soft translucent halo pad + crisp inner accent ring.
                let ringShape = RoundedRectangle(cornerRadius: AploVisual.highlightRadius, style: .continuous)
                ZStack {
                    ringShape
                        .fill(model.accentColor.opacity(colorScheme == .dark ? 0.10 : 0.07))
                        .padding(3)
                    ringShape
                        .strokeBorder(model.accentColor.opacity(0.95), lineWidth: 1.7)
                        .padding(3)
                    RoundedRectangle(cornerRadius: AploVisual.highlightRadius + 2.5, style: .continuous)
                        .strokeBorder(model.accentColor.opacity(0.28), lineWidth: 1)
                }
                .allowsHitTesting(false)
            }
        }
        .overlay(alignment: .topTrailing) {
            if keyboardSelected && model.isSearching && dragging == nil && !editing {
                let capShape = RoundedRectangle(cornerRadius: 5.5, style: .continuous)
                Text(model.text("↵ 打开"))
                    .font(.system(size: 10, weight: .semibold, design: .rounded))
                    .foregroundStyle(.primary)
                    .lineLimit(1)
                    .padding(.horizontal, 6)
                    .padding(.vertical, 2)
                    .background(.regularMaterial, in: capShape)
                    .overlay(
                        capShape.strokeBorder(
                            LinearGradient(
                                colors: [.white.opacity(colorScheme == .dark ? 0.30 : 0.80), model.accentColor.opacity(0.38)],
                                startPoint: .top,
                                endPoint: .bottom
                            ),
                            lineWidth: 1
                        )
                    )
                    .shadow(color: .black.opacity(0.18), radius: 2, y: 1)
                    .padding(5)
                    .allowsHitTesting(false)
                    .accessibilityHidden(true)
            }
        }
        .scaleEffect(keyboardSelected && p.animate && !reduceMotion ? 1.08 : 1)
        // One shadow for both states: a wide accent glow for keyboard focus, a short
        // neutral lift on hover. Kept as a single modifier so idle tiles stay flat.
        .shadow(color: tileShadow, radius: tileShadowRadius)
        .animation(reduceMotion || !p.animate ? nil : .easeOut(duration: 0.15), value: keyboardSelected)
        .accessibilityLabel(accessibilityName)
        .accessibilityAddTraits(selected ? .isSelected : [])
    }
    private var tileShadow: Color {
        guard appearance.animate, !reduceMotion else { return .clear }
        if keyboardSelected { return model.accentColor.opacity(0.30) }
        if hovered && !continuous && !editing && draggingID == nil { return .black.opacity(0.16) }
        return .clear
    }
    private var tileShadowRadius: CGFloat {
        keyboardSelected ? AploVisual.focusShadowRadius : AploVisual.hoverShadowRadius
    }
}

// Continuous scrolling uses the native magnification controller. Registering another
// SwiftUI hover handler per tile makes every scroll step hit-test the whole grid.
private struct TilePointerFeedback: ViewModifier {
    let continuous: Bool
    @Binding var hovered: Bool
    let tooltip: String?

    func body(content: Content) -> some View {
        let tile = Group {
            if continuous { content }
            else { content.onHover { hovered = $0 } }
        }
        if let tooltip { tile.help(tooltip) }
        else { tile }
    }
}

private struct LauncherPressStyle: ButtonStyle {
    let animated: Bool
    var externallyPressed = false
    func makeBody(configuration: Configuration) -> some View {
        let pressed = configuration.isPressed || externallyPressed
        configuration.label
            .scaleEffect(pressed && animated ? 0.92 : 1)
            .opacity(pressed && animated ? 0.8 : 1)
            .animation(animated ? .interactiveSpring(response: 0.18, dampingFraction: 0.7) : nil, value: pressed)
    }
}
