import AppKit
import SwiftUI

/// A scaled sample of the launcher grid, based on the selected window mode.
struct LayoutLivePreview: View {
    @ObservedObject var model: LauncherModel
    @State private var fullscreen: Bool

    init(model: LauncherModel) {
        self.model = model
        _fullscreen = State(initialValue: model.isFullscreen)
    }

    var body: some View {
        let preferences = model.preferences
        let displayWidth = fullscreen == model.isFullscreen ? model.displayWidth
            : (fullscreen ? NSScreen.main?.frame.width ?? model.displayWidth : LauncherGeometry.compactSize.width)
        let gridWidth = LauncherGeometry.gridWidth(displayWidth: displayWidth, fullscreen: fullscreen)
        let configuredColumns = fullscreen ? preferences.fullscreenGridColumns : preferences.compactGridColumns
        let columns = configuredColumns == 0
            ? LauncherGeometry.columnCount(displayWidth: displayWidth, fullscreen: fullscreen) : configuredColumns
        let configuredRows = !preferences.usesGridRows ? 0
            : (fullscreen ? preferences.fullscreenGridRows : preferences.compactGridRows)
        let previewRows = configuredRows == 0 ? 2 : min(4, configuredRows)
        let spacing = LauncherGeometry.gridSpacing
        let tileWidth = max(1, (gridWidth - CGFloat(columns - 1) * spacing) / CGFloat(columns))
        let iconSize = min(preferences.iconPoints(fullscreen: fullscreen), max(24, tileWidth - 18))
        let samples = Array(model.previewApplications.prefix(columns * previewRows))
        let sampleRows = max(1, (samples.count + columns - 1) / columns)
        let labelHeight = preferences.showNames ? preferences.labelHeight : 0
        let rowHeight = iconSize + labelHeight + (preferences.showNames ? 18 : 8)
        let gridHeight = CGFloat(sampleRows) * (rowHeight + spacing) - spacing
        let rowsLabel = configuredRows == 0 ? model.text("自动") : String(configuredRows)

        VStack(alignment: .leading, spacing: 10) {
            HStack(alignment: .center, spacing: 8) {
                SettingsStatusPill(
                    text: model.text("列数") + " \(columns)" + (preferences.usesGridRows ? " · " + model.text("行数") + " \(rowsLabel)" : ""),
                    icon: "square.grid.3x3",
                    tint: model.accentColor
                )
                Spacer()
                SettingsSegmentedPicker(
                    title: model.text("布局预览"),
                    selection: $fullscreen,
                    options: [(false, model.text("小窗口")), (true, model.text("全屏"))],
                    accentColor: model.accentColor
                )
            }
            if samples.isEmpty {
                Text(model.text("没有找到已安装的应用"))
                    .font(.caption)
                    .foregroundStyle(.secondary)
                    .frame(maxWidth: .infinity, minHeight: 54)
                    .background(.primary.opacity(0.03), in: RoundedRectangle(cornerRadius: 10, style: .continuous))
            } else {
                GeometryReader { geometry in
                    let scale = min(0.72, max(0, geometry.size.width - 20) / gridWidth,
                                    max(0, geometry.size.height - 16) / max(1, gridHeight))
                    LazyVGrid(columns: Array(repeating: GridItem(.fixed(tileWidth), spacing: spacing), count: columns),
                              alignment: .leading, spacing: spacing) {
                        ForEach(samples) { app in
                            VStack(spacing: 4) {
                                PreviewAppIcon(model: model, app: app)
                                    .frame(width: iconSize, height: iconSize)
                                if preferences.showNames {
                                    Text(app.name)
                                        .font(model.applicationLabelFont)
                                        .foregroundStyle(model.applicationLabelColor)
                                        .lineLimit(2)
                                        .multilineTextAlignment(.center)
                                        .frame(height: labelHeight, alignment: .top)
                                }
                            }
                            .frame(width: tileWidth, height: rowHeight, alignment: .top)
                        }
                    }
                    .frame(width: gridWidth)
                    .scaleEffect(scale, anchor: .topLeading)
                    .offset(x: (geometry.size.width - gridWidth * scale) / 2, y: 8)
                }
                .frame(height: min(176, max(78, gridHeight * 0.72)) + 16)
                .background(.primary.opacity(0.035), in: RoundedRectangle(cornerRadius: 10, style: .continuous))
                .overlay(RoundedRectangle(cornerRadius: 10, style: .continuous).strokeBorder(.primary.opacity(0.09)))
                .clipShape(RoundedRectangle(cornerRadius: 10, style: .continuous))
                .accessibilityHidden(true)
            }
        }
    }
}
