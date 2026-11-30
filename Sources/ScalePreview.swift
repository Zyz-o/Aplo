import AppKit
import SwiftUI

struct ScalePreview: View {
    @ObservedObject var model: LauncherModel
    @Environment(\.dismiss) private var dismiss
    @State private var iconPercent: Double
    @State private var textPercent: Double
    private let original: LauncherPreferences

    init(model: LauncherModel) {
        self.model = model
        original = model.preferences
        _iconPercent = State(initialValue: model.preferences.iconScalePercent)
        _textPercent = State(initialValue: model.preferences.textScalePercent)
    }

    private var proposed: LauncherPreferences {
        var value = original; value.iconScalePercent = iconPercent; value.textScalePercent = textPercent
        return value
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 20) {
            HStack(alignment: .center) {
                VStack(alignment: .leading, spacing: 4) {
                    Text(model.text("大小对比")).font(.system(size: 21, weight: .bold))
                    Text(model.text("图标 50–150% · 文字 80–140%")).font(.system(size: 12)).foregroundStyle(.secondary)
                }
                Spacer()
                Button {
                    iconPercent = 100; textPercent = 100
                } label: {
                    HStack(spacing: 5) {
                        Image(systemName: "arrow.counterclockwise").font(.system(size: 11, weight: .semibold))
                        Text(model.text("恢复 100%"))
                    }
                }
                .settingsButton(.secondary)
                .disabled(iconPercent == 100 && textPercent == 100)
            }

            HStack(spacing: 16) {
                sample(title: "当前", preferences: original, highlighted: false)
                sample(title: "调整后", preferences: proposed, highlighted: true)
            }

            VStack(spacing: 12) {
                SettingsFormRow(model.text("图标大小"), controlWidth: 236) {
                    HStack(spacing: 10) {
                        Slider(value: $iconPercent, in: 50...150, step: 5)
                            .accessibilityLabel(model.text("图标大小"))
                        SettingsValueBadge(text: "\(Int(iconPercent.rounded()))%", accentColor: model.accentColor)
                    }
                }
                SettingsDivider()
                SettingsFormRow(model.text("文字大小"), controlWidth: 236) {
                    HStack(spacing: 10) {
                        Slider(value: $textPercent, in: 80...140, step: 5)
                            .accessibilityLabel(model.text("文字大小"))
                        SettingsValueBadge(text: "\(Int(textPercent.rounded()))%", accentColor: model.accentColor)
                    }
                }
            }
            .padding(14)
            .modifier(SettingsCardSurface())

            HStack(spacing: 10) {
                Spacer()
                Button(model.text("取消")) { dismiss() }
                    .settingsButton(.secondary)
                    .keyboardShortcut(.cancelAction)
                Button(model.text("应用更改")) {
                    model.updatePreferences { $0.iconScalePercent = iconPercent; $0.textScalePercent = textPercent }
                    dismiss()
                }
                .settingsButton(.accent(model.accentColor))
                .keyboardShortcut(.defaultAction)
            }
        }
        .font(.system(size: 13))
        .padding(26)
        .frame(width: 740)
        .background { SettingsBackdropView(accentColor: model.accentColor) }
        .tint(model.accentColor)
    }

    private func sample(title: String, preferences: LauncherPreferences, highlighted: Bool) -> some View {
        VStack(alignment: .leading, spacing: 14) {
            HStack(alignment: .center) {
                Text(model.text(title)).font(.system(size: 14, weight: .semibold))
                Spacer()
                SettingsStatusPill(
                    text: "\(Int(preferences.iconScalePercent.rounded()))% / \(Int(preferences.textScalePercent.rounded()))%",
                    tint: highlighted ? model.accentColor : nil
                )
            }
            HStack(alignment: .top, spacing: 16) {
                ForEach(Array(model.apps.prefix(2))) { app in
                    VStack(spacing: 6) {
                        PreviewAppIcon(model: model, app: app)
                            .frame(width: preferences.iconPoints(fullscreen: model.isFullscreen),
                                   height: preferences.iconPoints(fullscreen: model.isFullscreen))
                        Text(app.name)
                            .font(LauncherModel.applicationLabelFont(preferences))
                            .foregroundStyle(LauncherModel.applicationLabelColor(preferences))
                            .lineLimit(2)
                            .multilineTextAlignment(.center)
                    }
                    .frame(maxWidth: .infinity)
                }
            }
            .frame(maxWidth: .infinity, minHeight: 190, alignment: .top)
        }
        .padding(16)
        .frame(maxWidth: .infinity, alignment: .topLeading)
        .modifier(SettingsCardSurface(highlighted: highlighted, accent: model.accentColor))
    }
}

struct PreviewAppIcon: View {
    let model: LauncherModel
    let app: InstalledApp
    @StateObject private var delivery = TileDragFeedback()
    var body: some View {
        Image(nsImage: model.icon(for: app, notifying: delivery)).resizable().interpolation(.high)
    }
}

struct AppearanceLivePreview: View {
    @ObservedObject var model: LauncherModel
    @Environment(\.colorScheme) private var scheme
    @Environment(\.accessibilityReduceTransparency) private var reduceTransparency

    var body: some View {
        let preferences = model.preferences
        let iconSize = min(54, preferences.iconPoints(fullscreen: model.isFullscreen) * 0.66)
        let clearBackdrop = preferences.backgroundTransparency > 0.7 && !reduceTransparency

        ZStack {
            LinearGradient(
                colors: scheme == .dark
                    ? [Color(red: 0.10, green: 0.19, blue: 0.33), Color(red: 0.21, green: 0.13, blue: 0.30), Color(red: 0.08, green: 0.23, blue: 0.24)]
                    : [Color(red: 0.72, green: 0.85, blue: 0.98), Color(red: 0.86, green: 0.80, blue: 0.96), Color(red: 0.75, green: 0.92, blue: 0.88)],
                startPoint: .topLeading,
                endPoint: .bottomTrailing
            )
            Circle()
                .fill(model.accentColor.opacity(scheme == .dark ? 0.32 : 0.26))
                .frame(width: 96, height: 96)
                .blur(radius: 18)
                .offset(x: -48, y: -24)
            Circle()
                .fill(Color.white.opacity(scheme == .dark ? 0.10 : 0.38))
                .frame(width: 72, height: 72)
                .blur(radius: 16)
                .offset(x: 56, y: 30)

            VStack(spacing: 8) {
                Text("Aplo")
                    .font(.system(size: min(17, preferences.brandNamePoints * 0.68), weight: .semibold))
                    .foregroundStyle(model.applicationLabelColor)
                    .shadow(color: clearBackdrop
                            ? LauncherModel.applicationLabelShadow(color: preferences.labelColor, hex: preferences.labelColorHex) : .clear,
                            radius: 1, y: 1)

                HStack(spacing: 10) {
                    ForEach(Array(model.apps.prefix(3))) { app in
                        VStack(spacing: 5) {
                            PreviewAppIcon(model: model, app: app)
                                .frame(width: iconSize, height: iconSize)
                            if preferences.showNames {
                                Text(app.name)
                                    .font(model.applicationLabelFont)
                                    .foregroundStyle(model.applicationLabelColor)
                                    .lineLimit(1)
                                    .shadow(color: clearBackdrop
                                            ? LauncherModel.applicationLabelShadow(color: preferences.labelColor, hex: preferences.labelColorHex) : .clear,
                                            radius: 1, y: 1)
                            }
                        }
                        .frame(maxWidth: .infinity)
                    }
                }
            }
            .padding(.horizontal, 12)
            .padding(.vertical, 12)
            .frame(maxWidth: .infinity, minHeight: 118)
            .background {
                ZStack {
                    if preferences.backgroundStyle == .glass && !reduceTransparency { VisualEffectBackground() }
                    Color(nsColor: .windowBackgroundColor)
                        .opacity(preferences.backgroundStyle == .glass && !reduceTransparency ? 1 - preferences.backgroundTransparency : 1)
                }
                .opacity(reduceTransparency ? 1 : 1 - preferences.backgroundTransparency)
            }
            .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
            .overlay(RoundedRectangle(cornerRadius: 12, style: .continuous).strokeBorder(.white.opacity(scheme == .dark ? 0.16 : 0.40)))
            .shadow(color: preferences.windowShadowEnabled ? .black.opacity(0.24) : .clear, radius: 9, y: 4)
            .padding(12)
        }
        .frame(height: 176)
        .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
        .overlay(RoundedRectangle(cornerRadius: 12, style: .continuous).strokeBorder(.primary.opacity(0.10)))
    }
}
