import AppKit
import SwiftUI

enum SettingsPalette {
    static func canvas(dark: Bool) -> NSColor {
        rgb(dark ? 0x0C0D0F : 0xF3F5F7)
    }

    static func sidebar(dark: Bool) -> Color {
        Color(nsColor: rgb(dark ? 0x090A0C : 0xE9EEF2))
    }

    static func card(dark: Bool) -> Color {
        Color(nsColor: rgb(dark ? 0x15161A : 0xFAFBFC))
    }

    static func cardTop(dark: Bool) -> Color {
        Color(nsColor: rgb(dark ? 0x181A1F : 0xFFFFFF))
    }

    static func cardBottom(dark: Bool) -> Color {
        Color(nsColor: rgb(dark ? 0x121317 : 0xF7F9FB))
    }

    static func controlTop(dark: Bool) -> Color {
        Color(nsColor: rgb(dark ? 0x202227 : 0xF8F9FB))
    }

    static func controlBottom(dark: Bool) -> Color {
        Color(nsColor: rgb(dark ? 0x17181C : 0xEFF2F6))
    }

    static func track(dark: Bool) -> Color {
        Color(nsColor: rgb(dark ? 0x0A0B0D : 0xEDF0F5))
    }

    private static func rgb(_ hex: UInt32) -> NSColor {
        NSColor(srgbRed: CGFloat((hex >> 16) & 255) / 255,
                green: CGFloat((hex >> 8) & 255) / 255,
                blue: CGFloat(hex & 255) / 255, alpha: 1)
    }
}

struct SettingsBackdropView: View {
    let accentColor: Color
    @Environment(\.colorScheme) private var scheme

    var body: some View {
        ZStack {
            Color(nsColor: SettingsPalette.canvas(dark: scheme == .dark))
            if scheme == .dark {
                // Subtle matte overhead studio sheen (pure neutral white, zero colored glow)
                LinearGradient(
                    colors: [Color.white.opacity(0.032), Color.white.opacity(0.008), .clear],
                    startPoint: .top,
                    endPoint: .center
                )
                .allowsHitTesting(false)
            }
        }
        .ignoresSafeArea()
    }
}

struct SettingsSidebar: View {
    let model: LauncherModel
    let appIcon: NSImage
    var version: String = ""
    @Binding var category: SettingsCategory
    @Binding var query: String
    @FocusState private var searchFocused: Bool
    @Environment(\.colorScheme) private var scheme

    var body: some View {
        VStack(alignment: .leading, spacing: 14) {
            HStack(alignment: .center, spacing: 10) {
                Image(nsImage: appIcon)
                    .resizable()
                    .interpolation(.high)
                    .frame(width: 32, height: 32)
                    .shadow(color: .black.opacity(0.16), radius: 3, y: 1)
                    .accessibilityHidden(true)
                VStack(alignment: .leading, spacing: 2) {
                    HStack(alignment: .center, spacing: 6) {
                        Text("Aplo")
                            .font(.system(size: 15.5, weight: .bold))
                        if !version.isEmpty {
                            Text("v\(version)")
                                .font(.system(size: 10, weight: .semibold, design: .monospaced))
                                .foregroundStyle(model.accentColor)
                                .padding(.horizontal, 5.5)
                                .padding(.vertical, 1.5)
                                .background(model.accentColor.opacity(scheme == .dark ? 0.18 : 0.12), in: Capsule())
                        }
                    }
                    Text(model.text("设置"))
                        .font(.system(size: 11))
                        .foregroundStyle(.secondary)
                }
                Spacer(minLength: 0)
            }
            .padding(.horizontal, 6)
            .padding(.top, 2)

            HStack(alignment: .center, spacing: 7) {
                Image(systemName: "magnifyingglass")
                    .font(.system(size: 12, weight: .medium))
                    .foregroundStyle(searchFocused ? model.accentColor : .secondary)
                TextField(model.text("搜索设置"), text: $query)
                    .textFieldStyle(.plain)
                    .font(.system(size: 12.5))
                    .focused($searchFocused)
                    .onChange(of: searchFocused) { focused in
                        if focused && model.recordingShortcut { model.cancelRecording() }
                    }
                    .onExitCommand {
                        if !query.isEmpty { query = "" } else { searchFocused = false }
                    }
                if !query.isEmpty {
                    Button { query = "" } label: {
                        Image(systemName: "xmark.circle.fill")
                            .font(.system(size: 12.5))
                            .foregroundStyle(.secondary)
                    }
                    .buttonStyle(.plain)
                    .accessibilityLabel(model.text("清空搜索"))
                }
            }
            .padding(.horizontal, 10)
            .frame(height: 30)
            .background(
                scheme == .dark
                    ? Color(red: 0.095, green: 0.099, blue: 0.114)
                    : Color.white.opacity(0.84),
                in: RoundedRectangle(cornerRadius: 8, style: .continuous)
            )
            .overlay(
                RoundedRectangle(cornerRadius: 8, style: .continuous)
                    .strokeBorder(
                        searchFocused ? model.accentColor.opacity(0.72) : (scheme == .dark ? Color.white.opacity(0.11) : Color.primary.opacity(0.09)),
                        lineWidth: searchFocused ? 1.5 : 1
                    )
            )

            ScrollView {
                VStack(spacing: 4) {
                    ForEach(SettingsCategory.allCases, id: \.self) { section in
                        SettingsSidebarRow(
                            title: model.text(section.title),
                            icon: section.icon,
                            selected: section == category && query.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty,
                            accentColor: model.accentColor
                        ) {
                            if model.recordingShortcut { model.cancelRecording() }
                            if !query.isEmpty { query = "" }
                            category = section
                        }
                        .accessibilityLabel(model.text(section.title) + " · " + model.text("设置"))
                        .accessibilityAddTraits(category == section ? .isSelected : [])
                    }
                }
            }
            .scrollIndicators(.automatic)

            Text(model.text("设置自动保存"))
                .font(.system(size: 11.5))
                .foregroundStyle(.tertiary)
                .padding(.horizontal, 8)
                .padding(.top, 2)
                .frame(maxWidth: .infinity, alignment: .leading)
        }
        .padding(14)
        .frame(width: 236)
        .frame(maxHeight: .infinity)
        .background {
            SettingsPalette.sidebar(dark: scheme == .dark).ignoresSafeArea()
        }
        .overlay(alignment: .trailing) {
            Rectangle()
                .fill(.primary.opacity(scheme == .dark ? 0.10 : 0.08))
                .frame(width: 1)
                .ignoresSafeArea()
                .allowsHitTesting(false)
        }
    }
}

private struct SettingsSidebarRow: View {
    let title: String
    let icon: String
    let selected: Bool
    let accentColor: Color
    let action: () -> Void
    @Environment(\.colorScheme) private var scheme
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var hovered = false

    var body: some View {
        Button(action: action) {
            HStack(alignment: .center, spacing: 10) {
                ZStack {
                    RoundedRectangle(cornerRadius: 6, style: .continuous)
                        .fill(
                            selected
                                ? AnyShapeStyle(LinearGradient(
                                    colors: [accentColor, accentColor.opacity(0.80)],
                                    startPoint: .topLeading,
                                    endPoint: .bottomTrailing
                                ))
                                : AnyShapeStyle(Color.primary.opacity(scheme == .dark ? 0.08 : 0.055))
                        )
                    Image(systemName: icon)
                        .font(.system(size: 12, weight: .semibold))
                        .foregroundStyle(selected ? Color.white : (hovered ? .primary : .secondary))
                }
                .frame(width: 24, height: 24)
                .shadow(color: selected ? accentColor.opacity(0.28) : .clear, radius: 2, y: 1)

                Text(title)
                    .font(.system(size: 13, weight: selected ? .semibold : .medium))
                    .foregroundStyle(selected ? .primary : (hovered ? .primary : .secondary))
                    .lineLimit(1)

                Spacer(minLength: 0)
            }
            .padding(.horizontal, 8)
            .frame(minHeight: 34)
            .background(
                RoundedRectangle(cornerRadius: 8, style: .continuous)
                    .fill(
                        selected
                            ? accentColor.opacity(scheme == .dark ? 0.17 : 0.12)
                            : (hovered ? Color.primary.opacity(scheme == .dark ? 0.06 : 0.045) : .clear)
                    )
            )
            .overlay(
                RoundedRectangle(cornerRadius: 8, style: .continuous)
                    .strokeBorder(selected ? accentColor.opacity(0.32) : .clear, lineWidth: 1)
            )
            .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .onHover { hovered = $0 }
        .animation(reduceMotion ? nil : .easeOut(duration: 0.12), value: hovered)
    }
}

struct SettingsCardSurface: ViewModifier {
    var highlighted = false
    var accent: Color = .accentColor
    @Environment(\.colorScheme) private var scheme
    @Environment(\.colorSchemeContrast) private var contrast

    func body(content: Content) -> some View {
        let shape = RoundedRectangle(cornerRadius: 12, style: .continuous)
        let dark = scheme == .dark
        let borderStyle: AnyShapeStyle = highlighted
            ? AnyShapeStyle(accent)
            : (dark
                ? AnyShapeStyle(LinearGradient(
                    colors: [
                        Color.white.opacity(contrast == .increased ? 0.30 : 0.14),
                        Color.white.opacity(contrast == .increased ? 0.18 : 0.055)
                    ],
                    startPoint: .top,
                    endPoint: .bottom
                ))
                : AnyShapeStyle(Color.primary.opacity(contrast == .increased ? 0.27 : 0.09)))
        content
            .background(
                LinearGradient(
                    colors: [SettingsPalette.cardTop(dark: dark), SettingsPalette.cardBottom(dark: dark)],
                    startPoint: .top,
                    endPoint: .bottom
                ),
                in: shape
            )
            .overlay {
                shape.strokeBorder(borderStyle, lineWidth: highlighted ? 2 : 1)
                    .allowsHitTesting(false)
            }
            .shadow(color: dark ? Color.black.opacity(0.36) : Color.black.opacity(0.03), radius: dark ? 10 : 3, y: dark ? 4 : 1)
    }
}

struct SettingsGroup<Content: View>: View {
    let title: String
    let icon: String
    let model: LauncherModel
    let highlighted: Bool
    var collapsible = false
    @State private var expanded = false
    let content: Content

    var body: some View {
        VStack(alignment: .leading, spacing: 13) {
            let heading = HStack(alignment: .center, spacing: 7) {
                Image(systemName: icon)
                    .font(.system(size: 13, weight: .medium))
                    .foregroundStyle(.secondary)
                    .frame(width: 16)
                    .accessibilityHidden(true)

                Text(model.text(title))
                    .font(.system(size: 14, weight: .semibold))
            }
            if collapsible {
                DisclosureGroup(isExpanded: $expanded) {
                    VStack(alignment: .leading, spacing: 13) { content }
                        .font(.system(size: 13)).controlSize(.regular).padding(.top, 10)
                } label: { heading }
                .onAppear { if highlighted { expanded = true } }
                .onChange(of: highlighted) { if $0 { expanded = true } }
            } else {
                heading
                content.font(.system(size: 13)).controlSize(.regular)
            }
        }
        .padding(16)
        .frame(maxWidth: .infinity, alignment: .leading)
        .modifier(SettingsCardSurface(highlighted: highlighted, accent: model.accentColor))
        .id(title)
    }
}

struct SettingsDivider: View {
    var body: some View {
        Rectangle().fill(.primary.opacity(0.075)).frame(height: 1)
    }
}

struct SettingsFormRow<Control: View>: View {
    let title: String
    var controlWidth: CGFloat? = nil
    let control: Control
    init(_ title: String, controlWidth: CGFloat? = nil, @ViewBuilder control: () -> Control) {
        self.title = title
        self.controlWidth = controlWidth
        self.control = control()
    }
    var body: some View {
        ViewThatFits(in: .horizontal) {
            HStack(alignment: .center, spacing: 16) {
                Text(title)
                    .font(.system(size: 13))
                    .fixedSize()
                Spacer(minLength: 16)
                if let controlWidth {
                    control.frame(width: controlWidth, alignment: .trailing)
                } else {
                    control.fixedSize(horizontal: true, vertical: false)
                }
            }
            .frame(minHeight: 30)
            VStack(alignment: .leading, spacing: 8) {
                Text(title)
                    .font(.system(size: 13))
                    .fixedSize(horizontal: false, vertical: true)
                control.frame(maxWidth: .infinity, alignment: .trailing)
            }
        }
        .frame(maxWidth: .infinity)
    }
}

/// Compact custom dropdown pill with strictly centered label + chevron, replacing heavy full-width AppKit popups.
struct SettingsMenuPicker<Value: Hashable>: View {
    let title: String
    @Binding var selection: Value
    let options: [(Value, String)]
    let accentColor: Color
    var minWidth: CGFloat = 82
    var maxWidth: CGFloat? = 230
    @Environment(\.colorScheme) private var scheme
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var hovered = false

    private var selectedLabel: String {
        options.first(where: { $0.0 == selection })?.1 ?? ""
    }

    var body: some View {
        let shape = RoundedRectangle(cornerRadius: 8, style: .continuous)
        let fillGradient = LinearGradient(
            colors: scheme == .dark
                ? [
                    Color(red: 0.138, green: 0.144, blue: 0.162).opacity(hovered && isEnabled ? 1.0 : 0.92),
                    Color(red: 0.098, green: 0.102, blue: 0.116).opacity(hovered && isEnabled ? 1.0 : 0.96)
                ]
                : [
                    Color(red: 0.972, green: 0.977, blue: 0.988).opacity(hovered && isEnabled ? 0.95 : 1.0),
                    Color(red: 0.938, green: 0.947, blue: 0.968).opacity(hovered && isEnabled ? 1.0 : 0.92)
                ],
            startPoint: .top,
            endPoint: .bottom
        )
        let borderColor: Color = hovered && isEnabled
            ? accentColor.opacity(0.55)
            : (scheme == .dark ? .white.opacity(0.13) : Color(red: 0.15, green: 0.20, blue: 0.32).opacity(0.13))

        Menu {
            ForEach(Array(options.enumerated()), id: \.offset) { _, option in
                Button {
                    selection = option.0
                } label: {
                    if selection == option.0 {
                        Label(option.1, systemImage: "checkmark")
                    } else {
                        Text(option.1)
                    }
                }
            }
        } label: {
            HStack(alignment: .center, spacing: 6) {
                Text(selectedLabel)
                    .font(.system(size: 12.5, weight: .medium))
                    .foregroundStyle(.primary)
                    .lineLimit(1)
                    .truncationMode(.tail)
                Image(systemName: "chevron.up.chevron.down")
                    .font(.system(size: 9.5, weight: .bold))
                    .foregroundStyle(hovered && isEnabled ? accentColor : .secondary)
            }
            .padding(.horizontal, 12)
            .frame(minWidth: minWidth, maxWidth: maxWidth, minHeight: 28, alignment: .center)
            .background(fillGradient, in: shape)
            .overlay(shape.strokeBorder(borderColor, lineWidth: 1))
            .shadow(color: .black.opacity(scheme == .dark ? 0.18 : 0.035), radius: 1.5, y: 1)
            .contentShape(shape)
        }
        .buttonStyle(.plain)
        .fixedSize(horizontal: true, vertical: false)
        .opacity(isEnabled ? 1 : 0.45)
        .onHover { hovered = $0 }
        .animation(reduceMotion ? nil : .easeOut(duration: 0.12), value: hovered)
        .accessibilityLabel(title + " · " + selectedLabel)
    }
}

enum SettingsButtonTone {
    case secondary
    case accent(Color)
    case destructive
}

struct SettingsActionButtonStyle: ButtonStyle {
    var tone: SettingsButtonTone = .secondary
    var compact = false
    @Environment(\.colorScheme) private var scheme
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var hovered = false

    func makeBody(configuration: Configuration) -> some View {
        let radius: CGFloat = compact ? 7 : 8
        let shape = RoundedRectangle(cornerRadius: radius, style: .continuous)
        let active = hovered && isEnabled

        let fill: AnyShapeStyle = {
            switch tone {
            case .secondary:
                if scheme == .dark {
                    let boost = configuration.isPressed ? 0.04 : (active ? 0.022 : 0)
                    return AnyShapeStyle(LinearGradient(
                        colors: [
                            Color(red: 0.138 + boost, green: 0.144 + boost, blue: 0.162 + boost),
                            Color(red: 0.098 + boost, green: 0.102 + boost, blue: 0.116 + boost)
                        ],
                        startPoint: .top,
                        endPoint: .bottom
                    ))
                } else {
                    let darken = configuration.isPressed ? 0.035 : (active ? 0.015 : 0)
                    return AnyShapeStyle(LinearGradient(
                        colors: [
                            Color(red: 0.972 - darken, green: 0.977 - darken, blue: 0.988 - darken),
                            Color(red: 0.938 - darken, green: 0.947 - darken, blue: 0.968 - darken)
                        ],
                        startPoint: .top,
                        endPoint: .bottom
                    ))
                }
            case .accent(let color):
                return AnyShapeStyle(color.opacity(scheme == .dark
                    ? (configuration.isPressed ? 0.34 : (active ? 0.26 : 0.18))
                    : (configuration.isPressed ? 0.24 : (active ? 0.18 : 0.12))))
            case .destructive:
                return AnyShapeStyle(Color.red.opacity(scheme == .dark
                    ? (configuration.isPressed ? 0.28 : (active ? 0.22 : 0.14))
                    : (configuration.isPressed ? 0.18 : (active ? 0.13 : 0.08))))
            }
        }()

        let border: Color = {
            switch tone {
            case .secondary:
                return scheme == .dark
                    ? .white.opacity(active ? 0.24 : 0.15)
                    : Color(red: 0.15, green: 0.20, blue: 0.32).opacity(active ? 0.20 : 0.125)
            case .accent(let color):
                return color.opacity(active ? 0.55 : 0.38)
            case .destructive:
                return Color.red.opacity(active ? 0.48 : 0.30)
            }
        }()

        let foreground: Color = {
            switch tone {
            case .secondary: return .primary
            case .accent(let color): return scheme == .dark ? .primary : color
            case .destructive: return scheme == .dark ? Color(red: 1.0, green: 0.52, blue: 0.50) : .red
            }
        }()

        configuration.label
            .font(.system(size: compact ? 12 : 12.5, weight: .medium))
            .foregroundStyle(foreground)
            .multilineTextAlignment(.center)
            .padding(.horizontal, compact ? 10 : 12)
            .frame(minHeight: compact ? 25 : 28, alignment: .center)
            .background(fill, in: shape)
            .overlay(shape.strokeBorder(border, lineWidth: 1))
            .shadow(color: .black.opacity(isEnabled ? (scheme == .dark ? 0.14 : 0.03) : 0), radius: 1.5, y: 1)
            .scaleEffect(configuration.isPressed && !reduceMotion ? 0.97 : 1)
            .opacity(isEnabled ? 1 : 0.42)
            .contentShape(shape)
            .onHover { hovered = $0 }
            .animation(reduceMotion ? nil : .easeOut(duration: 0.12), value: hovered)
            .animation(reduceMotion ? nil : .easeOut(duration: 0.12), value: configuration.isPressed)
    }
}

extension View {
    func settingsButton(_ tone: SettingsButtonTone = .secondary, compact: Bool = false) -> some View {
        buttonStyle(SettingsActionButtonStyle(tone: tone, compact: compact))
    }
}

/// Pure SwiftUI segmented control with floating indicator card and guaranteed text centering.
struct SettingsSegmentedPicker<Value: Hashable>: View {
    let title: String
    @Binding var selection: Value
    let options: [(Value, String)]
    let accentColor: Color
    @Environment(\.colorScheme) private var scheme
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Namespace private var indicatorNamespace

    private var segmentWidth: CGFloat {
        let font = NSFont.systemFont(ofSize: 12.5, weight: .semibold)
        let longest = options.map { ($0.1 as NSString).size(withAttributes: [.font: font]).width }.max() ?? 0
        return max(58, ceil(longest) + 22)
    }

    var body: some View {
        let trackShape = RoundedRectangle(cornerRadius: 9, style: .continuous)
        ViewThatFits(in: .horizontal) {
            HStack(spacing: 3) {
                segments(width: segmentWidth)
            }
            .fixedSize(horizontal: true, vertical: false)
            VStack(spacing: 3) {
                segments(width: nil)
            }
        }
        .padding(3)
        .background(
            SettingsPalette.track(dark: scheme == .dark),
            in: trackShape
        )
        .overlay(trackShape.strokeBorder(scheme == .dark ? Color.white.opacity(0.11) : Color.primary.opacity(0.085)).allowsHitTesting(false))
        .opacity(isEnabled ? 1 : 0.45)
        .animation(reduceMotion ? nil : .spring(response: 0.22, dampingFraction: 0.84), value: selection)
        .accessibilityElement(children: .contain)
        .accessibilityLabel(title)
    }

    private func segments(width: CGFloat?) -> some View {
        ForEach(Array(options.enumerated()), id: \.offset) { _, option in
            let selected = selection == option.0
            let pillShape = RoundedRectangle(cornerRadius: 6.5, style: .continuous)
            Button {
                selection = option.0
            } label: {
                Text(option.1)
                    .font(.system(size: 12.5, weight: selected ? .semibold : .regular))
                    .foregroundStyle(selected ? .primary : .secondary)
                    .multilineTextAlignment(.center)
                    .padding(.horizontal, 8)
                    .frame(maxWidth: .infinity, minHeight: 24, alignment: .center)
                    .padding(.vertical, 1.5)
                    .frame(width: width)
                    .background {
                        if selected {
                            ZStack {
                                pillShape.fill(scheme == .dark ? Color.white.opacity(0.10) : Color.white.opacity(0.92))
                                pillShape.fill(accentColor.opacity(scheme == .dark ? 0.24 : 0.14))
                            }
                            .overlay(pillShape.strokeBorder(accentColor.opacity(0.42), lineWidth: 1))
                            .shadow(color: .black.opacity(scheme == .dark ? 0.22 : 0.06), radius: 2, y: 1)
                            .matchedGeometryEffect(id: "segmentIndicator", in: indicatorNamespace)
                        }
                    }
                    .contentShape(Rectangle())
            }
            .buttonStyle(.plain)
            .accessibilityAddTraits(selected ? .isSelected : [])
        }
    }
}

struct SettingsValueBadge: View {
    let text: String
    var accentColor: Color? = nil
    @Environment(\.colorScheme) private var scheme

    var body: some View {
        let tint = accentColor ?? .accentColor
        let shape = RoundedRectangle(cornerRadius: 7, style: .continuous)
        Text(text)
            .font(.system(size: 12, weight: .semibold, design: .monospaced))
            .monospacedDigit()
            .foregroundStyle(.primary)
            .lineLimit(1)
            .frame(minWidth: 54, minHeight: 25, alignment: .center)
            .padding(.horizontal, 6)
            .background(tint.opacity(scheme == .dark ? 0.15 : 0.10), in: shape)
            .overlay(shape.strokeBorder(tint.opacity(scheme == .dark ? 0.30 : 0.22), lineWidth: 1))
    }
}

struct SettingsStatusPill: View {
    let text: String
    var icon: String? = nil
    var tint: Color? = nil
    @Environment(\.colorScheme) private var scheme

    var body: some View {
        let shape = Capsule()
        let baseTint = tint ?? .primary
        let fillOpacity: Double = tint != nil ? (scheme == .dark ? 0.16 : 0.11) : (scheme == .dark ? 0.08 : 0.05)
        let borderOpacity: Double = tint != nil ? 0.30 : 0.12
        HStack(alignment: .center, spacing: 5) {
            if let icon {
                Image(systemName: icon)
                    .font(.system(size: 11, weight: .semibold))
                    .foregroundStyle(tint ?? .secondary)
            }
            Text(text)
                .font(.system(size: 12, weight: .medium))
                .foregroundStyle(tint ?? .secondary)
                .lineLimit(1)
        }
        .padding(.horizontal, 9)
        .frame(minHeight: 25, alignment: .center)
        .background(baseTint.opacity(fillOpacity), in: shape)
        .overlay(shape.strokeBorder(baseTint.opacity(borderOpacity), lineWidth: 1))
    }
}

struct SettingsDisclosureCard<Content: View>: View {
    let title: String
    var icon: String? = nil
    @Binding var isExpanded: Bool
    let accentColor: Color
    let content: Content
    @Environment(\.colorScheme) private var scheme
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var hovered = false

    init(_ title: String, icon: String? = nil, isExpanded: Binding<Bool>, accentColor: Color, @ViewBuilder content: () -> Content) {
        self.title = title
        self.icon = icon
        self._isExpanded = isExpanded
        self.accentColor = accentColor
        self.content = content()
    }

    var body: some View {
        let shape = RoundedRectangle(cornerRadius: 10, style: .continuous)
        VStack(alignment: .leading, spacing: 0) {
            Button {
                withAnimation(reduceMotion ? nil : .easeInOut(duration: 0.16)) {
                    isExpanded.toggle()
                }
            } label: {
                HStack(alignment: .center, spacing: 8) {
                    if let icon {
                        Image(systemName: icon)
                            .font(.system(size: 12, weight: .semibold))
                            .foregroundStyle(accentColor)
                    }
                    Text(title)
                        .font(.system(size: 12.5, weight: .semibold))
                        .foregroundStyle(.primary)
                    Spacer(minLength: 8)
                    Image(systemName: "chevron.right")
                        .font(.system(size: 10.5, weight: .bold))
                        .foregroundStyle(hovered ? accentColor : .secondary)
                        .rotationEffect(.degrees(isExpanded ? 90 : 0))
                        .frame(width: 20, height: 20)
                        .background(.primary.opacity(0.06), in: Circle())
                }
                .padding(.horizontal, 12)
                .frame(minHeight: 34)
                .contentShape(Rectangle())
            }
            .buttonStyle(.plain)
            .onHover { hovered = $0 }

            if isExpanded {
                SettingsDivider()
                    .padding(.horizontal, 12)
                content
                    .padding(12)
            }
        }
        .background(
            scheme == .dark ? Color.white.opacity(hovered ? 0.055 : 0.035) : Color.black.opacity(hovered ? 0.04 : 0.025),
            in: shape
        )
        .overlay(shape.strokeBorder(.primary.opacity(scheme == .dark ? 0.12 : 0.08), lineWidth: 1))
    }
}

struct ShortcutKeycaps: View {
    let model: LauncherModel
    @Environment(\.colorScheme) private var scheme
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var glowing = false

    private var keys: [String] {
        var name = model.shortcutDisplayName
        var result: [String] = []
        while let first = name.first, "⌃⌥⇧⌘".contains(first) {
            result.append(String(name.removeFirst()))
        }
        result.append(name)
        return result
    }

    var body: some View {
        Button {
            if model.recordingShortcut { model.cancelRecording() } else { model.beginRecording() }
        } label: {
            HStack(alignment: .center, spacing: 6) {
                if model.recordingShortcut {
                    Circle()
                        .fill(model.accentColor)
                        .frame(width: 7, height: 7)
                        .opacity(glowing ? 1.0 : 0.35)
                    Text(model.text("请按下新快捷键…"))
                        .font(.system(size: 12.5, weight: .semibold))
                        .foregroundStyle(.primary)
                } else {
                    ForEach(Array(keys.enumerated()), id: \.offset) { _, key in
                        let capShape = RoundedRectangle(cornerRadius: 6.5, style: .continuous)
                        Text(key)
                            .font(.system(size: 13, weight: .semibold))
                            .foregroundStyle(.primary)
                            .frame(minWidth: 30, minHeight: 28, alignment: .center)
                            .padding(.horizontal, 7)
                            .background(
                                LinearGradient(
                                    colors: scheme == .dark
                                        ? [Color.white.opacity(0.15), Color.white.opacity(0.09)]
                                        : [Color.white, Color(white: 0.94)],
                                    startPoint: .top,
                                    endPoint: .bottom
                                ),
                                in: capShape
                            )
                            .overlay(
                                capShape.strokeBorder(
                                    LinearGradient(
                                        colors: [.white.opacity(scheme == .dark ? 0.26 : 0.85), .primary.opacity(0.16)],
                                        startPoint: .top,
                                        endPoint: .bottom
                                    ),
                                    lineWidth: 1
                                )
                            )
                            .shadow(color: .black.opacity(scheme == .dark ? 0.35 : 0.12), radius: 1, y: 1.5)
                    }
                }
            }
            .padding(.horizontal, model.recordingShortcut ? 12 : 6)
            .padding(.vertical, 5)
            .frame(minHeight: 38)
            .background(
                model.recordingShortcut
                    ? model.accentColor.opacity(scheme == .dark ? 0.14 : 0.09)
                    : Color.primary.opacity(scheme == .dark ? 0.045 : 0.03),
                in: RoundedRectangle(cornerRadius: 10, style: .continuous)
            )
            .overlay(
                RoundedRectangle(cornerRadius: 10, style: .continuous)
                    .strokeBorder(
                        model.recordingShortcut
                            ? model.accentColor.opacity(glowing ? 0.95 : 0.42)
                            : .primary.opacity(0.10),
                        lineWidth: model.recordingShortcut ? 1.5 : 1
                    )
            )
        }
        .buttonStyle(.plain)
        .onChange(of: model.recordingShortcut) { recording in
            glowing = false
            if recording && !reduceMotion {
                withAnimation(.easeInOut(duration: 0.75).repeatForever(autoreverses: true)) { glowing = true }
            }
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(model.text(model.recordingShortcut ? "请按下新快捷键…" : model.shortcutDisplayName))
    }
}

struct LauncherHoverPill: ViewModifier {
    var clearBackdrop = false
    var horizontalPadding: CGFloat = 8
    var minHeight: CGFloat = 34
    var restingFill = true
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var hovered = false
    func body(content: Content) -> some View {
        let tint: Color = clearBackdrop ? .white : .primary
        let fillOpacity: Double = hovered
            ? (clearBackdrop ? 0.22 : 0.14)
            : (restingFill ? (clearBackdrop ? 0.10 : 0.065) : 0)
        let strokeOpacity: Double = hovered
            ? (clearBackdrop ? 0.30 : 0.18)
            : (restingFill ? (clearBackdrop ? 0.16 : 0.08) : 0)
        content.padding(.horizontal, horizontalPadding).frame(minHeight: minHeight)
            .background(tint.opacity(fillOpacity), in: Capsule())
            .overlay(Capsule().strokeBorder(tint.opacity(strokeOpacity)))
            .contentShape(Capsule())
            .onHover { hovered = $0 }
            .animation(reduceMotion ? nil : .easeOut(duration: 0.12), value: hovered)
    }
}
