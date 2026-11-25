import AppKit
import SwiftUI

struct SettingsSidebar: View {
    let model: LauncherModel
    let appIcon: NSImage
    @Binding var category: SettingsCategory
    @Binding var query: String

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            HStack(spacing: 8) {
                Image(nsImage: appIcon).resizable().frame(width: 24, height: 24)
                    .accessibilityHidden(true)
                Text("Aplo").font(.system(size: model.preferences.textPoints(15), weight: .semibold))
            }.padding(.horizontal, 6)
            HStack(spacing: 6) {
                Image(systemName: "magnifyingglass").font(.caption).foregroundStyle(.secondary)
                TextField(model.text("搜索设置"), text: $query).textFieldStyle(.plain)
                if !query.isEmpty {
                    Button { query = "" } label: {
                        Image(systemName: "xmark.circle.fill").font(.caption).foregroundStyle(.tertiary)
                    }.buttonStyle(.plain).accessibilityLabel(model.text("清空搜索"))
                }
            }
            .padding(.horizontal, 8).padding(.vertical, 5)
            .background(Color(nsColor: .controlBackgroundColor), in: RoundedRectangle(cornerRadius: 7))
            .overlay(RoundedRectangle(cornerRadius: 7).strokeBorder(.primary.opacity(0.12)))
            ScrollView {
                VStack(spacing: 2) {
                    ForEach(SettingsCategory.allCases, id: \.self) { section in
                        Button {
                            if model.recordingShortcut { model.cancelRecording() }
                            category = section
                        } label: {
                            HStack(spacing: 8) {
                                Image(systemName: section.icon)
                                    .frame(width: 18)
                                    .foregroundStyle(section == category ? model.accentColor : .secondary)
                                Text(model.text(section.title))
                                    .fontWeight(section == category ? .semibold : .regular)
                                    .lineLimit(2)
                                    .fixedSize(horizontal: false, vertical: true)
                                Spacer(minLength: 0)
                            }
                            .font(.system(size: model.preferences.textPoints(13)))
                            .padding(.horizontal, 8)
                            .padding(.vertical, 6)
                            .background(section == category ? model.accentColor.opacity(0.14) : .clear,
                                        in: RoundedRectangle(cornerRadius: 7))
                            .contentShape(Rectangle())
                        }.buttonStyle(.plain)
                            .accessibilityLabel(model.text(section.title) + " · " + model.text("设置"))
                            .accessibilityAddTraits(category == section ? .isSelected : [])
                    }
                }
            }.scrollIndicators(.automatic)
            Text(model.text("设置自动保存"))
                .font(.system(size: model.preferences.textPoints(10)))
                .foregroundStyle(.secondary)
                .padding(.horizontal, 6)
        }
        .padding(12)
        .frame(width: 196)
        .frame(maxHeight: .infinity)
        .background(.primary.opacity(0.025))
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
            HStack(spacing: 8) {
                Image(systemName: icon).frame(width: 18, height: 18).accessibilityHidden(true)
                Text(model.text(title))
            }
                .font(.system(size: model.preferences.textPoints(14), weight: .semibold))
            content.font(.system(size: model.preferences.textPoints(12)))
        }
        .padding(14)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(Color(nsColor: .controlBackgroundColor),
                    in: RoundedRectangle(cornerRadius: 10))
        .overlay(RoundedRectangle(cornerRadius: 10)
            .strokeBorder(highlighted ? model.accentColor : .primary.opacity(0.08), lineWidth: highlighted ? 2 : 1))
        .id(title)
    }
}

struct SettingsFormRow<Control: View>: View {
    let title: String
    let control: Control
    init(_ title: String, @ViewBuilder control: () -> Control) {
        self.title = title
        self.control = control()
    }
    var body: some View {
        ViewThatFits(in: .horizontal) {
            HStack(spacing: 16) {
                Text(title).fixedSize()
                Spacer(minLength: 12)
                control.frame(width: 240)
            }
            VStack(alignment: .leading, spacing: 8) {
                Text(title).fixedSize(horizontal: false, vertical: true)
                control.frame(maxWidth: .infinity)
            }
        }.frame(maxWidth: .infinity)
    }
}

struct SettingsValueBadge: View {
    let text: String
    var body: some View {
        Text(text).font(.system(size: 12, weight: .medium, design: .monospaced)).monospacedDigit().lineLimit(1)
            .frame(minWidth: 48, minHeight: 24)
            .padding(.horizontal, 4)
            .background(.primary.opacity(0.065), in: RoundedRectangle(cornerRadius: 6))
            .overlay(RoundedRectangle(cornerRadius: 6).strokeBorder(.primary.opacity(0.10)))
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
        HStack(spacing: 5) {
            if model.recordingShortcut {
                Text(model.text("请按下新快捷键…")).padding(.horizontal, 10)
            } else {
                ForEach(Array(keys.enumerated()), id: \.offset) { _, key in
                    Text(key).font(.system(size: model.preferences.textPoints(14), weight: .medium))
                        .frame(minWidth: 28, minHeight: 32)
                        .padding(.horizontal, 5)
                        .background(Color(nsColor: .controlBackgroundColor), in: RoundedRectangle(cornerRadius: 6))
                        .overlay(RoundedRectangle(cornerRadius: 6).strokeBorder(.primary.opacity(0.16)))
                        .shadow(color: .black.opacity(0.10), radius: 1, y: 1)
                }
            }
        }
        .frame(minHeight: 36).padding(6)
        .background(.primary.opacity(0.03), in: RoundedRectangle(cornerRadius: 9))
        .overlay(RoundedRectangle(cornerRadius: 9)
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
