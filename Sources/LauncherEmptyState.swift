import SwiftUI

struct LauncherEmptyState: View {
    @ObservedObject var model: LauncherModel
    @Environment(\.colorScheme) private var scheme
    @Environment(\.accessibilityReduceTransparency) private var reduceTransparency
    private var clearBackdrop: Bool { model.preferences.backgroundTransparency > 0.7 && !reduceTransparency }

    var body: some View {
        VStack(spacing: 16) {
            if model.initialDiscoveryPending {
                LoadingAppSkeleton(accent: model.accentColor)
            } else {
                ZStack {
                    Circle()
                        .fill(model.accentColor.opacity(scheme == .dark ? 0.16 : 0.12))
                        .frame(width: 78, height: 78)
                        .overlay(Circle().strokeBorder(model.accentColor.opacity(0.28), lineWidth: 1))
                    Image(systemName: model.isSearching ? "magnifyingglass" : "square.grid.2x2")
                        .font(.system(size: 28, weight: .medium))
                        .foregroundStyle(model.accentColor)
                }
            }

            Text(model.text(model.initialDiscoveryPending ? "正在查找应用…" : model.isSearching ? "没有匹配的应用" : "没有找到已安装的应用"))
                .font(.system(size: model.preferences.textPoints(17), weight: .semibold))
                .foregroundStyle(clearBackdrop ? Color.white : Color.primary)
                .shadow(color: clearBackdrop ? .black.opacity(0.65) : .clear, radius: 2, y: 1)

            if !model.initialDiscoveryPending {
                Text(model.text(model.isSearching ? "换个名称、拼音或首字母试试。" : "安装应用后会自动出现，也可以手动刷新。"))
                    .font(.system(size: model.preferences.textPoints(12.5)))
                    .foregroundStyle(clearBackdrop ? Color.white.opacity(0.82) : Color.secondary)
                    .multilineTextAlignment(.center)

                if model.searchCategory != nil {
                    Button(model.text("清除分类筛选")) { model.selectSearchCategory(nil) }
                        .settingsButton(.accent(model.accentColor))
                } else if model.isSearching {
                    Button(model.text("清空搜索")) {
                        model.query = ""
                        model.focusGeneration += 1
                    }
                    .settingsButton(.accent(model.accentColor))
                } else {
                    Button {
                        model.requestRefresh(resetSearch: false)
                    } label: {
                        HStack(spacing: 5) {
                            Image(systemName: "arrow.clockwise").font(.system(size: 11, weight: .semibold))
                            Text(model.text("刷新列表"))
                        }
                    }
                    .settingsButton(.secondary)
                }
            }
        }
        .padding(24)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
    }
}

private struct LoadingAppSkeleton: View {
    let accent: Color
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var illuminated = false

    var body: some View {
        HStack(spacing: 16) {
            ForEach(0..<4) { _ in
                VStack(spacing: 10) {
                    RoundedRectangle(cornerRadius: 14).frame(width: 52, height: 52)
                    Capsule().frame(width: 58, height: 7)
                }
            }
        }
        .foregroundStyle(accent.opacity(0.12))
        .padding(20)
        .background(.regularMaterial, in: RoundedRectangle(cornerRadius: 18))
        .overlay {
            if !reduceMotion {
                LinearGradient(colors: [.clear, .white.opacity(0.10), .clear], startPoint: .leading, endPoint: .trailing)
                    .offset(x: illuminated ? 280 : -280)
                    .allowsHitTesting(false)
            }
        }
        .clipShape(RoundedRectangle(cornerRadius: 18))
        .onAppear { illuminated = !reduceMotion }
        .animation(reduceMotion ? nil : .linear(duration: 1.4).repeatForever(autoreverses: false), value: illuminated)
        .accessibilityHidden(true)
    }
}
