import AppKit
import SwiftUI

struct SettingsSidebar: View {
    let model: LauncherModel
    let appIcon: NSImage
    @Binding var category: SettingsCategory
    @Binding var query: String

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack(alignment: .center, spacing: 9) {
                Image(nsImage: appIcon).resizable().frame(width: 26, height: 26)
                    .accessibilityHidden(true)
                Text("Aplo").font(.system(size: 16, weight: .semibold))
            }.padding(.horizontal, 6).padding(.top, 2)
            HStack(alignment: .center, spacing: 6) {
                Image(systemName: "magnifyingglass").font(.system(size: 12)).foregroundStyle(.secondary)
                TextField(model.text("搜索设置"), text: $query)
                    .textFieldStyle(.plain)
                    .font(.system(size: 12.5))
                if !query.isEmpty {
                    Button { query = "" } label: {
                        Image(systemName: "xmark.circle.fill").font(.system(size: 12)).foregroundStyle(.tertiary)
                    }.buttonStyle(.plain).accessibilityLabel(model.text("清空搜索"))
                }
            }
            .padding(.horizontal, 9).frame(height: 28)
            .background(Color(nsColor: .controlBackgroundColor), in: RoundedRectangle(cornerRadius: 7, style: .continuous))
            .overlay(RoundedRectangle(cornerRadius: 7, style: .continuous).strokeBorder(.primary.opacity(0.12)))
            ScrollView {
                VStack(spacing: 3) {
                    ForEach(SettingsCategory.allCases, id: \.self) { section in
                        Button {
                            if model.recordingShortcut { model.cancelRecording() }
                            category = section
                        } label: {
                            HStack(alignment: .center, spacing: 9) {
                                Image(systemName: section.icon)
                                    .font(.system(size: 13, weight: .medium))
                                    .frame(width: 18, height: 18, alignment: .center)
                                    .foregroundStyle(section == category ? model.accentColor : .secondary)
                                Text(model.text(section.title))
                                    .font(.system(size: 13, weight: section == category ? .semibold : .regular))
                                    .lineLimit(1)
                                Spacer(minLength: 0)
                            }
                            .padding(.horizontal, 9)
                            .frame(minHeight: 31)
                            .background(section == category ? model.accentColor.opacity(0.15) : .clear,
                                        in: RoundedRectangle(cornerRadius: 7, style: .continuous))
                            .contentShape(Rectangle())
                        }.buttonStyle(.plain)
                            .accessibilityLabel(model.text(section.title) + " · " + model.text("设置"))
                            .accessibilityAddTraits(category == section ? .isSelected : [])
                    }
                }
            }.scrollIndicators(.automatic)
            Text(model.text("设置自动保存"))
                .font(.system(size: 11))
                .foregroundStyle(.secondary)
                .padding(.horizontal, 6)
        }
        .padding(12)
        .frame(width: 196)
        .frame(maxHeight: .infinity)
        .background(.primary.opacity(0.025))
    }
}

struct SettingsCardSurface: ViewModifier {
    var highlighted = false
    var accent: Color = .accentColor
    @Environment(\.colorScheme) private var scheme
    @Environment(\.colorSchemeContrast) private var contrast

    func body(content: Content) -> some View {
        let shape = RoundedRectangle(cornerRadius: 12, style: .continuous)
        let borderOpacity = contrast == .increased ? 0.25 : (scheme == .dark ? 0.15 : 0.10)
        content
            .background(.primary.opacity(scheme == .dark ? 0.045 : 0.025), in: shape)
            .overlay {
                shape.strokeBorder(highlighted ? accent : .primary.opacity(borderOpacity),
                                   lineWidth: highlighted ? 2 : 1)
                    .allowsHitTesting(false)
            }
    }
}

struct SettingsGroup<Content: View>: View {
    let title: String
    let icon: String
    let model: LauncherModel
    let highlighted: Bool
    let content: Content

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack(alignment: .center, spacing: 8) {
                Image(systemName: icon)
                    .font(.system(size: 13, weight: .semibold))
                    .foregroundStyle(model.accentColor)
                    .frame(width: 18, height: 18, alignment: .center)
                    .accessibilityHidden(true)
                Text(model.text(title))
                    .font(.system(size: 14, weight: .semibold))
            }
            // Keep standard macOS 13pt metrics inside native AppKit-backed controls so
            // popup and segmented labels remain vertically centered inside their cells.
            content.font(.system(size: 13)).controlSize(.regular)
        }
        .padding(16)
        .frame(maxWidth: .infinity, alignment: .leading)
        .modifier(SettingsCardSurface(highlighted: highlighted, accent: model.accentColor))
        .id(title)
    }
}

struct SettingsDivider: View {
    var body: some View {
        Rectangle().fill(.primary.opacity(0.07)).frame(height: 1)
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
            }.frame(minHeight: 28)
            VStack(alignment: .leading, spacing: 8) {
                Text(title).font(.system(size: 13)).fixedSize(horizontal: false, vertical: true)
                control.frame(maxWidth: .infinity, alignment: .trailing)
            }
        }.frame(maxWidth: .infinity)
    }
}

/// Pure SwiftUI segmented control with guaranteed horizontal & vertical text centering
/// and compact sizing instead of full-width AppKit segmented bars.
struct SettingsSegmentedPicker<Value: Hashable>: View {
    let title: String
    @Binding var selection: Value
    let options: [(Value, String)]
    let accentColor: Color
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    private var segmentWidth: CGFloat {
        let font = NSFont.systemFont(ofSize: 12.5, weight: .semibold)
        let longest = options.map { ($0.1 as NSString).size(withAttributes: [.font: font]).width }.max() ?? 0
        return max(54, ceil(longest) + 20)
    }

    var body: some View {
        ViewThatFits(in: .horizontal) {
            HStack(spacing: 2) {
                segments(width: segmentWidth)
            }.fixedSize(horizontal: true, vertical: false)
            VStack(spacing: 2) {
                segments(width: nil)
            }
        }
        .padding(3)
        .background(.primary.opacity(0.06), in: RoundedRectangle(cornerRadius: 8, style: .continuous))
        .overlay(RoundedRectangle(cornerRadius: 8, style: .continuous)
            .strokeBorder(.primary.opacity(0.09)).allowsHitTesting(false))
        .animation(reduceMotion ? nil : .easeOut(duration: 0.14), value: selection)
        .accessibilityElement(children: .contain)
        .accessibilityLabel(title)
    }

    private func segments(width: CGFloat?) -> some View {
        ForEach(Array(options.enumerated()), id: \.offset) { _, option in
            let selected = selection == option.0
            Button {
                selection = option.0
            } label: {
                Text(option.1)
                    .font(.system(size: 12.5, weight: selected ? .semibold : .regular))
                    .foregroundStyle(selected ? .primary : .secondary)
                    .multilineTextAlignment(.center)
                    .padding(.horizontal, 6)
                    .frame(maxWidth: .infinity, minHeight: 24)
                    .padding(.vertical, 2)
                    .frame(width: width)
                    .background(selected ? accentColor.opacity(0.20) : .clear,
                                in: RoundedRectangle(cornerRadius: 6, style: .continuous))
                    .contentShape(Rectangle())
            }
            .buttonStyle(.plain)
            .accessibilityAddTraits(selected ? .isSelected : [])
        }
    }
}

struct SettingsValueBadge: View {
    let text: String
    var body: some View {
        Text(text).font(.system(size: 12, weight: .medium, design: .monospaced)).monospacedDigit().lineLimit(1)
            .frame(minWidth: 50, minHeight: 24, alignment: .center)
            .padding(.horizontal, 5)
            .background(.primary.opacity(0.065), in: RoundedRectangle(cornerRadius: 6, style: .continuous))
            .overlay(RoundedRectangle(cornerRadius: 6, style: .continuous).strokeBorder(.primary.opacity(0.10)))
    }
}

struct ShortcutKeycaps: View {
    let model: LauncherModel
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
        HStack(alignment: .center, spacing: 5) {
            if model.recordingShortcut {
                Text(model.text("请按下新快捷键…"))
                    .font(.system(size: 13, weight: .medium))
                    .padding(.horizontal, 10)
            } else {
                ForEach(Array(keys.enumerated()), id: \.offset) { _, key in
                    Text(key).font(.system(size: 13.5, weight: .medium))
                        .frame(minWidth: 28, minHeight: 30, alignment: .center)
                        .padding(.horizontal, 6)
                        .background(Color(nsColor: .controlBackgroundColor), in: RoundedRectangle(cornerRadius: 6, style: .continuous))
                        .overlay(RoundedRectangle(cornerRadius: 6, style: .continuous).strokeBorder(.primary.opacity(0.16)))
                        .shadow(color: .black.opacity(0.10), radius: 1, y: 1)
                }
            }
        }
        .frame(minHeight: 34).padding(5)
        .background(.primary.opacity(0.03), in: RoundedRectangle(cornerRadius: 9, style: .continuous))
        .overlay(RoundedRectangle(cornerRadius: 9, style: .continuous)
            .strokeBorder(model.recordingShortcut ? model.accentColor.opacity(glowing ? 1 : 0.4) : .clear, lineWidth: 2))
        .onChange(of: model.recordingShortcut) { recording in
            glowing = false
            if recording && !reduceMotion {
                withAnimation(.easeInOut(duration: 0.8).repeatForever(autoreverses: true)) { glowing = true }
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
