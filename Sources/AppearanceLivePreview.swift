import AppKit
import SwiftUI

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
                    ForEach(Array(model.previewApplications.prefix(3))) { app in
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
                LauncherBackdrop(style: preferences.backgroundStyle, transparency: preferences.backgroundTransparency)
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
