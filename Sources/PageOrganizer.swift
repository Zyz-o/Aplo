import SwiftUI
import UniformTypeIdentifiers

private let pageOrderType = UTType(exportedAs: "local.jianqi.layout-page")

struct PageOrganizer: View {
    @ObservedObject var model: LauncherModel
    @Environment(\.dismiss) private var dismiss
    @Environment(\.colorScheme) private var scheme
    @State private var targetedPage: Int?

    var body: some View {
        VStack(alignment: .leading, spacing: 16) {
            HStack(alignment: .center, spacing: 11) {
                ZStack {
                    RoundedRectangle(cornerRadius: 8, style: .continuous)
                        .fill(model.accentColor.opacity(scheme == .dark ? 0.20 : 0.13))
                    RoundedRectangle(cornerRadius: 8, style: .continuous)
                        .strokeBorder(model.accentColor.opacity(0.28), lineWidth: 1)
                    Image(systemName: "rectangle.grid.2x2")
                        .font(.system(size: 14, weight: .semibold))
                        .foregroundStyle(model.accentColor)
                }
                .frame(width: 32, height: 32)

                VStack(alignment: .leading, spacing: 2) {
                    Text(model.text("页面顺序")).font(.system(size: 19, weight: .bold))
                    Text(model.text("拖动整页调整顺序，也可使用箭头。只修改当前窗口模式的布局，支持撤销。"))
                        .font(.system(size: 12))
                        .foregroundStyle(.secondary)
                }
                Spacer()
                Button(model.text("完成")) { dismiss() }
                    .settingsButton(.accent(model.accentColor))
                    .keyboardShortcut(.defaultAction)
            }

            ScrollView {
                LazyVGrid(columns: [GridItem(.adaptive(minimum: 188), spacing: 14)], spacing: 14) {
                    ForEach(Array(model.layout.pages.enumerated()), id: \.offset) { index, page in
                        let isCurrent = index == model.pageIndex
                        let isTargeted = targetedPage == index
                        VStack(spacing: 11) {
                            HStack(alignment: .center, spacing: 6) {
                                Text(model.pageTitle(index)).font(.system(size: 13.5, weight: .semibold))
                                if isCurrent {
                                    SettingsStatusPill(text: model.text("当前页"), tint: model.accentColor)
                                }
                                Spacer()
                                SettingsValueBadge(text: "\(page.count)", accentColor: model.accentColor)
                            }
                            LazyVGrid(columns: Array(repeating: GridItem(.flexible(), spacing: 8), count: 3), spacing: 10) {
                                ForEach(page.prefix(6)) { item in
                                    if item.kind == .folder {
                                        let folderShape = RoundedRectangle(cornerRadius: AploVisual.folderRadius(for: 36), style: .continuous)
                                        ZStack {
                                            folderShape.fill(model.accentColor.opacity(0.18))
                                            folderShape.strokeBorder(model.accentColor.opacity(0.38))
                                            Image(systemName: "square.grid.2x2")
                                                .font(.system(size: 15, weight: .medium))
                                                .foregroundStyle(model.accentColor)
                                        }
                                        .frame(width: 36, height: 36)
                                    } else if let app = item.appID.flatMap({ model.app(for: $0) }) {
                                        PagePreviewIcon(model: model, app: app)
                                    } else {
                                        Image(systemName: "app.dashed").frame(width: 36, height: 36).foregroundStyle(.secondary)
                                    }
                                }
                            }
                            .frame(height: 86)

                            HStack {
                                Button {
                                    LauncherHaptics.tap(.alignment, enabled: model.preferences.hapticFeedbackEnabled)
                                    model.movePage(identifiedBy: page.map(\.id), to: index - 1)
                                } label: {
                                    Image(systemName: "arrow.left").font(.system(size: 11, weight: .semibold)).frame(width: 18, height: 18)
                                }
                                .settingsButton(.secondary, compact: true)
                                .disabled(index == 0)
                                .accessibilityLabel(model.text("向前移动页面"))

                                Spacer()

                                Button {
                                    LauncherHaptics.tap(.alignment, enabled: model.preferences.hapticFeedbackEnabled)
                                    model.movePage(identifiedBy: page.map(\.id), to: index + 1)
                                } label: {
                                    Image(systemName: "arrow.right").font(.system(size: 11, weight: .semibold)).frame(width: 18, height: 18)
                                }
                                .settingsButton(.secondary, compact: true)
                                .disabled(index + 1 == model.layout.pages.count)
                                .accessibilityLabel(model.text("向后移动页面"))
                            }
                        }
                        .padding(14)
                        .modifier(SettingsCardSurface(highlighted: isTargeted || isCurrent, accent: model.accentColor))
                        .scaleEffect(isTargeted ? 1.02 : 1)
                        .animation(.easeOut(duration: 0.14), value: isTargeted)
                        .onDrag {
                            let provider = NSItemProvider()
                            let data = (try? JSONEncoder().encode(page.map(\.id))) ?? Data()
                            provider.registerDataRepresentation(forTypeIdentifier: pageOrderType.identifier, visibility: .ownProcess) { completion in
                                completion(data, nil); return nil
                            }
                            return provider
                        }
                        .onDrop(of: [pageOrderType], isTargeted: Binding(
                            get: { targetedPage == index },
                            set: { active in
                                if active {
                                    if targetedPage != index {
                                        LauncherHaptics.tap(.alignment, enabled: model.preferences.hapticFeedbackEnabled)
                                    }
                                    targetedPage = index
                                } else if targetedPage == index {
                                    targetedPage = nil
                                }
                            }
                        )) { providers in
                            targetedPage = nil
                            guard let provider = providers.first else { return false }
                            provider.loadDataRepresentation(forTypeIdentifier: pageOrderType.identifier) { data, _ in
                                guard let data, data.count < 32768, let ids = try? JSONDecoder().decode([String].self, from: data) else { return }
                                Task { @MainActor in
                                    LauncherHaptics.tap(.generic, enabled: model.preferences.hapticFeedbackEnabled)
                                    model.movePage(identifiedBy: ids, to: index)
                                }
                            }
                            return true
                        }
                    }
                }
                .padding(4)
            }
        }
        .padding(24)
        .frame(minWidth: 620, idealWidth: 720, minHeight: 460, idealHeight: 540)
        .background { SettingsBackdropView(accentColor: model.accentColor) }
        .tint(model.accentColor)
    }
}

private struct PagePreviewIcon: View {
    let model: LauncherModel
    let app: InstalledApp
    @ObservedObject private var feedback: TileDragFeedback
    init(model: LauncherModel, app: InstalledApp) {
        self.model = model; self.app = app; feedback = model.dragFeedback(for: "app:" + app.id)
    }
    var body: some View {
        Image(nsImage: model.icon(for: app, notifying: feedback)).resizable().interpolation(.high).frame(width: 36, height: 36)
    }
}
