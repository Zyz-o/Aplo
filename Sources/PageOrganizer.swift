import SwiftUI
import UniformTypeIdentifiers

private let pageOrderType = UTType(exportedAs: "local.jianqi.layout-page")
struct PageOrganizer: View {
    @ObservedObject var model: LauncherModel
    @Environment(\.dismiss) private var dismiss
    @State private var targetedPage: Int?
    var body: some View {
        VStack(alignment: .leading, spacing: 16) {
            HStack(alignment: .center) {
                Text(model.text("页面顺序")).font(.system(size: 20, weight: .bold))
                Spacer()
                Button(model.text("完成")) { dismiss() }.keyboardShortcut(.defaultAction).buttonStyle(.borderedProminent)
            }
            Text(model.text("拖动整页调整顺序，也可使用箭头。只修改当前窗口模式的布局，支持撤销。"))
                .font(.system(size: 12.5))
                .foregroundStyle(.secondary)
            ScrollView {
                LazyVGrid(columns: [GridItem(.adaptive(minimum: 186), spacing: 14)], spacing: 14) {
                    ForEach(Array(model.layout.pages.enumerated()), id: \.offset) { index, page in
                        let isCurrent = index == model.pageIndex
                        let isTargeted = targetedPage == index
                        VStack(spacing: 10) {
                            HStack(alignment: .center, spacing: 6) {
                                Text(model.pageTitle(index)).font(.system(size: 13.5, weight: .semibold))
                                if isCurrent {
                                    Text(model.text("当前页"))
                                        .font(.system(size: 10, weight: .semibold))
                                        .foregroundStyle(model.accentColor)
                                        .padding(.horizontal, 6).padding(.vertical, 2)
                                        .background(model.accentColor.opacity(0.16), in: Capsule())
                                }
                                Spacer()
                                Text("\(page.count)")
                                    .font(.system(size: 11.5, design: .monospaced))
                                    .foregroundStyle(.secondary)
                            }
                            LazyVGrid(columns: Array(repeating: GridItem(.flexible(), spacing: 8), count: 3), spacing: 10) {
                                ForEach(page.prefix(6)) { item in
                                    if item.kind == .folder {
                                        ZStack {
                                            RoundedRectangle(cornerRadius: 8, style: .continuous)
                                                .fill(model.accentColor.opacity(0.16))
                                            RoundedRectangle(cornerRadius: 8, style: .continuous)
                                                .strokeBorder(model.accentColor.opacity(0.35))
                                            Image(systemName: "square.grid.2x2")
                                                .font(.system(size: 15, weight: .medium))
                                                .foregroundStyle(model.accentColor)
                                        }.frame(width: 36, height: 36)
                                    } else if let app = item.appID.flatMap({ model.app(for: $0) }) {
                                        PagePreviewIcon(model: model, app: app)
                                    } else {
                                        Image(systemName: "app.dashed").frame(width: 36, height: 36).foregroundStyle(.secondary)
                                    }
                                }
                            }.frame(height: 86)
                            HStack {
                                Button { model.movePage(identifiedBy: page.map(\.id), to: index - 1) } label: {
                                    Image(systemName: "arrow.left").frame(width: 24, height: 22)
                                }
                                .disabled(index == 0).accessibilityLabel(model.text("向前移动页面"))
                                Spacer()
                                Button { model.movePage(identifiedBy: page.map(\.id), to: index + 1) } label: {
                                    Image(systemName: "arrow.right").frame(width: 24, height: 22)
                                }
                                .disabled(index + 1 == model.layout.pages.count).accessibilityLabel(model.text("向后移动页面"))
                            }
                        }
                        .padding(14)
                        .background(Color(nsColor: .controlBackgroundColor), in: RoundedRectangle(cornerRadius: 14, style: .continuous))
                        .overlay(RoundedRectangle(cornerRadius: 14, style: .continuous)
                            .strokeBorder(isTargeted ? model.accentColor : (isCurrent ? model.accentColor.opacity(0.45) : .primary.opacity(0.10)),
                                          lineWidth: isTargeted ? 2 : 1))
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
                            set: { active in if active { targetedPage = index } else if targetedPage == index { targetedPage = nil } }
                        )) { providers in
                            targetedPage = nil
                            guard let provider = providers.first else { return false }
                            provider.loadDataRepresentation(forTypeIdentifier: pageOrderType.identifier) { data, _ in
                                guard let data, data.count < 32768, let ids = try? JSONDecoder().decode([String].self, from: data) else { return }
                                Task { @MainActor in model.movePage(identifiedBy: ids, to: index) }
                            }
                            return true
                        }
                    }
                }.padding(4)
            }
        }.padding(24).frame(minWidth: 620, idealWidth: 720, minHeight: 460, idealHeight: 540)
            .background(Color(nsColor: .windowBackgroundColor))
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
