import AppKit
import SwiftUI

struct HiddenApplicationsView: View {
    @ObservedObject var model: LauncherModel
    @Environment(\.colorScheme) private var scheme
    @FocusState private var searchFocused: Bool
    @State private var query = ""
    @State private var onlyHidden = false

    private var applications: [(String, String)] {
        let missing = model.preferences.hiddenAppIDs.subtracting(model.apps.map(\.id)).sorted().map { ($0, $0) }
        return (model.apps.map { ($0.id, $0.name) } + missing).filter {
            (!onlyHidden || model.preferences.hiddenAppIDs.contains($0.0))
                && (query.isEmpty || $0.1.localizedCaseInsensitiveContains(query))
        }
    }

    var body: some View {
        let hiddenCount = model.preferences.hiddenAppIDs.count
        let totalCount = model.apps.count + model.preferences.hiddenAppIDs.subtracting(model.apps.map(\.id)).count
        let filteredCount = applications.count
        let isFiltered = onlyHidden || !query.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
        VStack(alignment: .leading, spacing: 12) {
            HStack(alignment: .center, spacing: 8) {
                Text(model.text("隐藏仅影响显示和搜索，原分组及位置会保留。"))
                    .font(.system(size: 12))
                    .foregroundStyle(.secondary)
                Spacer(minLength: 8)
                if isFiltered {
                    Text(model.text("显示 \(filteredCount) / 共 \(totalCount)"))
                        .font(.system(size: 11.5, weight: .medium, design: .monospaced))
                        .monospacedDigit()
                        .foregroundStyle(.secondary)
                }
            }

            HStack(alignment: .center, spacing: 8) {
                HStack(alignment: .center, spacing: 6) {
                    Image(systemName: "magnifyingglass")
                        .font(.system(size: 12, weight: .medium))
                        .foregroundStyle(searchFocused ? model.accentColor : .secondary)
                    TextField(model.text("搜索应用"), text: $query)
                        .textFieldStyle(.plain)
                        .font(.system(size: 12.5))
                        .focused($searchFocused)
                    if !query.isEmpty {
                        Button { query = "" } label: {
                            Image(systemName: "xmark.circle.fill")
                                .font(.system(size: 12))
                                .foregroundStyle(.secondary)
                        }
                        .buttonStyle(.plain)
                        .accessibilityLabel(model.text("清空搜索"))
                    }
                }
                .padding(.horizontal, 10)
                .frame(height: 29)
                .background(
                    scheme == .dark ? Color.white.opacity(0.055) : Color.black.opacity(0.04),
                    in: RoundedRectangle(cornerRadius: 8, style: .continuous)
                )
                .overlay(
                    RoundedRectangle(cornerRadius: 8, style: .continuous)
                        .strokeBorder(
                            searchFocused ? model.accentColor.opacity(0.65) : .primary.opacity(0.11),
                            lineWidth: searchFocused ? 1.5 : 1
                        )
                )

                Button {
                    onlyHidden.toggle()
                } label: {
                    HStack(spacing: 5) {
                        Text(model.text("仅看已隐藏"))
                        if hiddenCount > 0 {
                            Text("\(hiddenCount)")
                                .font(.system(size: 11, weight: .semibold, design: .monospaced))
                                .monospacedDigit()
                                .foregroundStyle(onlyHidden ? model.accentColor : .secondary)
                        }
                    }
                }
                .settingsButton(onlyHidden ? .accent(model.accentColor) : .secondary)
                .fixedSize()

                Button(model.text("显示全部应用")) {
                    model.showAllApplications()
                }
                .settingsButton(.secondary)
                .disabled(hiddenCount == 0 || model.importInProgress)
                .fixedSize()
            }

            if applications.isEmpty {
                VStack(spacing: 6) {
                    Image(systemName: onlyHidden ? "eye" : "magnifyingglass")
                        .font(.system(size: 18, weight: .medium))
                        .foregroundStyle(.tertiary)
                    Text(model.text("没有匹配的应用"))
                        .font(.system(size: 12.5, weight: .medium))
                        .foregroundStyle(.secondary)
                }
                .frame(maxWidth: .infinity, alignment: .center)
                .padding(.vertical, 22)
                .overlay(alignment: .top) { SettingsDivider() }
            } else {
                VStack(spacing: 0) {
                    SettingsDivider()
                    ScrollView {
                        LazyVStack(spacing: 0) {
                            ForEach(Array(applications.enumerated()), id: \.element.0) { index, entry in
                                let id = entry.0, name = entry.1
                                let isHidden = model.preferences.hiddenAppIDs.contains(id)
                                if index > 0 { SettingsDivider() }
                                HiddenApplicationRow(
                                    model: model,
                                    id: id,
                                    name: name,
                                    isHidden: isHidden
                                )
                            }
                        }
                    }
                    .frame(maxHeight: 300)
                }
            }
        }
    }
}

private struct HiddenApplicationRow: View {
    @ObservedObject var model: LauncherModel
    let id: String
    let name: String
    let isHidden: Bool
    @State private var hovered = false

    var body: some View {
        HStack(alignment: .center, spacing: 10) {
            if let app = model.app(for: id) {
                PreviewAppIcon(model: model, app: app)
                    .frame(width: 24, height: 24)
                    .opacity(isHidden ? 0.42 : 1)
            } else {
                Image(systemName: "app.dashed")
                    .frame(width: 24, height: 24)
                    .foregroundStyle(.secondary)
            }
            Text(name)
                .font(.system(size: 13, weight: isHidden ? .regular : .medium))
                .foregroundStyle(isHidden ? .secondary : .primary)
                .lineLimit(1)
            Spacer()
            Button(model.text(isHidden ? "显示应用" : "隐藏应用")) {
                model.setAppHidden(id, hidden: !isHidden)
            }
            .settingsButton(isHidden ? .accent(model.accentColor) : .secondary, compact: true)
            .disabled(model.importInProgress)
        }
        .padding(.horizontal, 6)
        .padding(.vertical, 7)
        .background(
            RoundedRectangle(cornerRadius: 7, style: .continuous)
                .fill(hovered ? Color.primary.opacity(0.045) : .clear)
        )
        .onHover { hovered = $0 }
    }
}

struct BackupHistoryView: View {
    @ObservedObject var model: LauncherModel
    @State private var records: [LayoutBackupRecord] = []
    @State private var preview: LayoutBackupRecord?
    @State private var cleaning = false
    @State private var busy = false
    @State private var status = ""

    var body: some View {
        VStack(alignment: .leading, spacing: 11) {
            HStack(alignment: .center, spacing: 8) {
                Button {
                    saveSnapshot()
                } label: {
                    HStack(spacing: 5) {
                        Image(systemName: "plus.circle.fill").font(.system(size: 11.5, weight: .semibold))
                        Text(model.text("保存快照"))
                    }
                }
                .settingsButton(.accent(model.accentColor))

                Button {
                    Task {
                        busy = true
                        await reload()
                        busy = false
                        status = model.text("备份列表已刷新。")
                    }
                } label: {
                    HStack(spacing: 5) {
                        Image(systemName: "arrow.clockwise").font(.system(size: 11, weight: .semibold))
                        Text(model.text("刷新列表"))
                    }
                }
                .settingsButton(.secondary)

                Spacer()

                Button {
                    cleaning = true
                } label: {
                    HStack(spacing: 5) {
                        Image(systemName: "trash").font(.system(size: 11, weight: .semibold))
                        Text(model.text("清理旧自动备份"))
                    }
                }
                .settingsButton(.destructive, compact: true)
                .disabled(records.filter(\.automatic).count <= 20)
            }
            .disabled(busy || model.importInProgress)

            let autoCount = records.filter(\.automatic).count
            HStack(alignment: .center, spacing: 8) {
                Text(model.text("保留最近 20 份自动备份；手动快照不参与清理。旧备份移至废纸篓。"))
                    .font(.system(size: 12))
                    .foregroundStyle(.secondary)
                Spacer(minLength: 8)
                Text(model.text("自动备份 \(autoCount) / 20"))
                    .font(.system(size: 11.5, weight: .medium, design: .monospaced))
                    .monospacedDigit()
                    .foregroundStyle(.secondary)
            }

            if !status.isEmpty {
                SettingsStatusPill(text: status, icon: "checkmark.circle.fill", tint: model.accentColor)
            }

            if records.isEmpty {
                VStack(spacing: 6) {
                    Image(systemName: "clock.arrow.circlepath")
                        .font(.system(size: 18, weight: .medium))
                        .foregroundStyle(.tertiary)
                    Text(model.text("暂无备份历史"))
                        .font(.system(size: 12.5, weight: .medium))
                        .foregroundStyle(.secondary)
                }
                .frame(maxWidth: .infinity, alignment: .center)
                .padding(.vertical, 20)
                .overlay(alignment: .top) { SettingsDivider() }
            } else {
                VStack(spacing: 0) {
                    SettingsDivider()
                    HStack(alignment: .center, spacing: 12) {
                        Spacer().frame(width: 16)
                        Text(model.text("日期与时间"))
                        Spacer(minLength: 8)
                        Text(model.text("类型"))
                            .frame(minWidth: 64, alignment: .leading)
                        Text(model.text("大小"))
                            .frame(width: 58, alignment: .trailing)
                        Text(model.text("操作项"))
                            .frame(minWidth: 74, alignment: .trailing)
                    }
                    .font(.system(size: 11, weight: .semibold))
                    .foregroundStyle(.tertiary)
                    .padding(.horizontal, 6)
                    .padding(.vertical, 6)
                    SettingsDivider()
                    ScrollView {
                        LazyVStack(spacing: 0) {
                            ForEach(Array(records.enumerated()), id: \.element.id) { index, record in
                                if index > 0 { SettingsDivider() }
                                BackupRecordRow(model: model, record: record) {
                                    preview = record
                                }
                            }
                        }
                    }
                    .frame(maxHeight: 280)
                }
            }
        }
        .task { await reload() }
        .onChange(of: model.importInProgress) { importing in if !importing { Task { await reload() } } }
        .sheet(item: $preview) { record in BackupPreviewView(model: model, record: record) }
        .confirmationDialog(model.text("清理旧自动备份"), isPresented: $cleaning) {
            Button(model.text("移至废纸篓"), role: .destructive) {
                busy = true
                let store = model.store
                Task {
                    do {
                        try await Task.detached(priority: .utility) {
                            for record in try store.automaticHistoryToClean() {
                                try Task.checkCancellation()
                                try FileManager.default.trashItem(at: record.url, resultingItemURL: nil)
                            }
                        }.value
                        status = model.text("旧自动备份已移至废纸篓。")
                    } catch { status = error.localizedDescription }
                    await reload(); busy = false
                }
            }
            Button(model.text("取消"), role: .cancel) {}
        }
    }

    private func reload() async {
        let store = model.store
        do { records = try await Task.detached(priority: .utility) { try store.history() }.value }
        catch { status = error.localizedDescription }
    }

    private func saveSnapshot() {
        busy = true
        Task {
            do {
                let data = try model.backupData(), store = model.store
                try await Task.detached(priority: .utility) { try store.saveManualBackup(data) }.value
                status = model.text("手动快照已保存。")
            } catch { status = error.localizedDescription }
            await reload(); busy = false
        }
    }
}

private struct BackupRecordRow: View {
    @ObservedObject var model: LauncherModel
    let record: LayoutBackupRecord
    let onPreview: () -> Void
    @State private var hovered = false

    var body: some View {
        HStack(alignment: .center, spacing: 12) {
            Image(systemName: record.automatic ? "clock.arrow.circlepath" : "bookmark.fill")
                .font(.system(size: 12, weight: .medium))
                .foregroundStyle(record.automatic ? Color.secondary : model.accentColor)
                .frame(width: 16)

            HStack(spacing: 6) {
                Text(record.date, style: .date)
                Text(record.date, style: .time)
            }
            .font(.system(size: 12.5, weight: .medium))
            .monospacedDigit()
            .lineLimit(1)

            Spacer(minLength: 8)

            Text(model.text(record.automatic ? "自动备份" : "手动备份"))
                .font(.system(size: 12, weight: record.automatic ? .regular : .medium))
                .foregroundStyle(record.automatic ? Color.secondary : model.accentColor)
                .frame(minWidth: 64, alignment: .leading)
                .lineLimit(1)

            Text(ByteCountFormatter.string(fromByteCount: Int64(record.bytes), countStyle: .file))
                .font(.system(size: 12, design: .monospaced))
                .monospacedDigit()
                .foregroundStyle(.secondary)
                .frame(width: 58, alignment: .trailing)
                .lineLimit(1)

            Button(model.text("预览与恢复"), action: onPreview)
                .settingsButton(.secondary, compact: true)
                .disabled(model.importInProgress)
        }
        .padding(.horizontal, 6)
        .padding(.vertical, 8)
        .background(
            RoundedRectangle(cornerRadius: 7, style: .continuous)
                .fill(hovered ? Color.primary.opacity(0.045) : .clear)
        )
        .onHover { hovered = $0 }
    }
}

private struct BackupPreviewView: View {
    @ObservedObject var model: LauncherModel
    let record: LayoutBackupRecord
    @Environment(\.dismiss) private var dismiss
    @State private var layout: LauncherLayout?
    @State private var failure: String?

    var body: some View {
        VStack(alignment: .leading, spacing: 16) {
            HStack(alignment: .center) {
                VStack(alignment: .leading, spacing: 4) {
                    Text(model.text("备份预览")).font(.system(size: 20, weight: .bold))
                    HStack(spacing: 6) {
                        Text(record.date, style: .date)
                        Text(record.date, style: .time)
                    }
                    .font(.system(size: 12.5))
                    .foregroundStyle(.secondary)
                }
                Spacer()
                SettingsStatusPill(
                    text: model.text(record.automatic ? "自动备份" : "手动备份"),
                    icon: record.automatic ? "clock.arrow.circlepath" : "bookmark.fill",
                    tint: record.automatic ? nil : model.accentColor
                )
            }

            Text(record.id)
                .font(.system(size: 11, design: .monospaced))
                .foregroundStyle(.secondary)
                .textSelection(.enabled)

            if let layout {
                ScrollView {
                    VStack(alignment: .leading, spacing: 12) {
                        profile(layout.displayProfile, title: model.text(layout.activeLayoutIsFullscreen == true ? "全屏布局" : "小窗口布局"))
                        if let other = layout.otherDisplayLayout {
                            profile(other, title: model.text(layout.activeLayoutIsFullscreen == true ? "小窗口布局" : "全屏布局"))
                        }
                    }
                }
                .frame(minHeight: 260, maxHeight: .infinity)
            } else if let failure {
                Text(failure).foregroundStyle(.secondary)
            } else {
                ProgressView().frame(maxWidth: .infinity, minHeight: 160)
            }

            Text(model.text("恢复前会自动备份当前布局；扫描不完整时不会覆盖。"))
                .font(.system(size: 12))
                .foregroundStyle(.secondary)

            HStack {
                Button(model.text("取消")) { dismiss() }
                    .settingsButton(.secondary)
                    .keyboardShortcut(.cancelAction)
                Spacer()
                Button(model.text("恢复此备份")) {
                    let url = record.url
                    dismiss()
                    DispatchQueue.main.async { model.onRestoreHistory?(url) }
                }
                .settingsButton(.accent(model.accentColor))
                .keyboardShortcut(.defaultAction)
                .disabled(layout == nil || model.importInProgress || model.onRestoreHistory == nil)
            }
        }
        .padding(24)
        .frame(minWidth: 520, idealWidth: 600, maxWidth: .infinity, minHeight: 500, idealHeight: 620, maxHeight: .infinity)
        .background { SettingsBackdropView(accentColor: model.accentColor) }
        .background(ResizableSheet(minimum: NSSize(width: 520, height: 500)))
        .overlay(alignment: .bottomTrailing) {
            WindowResizeHandle().frame(width: 22, height: 22)
                .background {
                    Image(systemName: "arrow.up.left.and.arrow.down.right")
                        .font(.system(size: 9))
                        .foregroundStyle(.secondary)
                        .allowsHitTesting(false)
                }
                .padding(3)
                .help(model.text("拖动右下角调整窗口大小"))
        }
        .task(id: record.id) {
            let file = record.url
            let read = Task.detached(priority: .utility) { try LayoutStore.read(file) }
            do {
                let value = try await withTaskCancellationHandler(operation: { try await read.value }, onCancel: { read.cancel() })
                try Task.checkCancellation(); layout = value
            } catch is CancellationError {} catch { failure = error.localizedDescription }
        }
    }

    private func profile(_ profile: DisplayLayoutProfile, title: String) -> some View {
        let items = profile.pages.flatMap { $0 }
        let folders = items.filter { $0.kind == .folder }
        let count = items.reduce(0) { $0 + ($1.kind == .folder ? $1.children.count : 1) }
        return VStack(alignment: .leading, spacing: 9) {
            HStack(alignment: .center) {
                Text(title).font(.system(size: 14, weight: .semibold))
                Spacer()
                HStack(spacing: 10) {
                    Text("\(count) " + model.text("个应用"))
                    Text("\(folders.count) " + model.text("个文件夹"))
                    Text("\(profile.pages.count) " + model.text("页"))
                }
                .font(.system(size: 12))
                .monospacedDigit()
                .foregroundStyle(.secondary)
            }
            LazyVGrid(columns: [GridItem(.flexible()), GridItem(.flexible())], alignment: .leading, spacing: 7) {
                ForEach(Array(items.prefix(8))) { item in
                    HStack(alignment: .center, spacing: 7) {
                        if item.kind == .folder {
                            Image(systemName: "square.grid.2x2")
                                .font(.system(size: 12, weight: .medium))
                                .foregroundStyle(model.accentColor)
                                .frame(width: 20, height: 20)
                                .background(model.accentColor.opacity(0.14), in: RoundedRectangle(cornerRadius: 5, style: .continuous))
                            Text((item.title ?? model.text("新建文件夹")) + " (\(item.children.count))").lineLimit(1)
                        } else if let id = item.appID, let app = model.app(for: id) {
                            PreviewAppIcon(model: model, app: app).frame(width: 20, height: 20)
                            Text(app.name).lineLimit(1)
                        } else {
                            Image(systemName: "app.dashed").frame(width: 20, height: 20).foregroundStyle(.secondary)
                            Text(item.appID ?? item.id).lineLimit(1)
                        }
                    }
                    .font(.system(size: 12.5))
                }
            }
            if items.count > 8 { Text("…").font(.system(size: 12)).foregroundStyle(.secondary) }
        }
        .padding(13)
        .modifier(SettingsCardSurface())
    }
}

/// SwiftUI sheets inherit a fitted size unless their host explicitly permits resizing.
struct ResizableSheet: NSViewRepresentable {
    var minimum: NSSize
    func makeNSView(context: Context) -> NSView { let view = SheetResizeView(); view.minimum = minimum; return view }
    func updateNSView(_ view: NSView, context: Context) {}
}
private final class SheetResizeView: NSView {
    var minimum = NSSize(width: 520, height: 500)
    override func viewDidMoveToWindow() {
        super.viewDidMoveToWindow()
        window?.styleMask.insert(.resizable)
        window?.contentMinSize = minimum
        window?.minSize = minimum
    }
}
