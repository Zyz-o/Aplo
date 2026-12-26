import AppKit
import SwiftUI

enum SettingsCategory: String, CaseIterable {
    case general, appearance, layout, shortcuts, sound, hidden, backup, updates, about
    static var allCases: [Self] { [.general, .appearance, .layout, .shortcuts, .hidden, .backup, .updates] }
    var title: String {
        switch self {
        case .layout: return "布局"
        case .general: return "通用"
        case .appearance: return "外观"
        case .shortcuts: return "操作"
        case .sound: return "声音"
        case .hidden: return "应用管理"
        case .backup: return "备份与恢复"
        case .updates: return "更新与关于"
        case .about: return "关于"
        }
    }
    var subtitle: String {
        switch self {
        case .general: return "窗口模式、程序坞入口与界面语言"
        case .appearance: return "毛玻璃背景、主题配色与应用名称字体"
        case .layout: return "图标文字比例、排列方式与网格密度"
        case .shortcuts: return "全局呼出键、滚动手势、动效与界面音效"
        case .hidden: return "卸载工具、自动分类与隐藏应用管理"
        case .backup: return "自动备份历史、布局快照导出与旧版导入"
        case .updates: return "版本检查、开源许可与更新记录"
        case .sound, .about: return ""
        }
    }
    var icon: String {
        switch self {
        case .layout: return "square.grid.3x3"
        case .general: return "gearshape"
        case .appearance: return "paintbrush"
        case .shortcuts: return "keyboard"
        case .sound: return "speaker.wave.2"
        case .hidden: return "eye.slash"
        case .backup: return "clock.arrow.circlepath"
        case .updates: return "sparkles"
        case .about: return "info.circle"
        }
    }
}

@MainActor private enum ApplicationFontCatalog {
    static let families = NSFontManager.shared.availableFontFamilies.sorted { $0.localizedStandardCompare($1) == .orderedAscending }
}

struct SettingsView: View {
    @ObservedObject var model: LauncherModel
    @Environment(\.colorScheme) private var scheme
    @State private var category: SettingsCategory = .general
    @State private var scalePreview = false
    @State private var settingsQuery = ""
    @State private var resettingPage = false
    @State private var highlightedSection: String?
    @State private var highlightTask: Task<Void, Never>?
    @State private var previewExpanded = true
    @State private var settingsWidth: CGFloat = 960
    @State private var refreshingApps = false

    private struct SearchResult: Identifiable {
        let title: String
        let category: SettingsCategory
        let section: String
        var keywords: String = ""
        var id: String { "\(category.rawValue):\(section):\(title)" }
    }

    private var trimmedSettingsQuery: String {
        settingsQuery.trimmingCharacters(in: .whitespacesAndNewlines)
    }

    private var searchResults: [SearchResult] {
        let query = trimmedSettingsQuery
        guard !query.isEmpty else { return [] }
        return [
            SearchResult(title: "显示方式", category: .general, section: "显示方式", keywords: "全屏 小窗口 小面板 重置窗口位置 收起方式 工具栏位置 fullscreen compact position dismiss toolbar"),
            SearchResult(title: "固定在当前桌面", category: .general, section: "固定在当前桌面", keywords: "桌面 置顶 空间 desktop pin space"),
            SearchResult(title: "启动后自动收起", category: .general, section: "启动后自动收起", keywords: "自动隐藏 关闭 auto hide launch"),
            SearchResult(title: "显示最近使用", category: .general, section: "显示最近使用", keywords: "最近打开 常用栏 recent apps frequent"),
            SearchResult(title: "程序坞与语言", category: .general, section: "程序坞与语言", keywords: "入口 菜单栏 语言 简体 繁体 英文 English Traditional Chinese Dock menu bar language"),
            SearchResult(title: "背景与文字", category: .appearance, section: "背景与文字", keywords: "玻璃 纯色 文字颜色 自定义颜色 glass solid color"),
            SearchResult(title: "背景透明度", category: .appearance, section: "背景透明度", keywords: "透明 磨砂 毛玻璃 blur opacity transparency"),
            SearchResult(title: "显示应用名称", category: .appearance, section: "显示应用名称", keywords: "隐藏名称 图标标签 labels names"),
            SearchResult(title: "窗口阴影", category: .appearance, section: "窗口阴影", keywords: "投影 边框 shadow"),
            SearchResult(title: "主题", category: .appearance, section: "主题", keywords: "外观主题 深色 浅色 暗黑 跟随系统 dark light theme"),
            SearchResult(title: "应用名称样式", category: .appearance, section: "应用名称样式", keywords: "字体 字重 粗细 系统字体 font family weight bold light"),
            SearchResult(title: "顶部标识", category: .appearance, section: "顶部名称大小", keywords: "顶部名称大小 标题 Aplo header title brand"),
            SearchResult(title: "色盲友好", category: .appearance, section: "界面配色", keywords: "界面配色 红绿 蓝黄 单色 高对比 强调色 accent contrast color vision"),
            SearchResult(title: "大小", category: .layout, section: "大小", keywords: "布局预览 调整大小与对比 zoom scale preview"),
            SearchResult(title: "图标大小", category: .layout, section: "图标大小", keywords: "缩放 百分比 icon size scale"),
            SearchResult(title: "文字大小", category: .layout, section: "文字大小", keywords: "字号 缩放 text size scale"),
            SearchResult(title: "移动与排列", category: .layout, section: "移动与排列", keywords: "网格排列 自由放置 拖拽 grid free placement arrange"),
            SearchResult(title: "网格密度", category: .layout, section: "网格密度", keywords: "列数 行数 小窗口 全屏 横向 分页 columns rows density"),
            SearchResult(title: "呼出快捷键", category: .shortcuts, section: "呼出快捷键", keywords: "全局热键 录制 恢复默认 hotkey shortcut keybinding"),
            SearchResult(title: "启用 F4 呼出", category: .shortcuts, section: "启用 F4 呼出", keywords: "F4 备选呼出键 启动台键 spotlight"),
            SearchResult(title: "屏幕热角", category: .shortcuts, section: "停留角落呼出", keywords: "停留角落呼出 左上 右上 左下 右下 hot corner"),
            SearchResult(title: "浏览与滚动", category: .shortcuts, section: "浏览与滚动", keywords: "连续滚动 分页切换 3D 球体 球面 地球仪 浏览方向 左右 上下 滑动灵敏度 手势 滚轮 scroll swipe sensitivity direction sphere globe"),
            SearchResult(title: "启用滑动翻页", category: .shortcuts, section: "启用滑动翻页", keywords: "触控板 翻页 swipe paging"),
            SearchResult(title: "反向翻页", category: .shortcuts, section: "反向翻页", keywords: "自然滚动 方向反转 reverse natural"),
            SearchResult(title: "文件夹浏览", category: .shortcuts, section: "文件夹浏览方式", keywords: "文件夹浏览方式 纵向 跟随主界面 folder navigation"),
            SearchResult(title: "图标悬停放大", category: .shortcuts, section: "图标悬停放大", keywords: "外观与行为 Dock 放大 hover magnify"),
            SearchResult(title: "界面动画", category: .shortcuts, section: "界面动画", keywords: "动态效果 过渡 淡入 animations motion"),
            SearchResult(title: "整理时轻晃图标", category: .shortcuts, section: "整理时轻晃图标", keywords: "抖动 摇晃 wiggle jiggle"),
            SearchResult(title: "触控板震动反馈", category: .shortcuts, section: "触控板震动反馈", keywords: "触觉 震动 触控板 拖拽 卡扣 haptic trackpad vibration"),
            SearchResult(title: "启用音效", category: .shortcuts, section: "启用音效", keywords: "界面音效 音量 声音 sound audio volume"),
            SearchResult(title: "选择音效", category: .shortcuts, section: "选择音效", keywords: "打开面板 收起面板 选择与翻页 试听 preview sound"),
            SearchResult(title: "键盘操作", category: .shortcuts, section: "⌘1–⌘9 快速打开前九项", keywords: "⌘1 ⌘9 数字快捷键 方向键 回车 keyboard number shortcuts"),
            SearchResult(title: "显示帧率与帧耗时", category: .shortcuts, section: "高级诊断", keywords: "帧率 掉帧 性能 诊断 fps frame stats diagnostics"),
            SearchResult(title: "卸载工具", category: .hidden, section: "卸载工具", keywords: "废纸篓 Pearcleaner AppCleaner 删除 卸载 trash uninstall"),
            SearchResult(title: "自动分类应用", category: .hidden, section: "自动分类", keywords: "自动分类 转为手动文件夹 分组 categories manual folders"),
            SearchResult(title: "系统应用排在最后", category: .hidden, section: "系统应用排在最后", keywords: "应用列表 刷新列表 下载应用优先 扫描目录 自定义目录 system apps last refresh scan folder"),
            SearchResult(title: "管理隐藏应用", category: .hidden, section: "管理隐藏应用", keywords: "隐藏 显示全部 过滤 hidden apps show"),
            SearchResult(title: "备份历史", category: .backup, section: "备份历史", keywords: "保存快照 自动备份 手动快照 清理 预览与恢复 snapshot history"),
            SearchResult(title: "布局备份", category: .backup, section: "布局备份", keywords: "导出备份 恢复备份 JSON export import restore backup"),
            SearchResult(title: "旧版 Launchpad", category: .backup, section: "旧版 Launchpad", keywords: "导入旧布局 数据库 db lmy zip legacy"),
            SearchResult(title: "软件更新", category: .updates, section: "软件更新", keywords: "检查更新 新版本 GitHub update release"),
            SearchResult(title: "开源与许可", category: .updates, section: "开源与许可", keywords: "Aplo 关于 版本 许可证 GPL 源码 license version source")
        ].filter {
            let haystack = [$0.title, model.text($0.title), $0.category.title, model.text($0.category.title), $0.keywords].joined(separator: " ")
            return haystack.localizedCaseInsensitiveContains(query)
        }
    }

    init(model: LauncherModel) {
        self.model = model
        _category = State(initialValue: Self.restoredCategory(model.lastSettingsCategory))
    }

    private static func restoredCategory(_ value: String) -> SettingsCategory {
        switch value {
        case "sound": return .shortcuts
        case "about": return .updates
        default: return SettingsCategory(rawValue: value) ?? .general
        }
    }

    private var version: String { Bundle.main.infoDictionary?["CFBundleShortVersionString"] as? String ?? "3.18.0" }
    private var appIcon: NSImage {
        Bundle.main.url(forResource: "AppIcon", withExtension: "icns").flatMap { NSImage(contentsOf: $0) }
            ?? NSImage(systemSymbolName: "square.grid.2x2", accessibilityDescription: nil)!
    }

    var body: some View {
        let sideBySideAppearance = trimmedSettingsQuery.isEmpty && category == .appearance && settingsWidth >= 920
        let contentMaxWidth: CGFloat = sideBySideAppearance ? 844 : 636

        HStack(spacing: 0) {
            SettingsSidebar(model: model, appIcon: appIcon, version: version, category: $category, query: $settingsQuery)
            VStack(spacing: 0) {
                pageHeader(contentMaxWidth: contentMaxWidth)

                ScrollViewReader { reader in
                    if !trimmedSettingsQuery.isEmpty {
                        searchResultsList(reader: reader)
                    } else if sideBySideAppearance {
                        HStack(alignment: .top, spacing: 16) {
                            ScrollView {
                                VStack(alignment: .leading, spacing: 16) { detail }
                                    .frame(maxWidth: 552, alignment: .leading)
                                    .padding(.bottom, 24)
                            }
                            .scrollIndicators(.automatic)
                            .frame(maxWidth: 552)

                            VStack(alignment: .leading, spacing: 12) {
                                Text(model.text("实时预览"))
                                    .font(.system(size: 13.5, weight: .semibold))
                                AppearanceLivePreview(model: model)
                                Text(model.text("模拟桌面壁纸上的窗口透明、阴影与文字效果。"))
                                    .font(.system(size: 12))
                                    .foregroundStyle(.secondary)
                                    .lineSpacing(2)
                            }
                            .padding(16)
                            .frame(width: 276)
                            .modifier(SettingsCardSurface())
                        }
                        .frame(maxWidth: contentMaxWidth)
                        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .top)
                        .padding(.horizontal, 24)
                    } else {
                        ScrollView {
                            VStack(alignment: .leading, spacing: 16) {
                                if category == .appearance {
                                    SettingsDisclosureCard(
                                        model.text("实时预览"),
                                        isExpanded: $previewExpanded,
                                        accentColor: model.accentColor
                                    ) {
                                        AppearanceLivePreview(model: model)
                                    }
                                }
                                detail
                            }
                            .frame(maxWidth: 636, alignment: .leading)
                            .frame(maxWidth: .infinity, alignment: .center)
                            .padding(.horizontal, 24)
                            .padding(.bottom, 24)
                        }
                        .scrollIndicators(.automatic)
                    }
                }
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity)
        }
        .background { SettingsBackdropView(accentColor: model.accentColor) }
        .background {
            GeometryReader { geometry in
                Color.clear
                    .onAppear { settingsWidth = geometry.size.width }
                    .onChange(of: geometry.size.width) { settingsWidth = $0 }
            }
        }
        .environment(\.locale, Locale(identifier: model.preferences.language.localeIdentifier))
        .tint(model.accentColor)
        .onDisappear { highlightTask?.cancel() }
        .onChange(of: category) { model.lastSettingsCategory = $0.rawValue }
        .confirmationDialog(model.text("恢复本页默认"), isPresented: $resettingPage) {
            Button(model.text("恢复本页默认")) {
                resetPage()
                model.message = .notice("已恢复本页默认设置。")
            }
            Button(model.text("取消"), role: .cancel) {}
        } message: {
            Text(model.text(resetDetails) + "\n" + model.text("保留自定义呼出快捷键、个人布局、隐藏应用和备份。"))
        }
        .sheet(isPresented: $scalePreview, onDismiss: { model.presentingAppearancePreview = false }) {
            ScalePreview(model: model)
        }
    }

    private func pageHeader(contentMaxWidth: CGFloat) -> some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack(alignment: .center, spacing: 12) {
                VStack(alignment: .leading, spacing: 4) {
                    Text(model.text(trimmedSettingsQuery.isEmpty ? category.title : "搜索设置"))
                        .font(.system(size: 20, weight: .bold))
                        .allowsHitTesting(false)
                    if trimmedSettingsQuery.isEmpty, !category.subtitle.isEmpty {
                        Text(model.text(category.subtitle))
                            .font(.system(size: 12.5))
                            .foregroundStyle(.secondary)
                    } else if !trimmedSettingsQuery.isEmpty {
                        Text(model.text("共找到 \(searchResults.count) 个匹配项"))
                            .font(.system(size: 12.5))
                            .foregroundStyle(.secondary)
                    }
                }

                Spacer()

                if trimmedSettingsQuery.isEmpty, [.general, .appearance, .layout, .shortcuts].contains(category) {
                    Button {
                        if model.recordingShortcut { model.cancelRecording() }
                        resettingPage = true
                    } label: {
                        HStack(alignment: .center, spacing: 5) {
                            Image(systemName: "arrow.counterclockwise")
                                .font(.system(size: 11, weight: .semibold))
                            Text(model.text("恢复本页默认"))
                        }
                    }
                    .settingsButton(.secondary, compact: true)
                    .accessibilityLabel(model.text("恢复本页默认"))
                }
            }
            MessageBanner(model: model)
        }
        .frame(maxWidth: contentMaxWidth)
        .frame(maxWidth: .infinity, alignment: .center)
        .padding(.horizontal, 24)
        .padding(.top, 20)
        .padding(.bottom, 12)
    }

    private func searchResultsList(reader: ScrollViewProxy) -> some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 8) {
                ForEach(searchResults) { result in
                    Button {
                        category = result.category
                        highlightedSection = result.section
                        settingsQuery = ""
                        highlightTask?.cancel()
                        highlightTask = Task { @MainActor in
                            await Task.yield()
                            try? await Task.sleep(for: .milliseconds(30))
                            withAnimation(.easeInOut(duration: 0.2)) {
                                reader.scrollTo(result.section, anchor: .top)
                            }
                            try? await Task.sleep(for: .seconds(2))
                            if !Task.isCancelled { highlightedSection = nil }
                        }
                    } label: {
                        HStack(alignment: .center, spacing: 12) {
                            ZStack {
                                RoundedRectangle(cornerRadius: 6.5, style: .continuous)
                                    .fill(model.accentColor.opacity(scheme == .dark ? 0.18 : 0.11))
                                Image(systemName: result.category.icon)
                                    .font(.system(size: 12, weight: .semibold))
                                    .foregroundStyle(model.accentColor)
                            }
                            .frame(width: 26, height: 26)

                            Text(model.text(result.title))
                                .font(.system(size: 13, weight: .medium))
                            Spacer()
                            SettingsStatusPill(text: model.text(result.category.title))
                            Image(systemName: "chevron.right")
                                .font(.system(size: 11, weight: .semibold))
                                .foregroundStyle(.tertiary)
                        }
                        .padding(12)
                        .modifier(SettingsCardSurface())
                        .contentShape(Rectangle())
                    }
                    .buttonStyle(.plain)
                }
                if searchResults.isEmpty {
                    VStack(spacing: 8) {
                        Image(systemName: "magnifyingglass")
                            .font(.system(size: 22, weight: .medium))
                            .foregroundStyle(.tertiary)
                        Text(model.text("没有匹配的设置"))
                            .font(.system(size: 13, weight: .medium))
                            .foregroundStyle(.secondary)
                    }
                    .frame(maxWidth: .infinity, alignment: .center)
                    .padding(.vertical, 42)
                    .modifier(SettingsCardSurface())
                }
            }
            .frame(maxWidth: 636)
            .frame(maxWidth: .infinity, alignment: .center)
            .padding(.horizontal, 24)
            .padding(.bottom, 20)
        }
        .scrollIndicators(.automatic)
    }

    @ViewBuilder private var detail: some View {
        switch category {
        case .general:
            card("显示方式", icon: "arrow.up.left.and.arrow.down.right") {
                ViewThatFits(in: .horizontal) {
                    HStack(alignment: .center, spacing: 12) {
                        Text(model.text("当前窗口模式")).font(.system(size: 13)).fixedSize()
                        SettingsStatusPill(
                            text: model.text(model.isFullscreen ? "全屏启动台" : "居中小面板"),
                            icon: model.isFullscreen ? "rectangle.inset.filled" : "macwindow",
                            tint: model.accentColor
                        )
                        Spacer(minLength: 12)
                        displayModeButtons
                    }
                    .frame(minHeight: 30)
                    VStack(alignment: .leading, spacing: 8) {
                        HStack(alignment: .center, spacing: 8) {
                            Text(model.text("当前窗口模式")).font(.system(size: 13))
                            SettingsStatusPill(
                                text: model.text(model.isFullscreen ? "全屏启动台" : "居中小面板"),
                                icon: model.isFullscreen ? "rectangle.inset.filled" : "macwindow",
                                tint: model.accentColor
                            )
                        }
                        displayModeButtons.frame(maxWidth: .infinity, alignment: .trailing)
                    }
                }
                note("⌃⌘F 随时切换。小窗口可拖动顶部移动、拖动右下角缩放，按屏幕记住位置。")
                SettingsDivider()
                switchRow("固定在当前桌面", key: \.pinToDesktop)
                SettingsDivider()
                menuRow("收起方式", selection: preference(\.dismissStyle),
                        options: LauncherDismissStyle.allCases.map { ($0, model.text($0.title)) })
                SettingsDivider()
                switchRow("启动后自动收起", key: \.launchAutoHide)
                note("收起方式控制点击桌面时的行为；启动应用后是否保留窗口由独立开关控制。")
                SettingsDivider()
                switchRow("显示最近使用", key: \.showRecentApps)
                if !model.recentApplications.isEmpty {
                    HStack {
                        Spacer()
                        Button {
                            model.clearRecentLaunches()
                        } label: {
                            HStack(spacing: 4) {
                                Image(systemName: "trash").font(.system(size: 10.5, weight: .semibold))
                                Text(model.text("清空最近使用"))
                            }
                        }
                        .settingsButton(.destructive, compact: true)
                    }
                }
                SettingsDivider()
                segmentedRow("工具栏位置", selection: preference(\.toolbarPosition),
                             options: LauncherToolbarPosition.allCases.map { ($0, model.text($0.title)) })
            }
            card("程序坞与语言", icon: "menubar.dock.rectangle") {
                menuRow("Aplo 入口位置", selection: preference(\.entryLocation),
                        options: LauncherEntryLocation.allCases.map { ($0, model.text($0.title)) })
                note("选择 Aplo 图标显示在底部程序坞、顶部菜单栏，或两处同时显示。至少保留一个入口，快捷键按原设置使用。")
                SettingsDivider()
                segmentedRow("显示程序坞", selection: preference(\.dockVisibility),
                             options: LauncherDockVisibility.allCases.map { ($0, model.text($0.title)) })
                note("仅在面板打开时临时调整系统 Dock。跟随窗口：小窗保持系统状态，全屏自动隐藏；收起面板后恢复。显示模式仍遵循系统的自动隐藏偏好。")
                SettingsDivider()
                menuRow("语言", selection: preference(\.language),
                        options: LauncherLanguage.allCases.map { ($0, model.text($0.title)) })
            }

        case .appearance:
            card("背景与文字", icon: "eye") {
                percentageRow("背景透明度", key: \.backgroundTransparency, range: 0...1, step: 0.05, multiplier: 100)
                SettingsDivider()
                segmentedRow("背景样式", selection: preference(\.backgroundStyle),
                             options: LauncherBackground.allCases.map { ($0, model.text($0.title)) })
                SettingsDivider()
                menuRow("文字颜色", selection: preference(\.labelColor),
                        options: LauncherLabelColor.allCases.map { ($0, model.text($0.title)) })
                if model.preferences.labelColor == .custom {
                    SettingsFormRow(model.text("自定义颜色")) {
                        HStack(alignment: .center, spacing: 8) {
                            SettingsStatusPill(text: model.preferences.labelColorHex, icon: "eyedropper")
                            ColorPicker(model.text("自定义颜色"), selection: Binding(
                                get: { LauncherModel.color(hex: model.preferences.labelColorHex) },
                                set: { value in
                                    guard let rgb = NSColor(value).usingColorSpace(.deviceRGB) else { return }
                                    let hex = String(format: "#%02X%02X%02X",
                                                     Int((rgb.redComponent * 255).rounded()),
                                                     Int((rgb.greenComponent * 255).rounded()),
                                                     Int((rgb.blueComponent * 255).rounded()))
                                    model.updatePreferences { $0.labelColorHex = hex }
                                }), supportsOpacity: false)
                            .labelsHidden()
                        }
                    }
                }
                SettingsDivider()
                switchRow("显示应用名称", key: \.showNames)
                SettingsDivider()
                switchRow("窗口阴影", key: \.windowShadowEnabled)
            }
            card("主题", icon: "circle.lefthalf.filled") {
                segmentedRow("外观主题", selection: preference(\.appearance),
                             options: LauncherAppearance.allCases.map { ($0, model.text($0.title)) })
                SettingsDivider()
                menuRow("界面配色", selection: preference(\.colorVision),
                        options: LauncherColorVision.allCases.map { ($0, model.text($0.title)) })
                note("调整界面强调色，选中状态同时使用边框与勾选标记。应用原始图标保持原色，避免影响辨认。")
                SettingsDivider()
                percentageRow("顶部名称大小", key: \.brandNamePercent, range: 70...160, step: 5, multiplier: 1)
                note("仅调整顶部 Aplo 名称，不改变应用网格大小。")
            }
            card("应用名称样式", icon: "character.cursor.ibeam") {
                menuRow("字体", selection: preference(\.labelFontFamily), minWidth: 112, maxWidth: 220,
                        options: [("", model.text("系统字体"))] + ApplicationFontCatalog.families.map { ($0, $0) })
                SettingsDivider()
                menuRow("字重", selection: preference(\.labelWeight),
                        options: LauncherLabelWeight.allCases.map { ($0, model.text($0.title)) })
                note("名称不带背景块。字体只影响应用与文件夹名称，繁体中文在通用的语言选项中选择。")
            }

        case .layout:
            card("大小", icon: "slider.horizontal.3") {
                LayoutLivePreview(model: model)
                SettingsDivider()
                percentageRow("图标大小", key: \.iconScalePercent, range: 50...150, step: 5, multiplier: 1)
                SettingsDivider()
                percentageRow("文字大小", key: \.textScalePercent, range: 80...140, step: 5, multiplier: 1)
                HStack {
                    Spacer()
                    Button {
                        model.presentingAppearancePreview = true
                        scalePreview = true
                    } label: {
                        HStack(spacing: 5) {
                            Image(systemName: "rectangle.split.2x1").font(.system(size: 11, weight: .semibold))
                            Text(model.text("调整大小与对比…"))
                        }
                    }
                    .settingsButton(.accent(model.accentColor))
                }
            }
            card("移动与排列", icon: "hand.draw") {
                segmentedRow("移动与排列", selection: Binding(
                    get: { model.activeArrangement },
                    set: { model.chooseArrangement($0) }),
                    options: LauncherArrangement.allCases.map { ($0, model.text($0.title)) })
                note("选择排列方式会关闭自动分类。网格中拖到边缘可调整顺序，拖到中心可合并；自由放置中直接拖到想要的位置，松手保存。全屏与小窗口各自记忆。")
            }
            card("网格密度", icon: "square.grid.3x3") {
                gridControls("小窗口", columns: \.compactGridColumns, rows: \.compactGridRows)
                SettingsDivider()
                gridControls("全屏", columns: \.fullscreenGridColumns, rows: \.fullscreenGridRows)
                note("自动沿用原布局密度。行数用于横向连续画布和分页；空间不足时允许滚动。自定义网格仅调整显示分页，不改写原布局。")
            }

        case .shortcuts:
            card("呼出快捷键", icon: "keyboard") {
                HStack(alignment: .center, spacing: 12) {
                    ShortcutKeycaps(model: model)
                    Spacer(minLength: 8)
                    HStack(spacing: 8) {
                        Button {
                            if model.recordingShortcut { model.cancelRecording() } else { model.beginRecording() }
                        } label: {
                            HStack(spacing: 5) {
                                Image(systemName: model.recordingShortcut ? "xmark.circle" : "record.circle")
                                    .font(.system(size: 11.5, weight: .semibold))
                                Text(model.text(model.recordingShortcut ? "取消录制" : "录制快捷键"))
                            }
                        }
                        .settingsButton(model.recordingShortcut ? .destructive : .accent(model.accentColor))

                        Button {
                            model.resetShortcut()
                        } label: {
                            HStack(spacing: 5) {
                                Image(systemName: "arrow.counterclockwise").font(.system(size: 11, weight: .semibold))
                                Text(model.text("恢复默认"))
                            }
                        }
                        .settingsButton(.secondary)
                        .disabled(model.recordingShortcut || model.layout.shortcut == .standard)
                    }
                }
                note("至少包含 ⌘、⌃ 或 ⌥。Esc 取消录制，冲突时保留原快捷键。")
                SettingsDivider()
                switchRow("启用 F4 呼出", key: \.f4ShortcutEnabled)
                if !model.f4ShortcutAvailable {
                    SettingsStatusPill(text: model.text("F4 已被占用，请继续使用原快捷键或菜单栏入口。"), icon: "exclamationmark.triangle.fill", tint: .orange)
                }
                note("默认关闭，不修改系统键盘设置。部分键盘需要 Fn＋F4；带搜索图案的按键可能仍打开 Spotlight。")
                SettingsDivider()
                menuRow("停留角落呼出", selection: preference(\.hotCorner),
                        options: [
                            ("off", model.text("不启用")),
                            ("topLeft", model.text("左上角")),
                            ("topRight", model.text("右上角")),
                            ("bottomLeft", model.text("左下角")),
                            ("bottomRight", model.text("右下角"))
                        ])
                note("鼠标在角落停留片刻后打开。默认关闭；若系统热角使用同一角落，建议选择其他位置。")
                SettingsDivider()
                switchRow("⌘1–⌘9 快速打开前九项", key: \.numberShortcutsEnabled)
                note(model.isContinuousScrolling
                     ? "方向键选择，回车或 ⌘1–⌘9 直接打开，Tab / Shift＋Tab 跳转一组应用，⌃⌘F 切换显示方式，Esc 逐层返回或收起。"
                     : "方向键选择，回车或 ⌘1–⌘9 直接打开，Tab / Shift＋Tab 翻页，⌃⌘F 切换显示方式，Esc 逐层返回或收起。")
            }
            card("浏览与滚动", icon: "hand.point.up.left") {
                let navStyle = model.preferences.navigationStyle
                segmentedRow("浏览方式", selection: preference(\.navigationStyle),
                             options: LauncherNavigationStyle.allCases.map { ($0, model.text($0.title)) })
                if navStyle != .sphere {
                    SettingsDivider()
                    segmentedRow("浏览方向", selection: preference(\.pagingDirection),
                                 options: LauncherPagingDirection.allCases.map { ($0, model.text($0.title)) })
                }
                if navStyle == .paged {
                    SettingsDivider()
                    switchRow("启用滑动翻页", key: \.swipeEnabled)
                    if model.preferences.swipeEnabled {
                        SettingsDivider()
                        switchRow("反向翻页", key: \.reversePaging)
                    }
                }
                if navStyle != .paged || model.preferences.swipeEnabled {
                    SettingsDivider()
                    valueSlider("滑动灵敏度", key: \.gestureSensitivity, range: 0.8...2.4, step: 0.1,
                                value: String(format: "%.1f×", model.preferences.gestureSensitivity))
                }
                note(navStyle == .sphere
                     ? "3D 球体支持拖动、双指触控板与方向键旋转，靠近中心与悬停时自动放大图标。"
                     : (navStyle == .continuous
                        ? "连续滚动沿选定方向平滑浏览全部应用，滑动灵敏度控制滚动速度。"
                        : "按页切换应用网格；开启滑动翻页后支持触控板横向/纵向滑页。"))
                SettingsDivider()
                menuRow("文件夹浏览方式", selection: preference(\.folderNavigation),
                        options: [
                            ("inherit", model.text("跟随主界面")),
                            ("continuous", model.text("纵向连续滚动")),
                            ("paged", model.text("分页切换"))
                        ])
                note("仅改变文件夹内的浏览方式，不改变主界面或应用顺序。")
            }
            card("外观与行为", icon: "sparkles") {
                switchRow("图标悬停放大", key: \.magnificationEnabled)
                SettingsDivider()
                switchRow("界面动画", key: \.animationsEnabled)
                SettingsDivider()
                switchRow("整理时轻晃图标", key: \.organizeWiggleEnabled)
                    .disabled(!model.preferences.animationsEnabled)
                SettingsDivider()
                switchRow("触控板震动反馈", key: \.hapticFeedbackEnabled)
                note("开启时提供面板丝滑过渡与拖拽合并时的触控板物理微震动反馈，遵循系统减少动态效果设置。")
            }
            card("界面音效", icon: "speaker.wave.2") {
                switchRow("启用音效", key: \.soundEffectsEnabled)
                SettingsDivider()
                percentageRow("音量", key: \.soundVolume, range: 0...1, step: 0.05, multiplier: 100)
                note("仅调整 Aplo 的音效音量，不改变系统音量。默认关闭，试听按钮始终可用。")
                SettingsDivider()
                VStack(alignment: .leading, spacing: 13) {
                    soundRow("打开面板", key: \.soundOpen)
                    SettingsDivider()
                    soundRow("收起面板", key: \.soundClose)
                    SettingsDivider()
                    soundRow("选择与翻页", key: \.soundNavigation)
                    note("使用 macOS 系统音效；选择“无”可单独关闭某项。")
                }
                .id("选择音效")
                .background {
                    if highlightedSection == "选择音效" {
                        RoundedRectangle(cornerRadius: 8, style: .continuous)
                            .fill(model.accentColor.opacity(0.14))
                    }
                }
            }
            card("高级诊断", collapsible: true, icon: "gauge.with.dots.needle.33percent") {
                switchRow("显示帧率与帧耗时", key: \.showFrameStats)
                note("在左上角显示实时帧率、单帧峰值与掉帧数，用于判断滑动是否顺畅。该统计本身会占用少量性能。")
            }

        case .hidden:
            card("自动分类", icon: "square.grid.3x3") {
                switchRow("自动分类应用", key: \.automaticCategories)
                SettingsDivider()
                SettingsFormRow(model.text("手动微调")) {
                    Button {
                        model.convertCategoriesToManualLayout()
                    } label: {
                        HStack(spacing: 5) {
                            Image(systemName: "folder.badge.gearshape").font(.system(size: 11, weight: .semibold))
                            Text(model.text("将自动分类转为手动文件夹"))
                        }
                    }
                    .settingsButton(.accent(model.accentColor))
                    .disabled(model.apps.isEmpty || model.importInProgress)
                }
                note("可将自动分类一键固化为普通文件夹并关闭自动分类，方便在此基础上自由移动或重命名（支持 ⌘Z 撤销）。")
                note("全屏和小窗口分别保存手动布局。关闭自动分类后可整理当前模式，另一模式不受影响。")
            }
            card("应用列表", icon: "square.grid.2x2") {
                SettingsFormRow(model.text("已发现 \(model.apps.count) 个应用")) {
                    Button {
                        guard !refreshingApps else { return }
                        refreshingApps = true
                        Task { @MainActor in
                            model.requestRefresh(resetSearch: false)
                            await model.waitForCatalogRefresh()
                            refreshingApps = false
                            model.message = .notice("应用列表已刷新，共发现 \(model.apps.count) 个应用。")
                        }
                    } label: {
                        HStack(spacing: 5) {
                            if refreshingApps {
                                ProgressView().controlSize(.small)
                            } else {
                                Image(systemName: "arrow.clockwise").font(.system(size: 11, weight: .semibold))
                            }
                            Text(model.text("刷新列表"))
                        }
                    }
                    .settingsButton(.secondary)
                    .disabled(refreshingApps)
                }
                SettingsDivider()
                switchRow("系统应用排在最后", key: \.systemAppsLast)
                note("下载应用优先显示在前，系统应用排在末尾；网格分页与连续滚动都生效，保留手动布局与文件夹。")
                SettingsDivider()
                SettingsFormRow(model.text("额外扫描目录")) {
                    Button {
                        model.onAddScanFolder?()
                    } label: {
                        HStack(spacing: 5) {
                            Image(systemName: "folder.badge.plus").font(.system(size: 11, weight: .semibold))
                            Text(model.text("添加目录…"))
                        }
                    }
                    .settingsButton(.secondary)
                    .disabled(model.importInProgress)
                }
                if !model.preferences.extraScanPaths.isEmpty {
                    VStack(spacing: 6) {
                        ForEach(model.preferences.extraScanPaths, id: \.self) { path in
                            HStack(spacing: 8) {
                                Image(systemName: "folder")
                                    .font(.system(size: 11.5))
                                    .foregroundStyle(model.accentColor)
                                Text(path)
                                    .font(.system(size: 11.5, design: .monospaced))
                                    .foregroundStyle(.secondary)
                                    .lineLimit(1)
                                    .truncationMode(.middle)
                                Spacer(minLength: 8)
                                Button {
                                    model.updatePreferences { $0.extraScanPaths.removeAll { $0 == path } }
                                } label: {
                                    Image(systemName: "xmark.circle.fill")
                                        .font(.system(size: 12))
                                        .foregroundStyle(.secondary)
                                }
                                .buttonStyle(.plain)
                                .accessibilityLabel(model.text("移除目录"))
                            }
                            .padding(.horizontal, 10)
                            .padding(.vertical, 6)
                            .background(.primary.opacity(0.04), in: RoundedRectangle(cornerRadius: 7, style: .continuous))
                        }
                    }
                }
                note("默认扫描 /Applications、~/Applications 和系统应用目录；如有其他软件盘或自定义目录可在此添加。")
            }
            card("管理隐藏应用", icon: "eye.slash") { HiddenApplicationsView(model: model) }

            card("卸载工具", collapsible: true, icon: "trash") {
                SettingsFormRow(model.text("卸载工具")) {
                    HStack(alignment: .center, spacing: 8) {
                        let usingTrash = model.preferences.uninstallerPath.isEmpty
                        let toolName = usingTrash
                            ? model.text("系统废纸篓")
                            : URL(fileURLWithPath: model.preferences.uninstallerPath).deletingPathExtension().lastPathComponent
                        SettingsStatusPill(
                            text: toolName,
                            icon: usingTrash ? "trash" : "wrench.and.screwdriver.fill",
                            tint: usingTrash ? nil : model.accentColor
                        )
                        Button {
                            model.onChooseUninstaller?()
                        } label: {
                            HStack(spacing: 5) {
                                Image(systemName: "folder.badge.plus").font(.system(size: 11, weight: .semibold))
                                Text(model.text("选择卸载工具…"))
                            }
                        }
                        .settingsButton(.secondary)

                        if !usingTrash {
                            Button(model.text("使用系统废纸篓")) {
                                model.updatePreferences { $0.uninstallerPath = "" }
                            }
                            .settingsButton(.secondary)
                        }
                    }
                }
                note("右键卸载会将应用交给所选工具。工具须支持接收 .app 文件，卸载由工具确认。")
            }
        case .backup:
            card("备份历史", icon: "clock.arrow.circlepath") { BackupHistoryView(model: model) }
            card("布局备份", icon: "externaldrive") {
                HStack(alignment: .center, spacing: 10) {
                    Button {
                        model.onExport?()
                    } label: {
                        HStack(spacing: 5) {
                            Image(systemName: "square.and.arrow.up").font(.system(size: 11, weight: .semibold))
                            Text(model.text("导出备份…"))
                        }
                    }
                    .settingsButton(.accent(model.accentColor))

                    Button {
                        model.onRestore?()
                    } label: {
                        HStack(spacing: 5) {
                            Image(systemName: "square.and.arrow.down").font(.system(size: 11, weight: .semibold))
                            Text(model.text("恢复备份…"))
                        }
                    }
                    .settingsButton(.secondary)
                    .disabled(model.importInProgress)
                }
                note("保存两套布局的顺序、文件夹、坐标、排列方式和呼出快捷键。恢复前自动备份，扫描完成后再提交；读取可取消。外观和翻页偏好单独保存。")
            }
            card("旧版 Launchpad", collapsible: true, icon: "square.grid.3x3") {
                HStack(alignment: .center, spacing: 10) {
                    Button {
                        model.onNativeImport?()
                    } label: {
                        HStack(spacing: 5) {
                            Image(systemName: "magnifyingglass").font(.system(size: 11, weight: .semibold))
                            Text(model.text("检测本机旧布局"))
                        }
                    }
                    .settingsButton(.accent(model.accentColor))
                    .disabled(model.importInProgress)

                    Button {
                        model.onLegacyImport?()
                    } label: {
                        HStack(spacing: 5) {
                            Image(systemName: "doc.zipper").font(.system(size: 11, weight: .semibold))
                            Text(model.text("选择旧备份…"))
                        }
                    }
                    .settingsButton(.secondary)
                    .disabled(model.importInProgress)
                }
                note("支持旧数据库及含数据库的 .lmy / .zip。保留可匹配应用的顺序和文件夹，按每页 18 项重新分页；不修改源文件。没有旧数据就无法还原个人布局。")
            }

        case .updates:
            aboutHeroCard
            card("软件更新", icon: "arrow.down.circle") { UpdateCheckView(model: model, version: version) }
            card("开源与许可", icon: "curlybraces") {
                note("Aplo 采用 GPL 第 3 版许可，随附本版本源码和第三方声明。")
                HStack(alignment: .center, spacing: 10) {
                    Button {
                        openLicenseFile()
                    } label: {
                        HStack(spacing: 5) {
                            Image(systemName: "doc.text").font(.system(size: 11, weight: .semibold))
                            Text(model.text("许可证"))
                        }
                    }
                    .settingsButton(.secondary)

                    Button {
                        revealSourceArchive()
                    } label: {
                        HStack(spacing: 5) {
                            Image(systemName: "archivebox").font(.system(size: 11, weight: .semibold))
                            Text(model.text("本版本源码"))
                        }
                    }
                    .settingsButton(.secondary)

                    if let repoURL = URL(string: "https://github.com/Zyz-o/Aplo") {
                        Link(destination: repoURL) {
                            HStack(spacing: 5) {
                                Image(systemName: "arrow.up.right.square").font(.system(size: 11, weight: .semibold))
                                Text("GitHub")
                            }
                        }
                        .settingsButton(.secondary)
                    }
                }
            }
            ForEach(ReleaseNote.bundled) { entry in
                ReleaseNoteCard(entry: entry, model: model)
            }

        case .sound, .about:
            EmptyView()
        }
    }

    private var displayModeButtons: some View {
        HStack(alignment: .center, spacing: 8) {
            if !model.isFullscreen {
                Button {
                    model.onResetWindowPosition?()
                } label: {
                    HStack(spacing: 5) {
                        Image(systemName: "arrow.uturn.backward").font(.system(size: 11, weight: .semibold))
                        Text(model.text("重置窗口位置"))
                    }
                }
                .settingsButton(.secondary)
            }
            Button {
                model.onDisplayModeRequested?()
            } label: {
                HStack(spacing: 5) {
                    Image(systemName: model.isFullscreen ? "pip.exit" : "arrow.up.left.and.arrow.down.right")
                        .font(.system(size: 11, weight: .semibold))
                    Text(model.text(model.isFullscreen ? "切换小面板" : "切换全屏"))
                }
            }
            .settingsButton(.accent(model.accentColor))
        }
    }

    private var aboutHeroCard: some View {
        HStack(alignment: .center, spacing: 16) {
            Image(nsImage: appIcon)
                .resizable()
                .interpolation(.high)
                .frame(width: 56, height: 56)
                .shadow(color: .black.opacity(0.20), radius: 5, y: 2)
            VStack(alignment: .leading, spacing: 6) {
                HStack(alignment: .center, spacing: 8) {
                    Text("Aplo")
                        .font(.system(size: 19, weight: .bold))
                    SettingsStatusPill(
                        text: model.text("版本 \(version)"),
                        icon: "checkmark.seal.fill",
                        tint: model.accentColor
                    )
                }
                Text(model.text("搜索、整理，快速启动应用。"))
                    .font(.system(size: 12.5))
                    .foregroundStyle(.secondary)
            }
            Spacer(minLength: 0)
        }
        .padding(18)
        .frame(maxWidth: .infinity, alignment: .leading)
        .modifier(SettingsCardSurface(highlighted: highlightedSection == "开源与许可", accent: model.accentColor))
    }

    private func openLicenseFile() {
        let localFallback = URL(fileURLWithPath: FileManager.default.currentDirectoryPath).appendingPathComponent("LICENSE")
        if let url = Bundle.main.url(forResource: "LICENSE", withExtension: nil)
            ?? (FileManager.default.fileExists(atPath: localFallback.path) ? localFallback : nil) {
            NSWorkspace.shared.open(url)
        } else {
            model.message = "未找到随附的许可证文件。"
        }
    }

    private func revealSourceArchive() {
        let localArchive = URL(fileURLWithPath: FileManager.default.currentDirectoryPath)
            .appendingPathComponent("build/Aplo.app/Contents/Resources/CorrespondingSource.zip")
        if let url = Bundle.main.url(forResource: "CorrespondingSource", withExtension: "zip")
            ?? (FileManager.default.fileExists(atPath: localArchive.path) ? localArchive : nil) {
            NSWorkspace.shared.activateFileViewerSelecting([url])
        } else if let repoURL = URL(string: "https://github.com/Zyz-o/Aplo") {
            NSWorkspace.shared.open(repoURL)
        }
    }

    private var resetDetails: String {
        switch category {
        case .general: return "重置入口、工具栏、收起方式、窗口固定、启动后收起、最近使用、程序坞和语言。"
        case .layout: return "重置图标与文字大小、网格行列数。保留手动排列与文件夹。"
        case .appearance: return "重置字体、颜色、背景、主题、名称显示、辅助配色和阴影。"
        case .shortcuts: return "重置 F4、热角、文件夹浏览、滚动、放大、整理动画、数字快捷键、诊断和音效。保留自定义呼出快捷键。"
        case .sound: return "重置音效开关、打开／关闭／导航音效和音量。"
        default: return ""
        }
    }

    private func resetPage() {
        let defaults = LauncherPreferences()
        model.updatePreferences { p in
            switch category {
            case .general:
                p.entryLocation = defaults.entryLocation; p.toolbarPosition = defaults.toolbarPosition
                p.dismissStyle = defaults.dismissStyle; p.pinToDesktop = defaults.pinToDesktop
                p.launchAutoHide = defaults.launchAutoHide; p.showRecentApps = defaults.showRecentApps
                p.dockVisibility = defaults.dockVisibility; p.language = defaults.language
            case .layout:
                p.iconScalePercent = defaults.iconScalePercent; p.textScalePercent = defaults.textScalePercent
                p.compactGridColumns = 0; p.fullscreenGridColumns = 0; p.compactGridRows = 0; p.fullscreenGridRows = 0
            case .appearance:
                p.labelFontFamily = defaults.labelFontFamily; p.labelWeight = defaults.labelWeight
                p.labelColor = defaults.labelColor; p.labelColorHex = defaults.labelColorHex
                p.backgroundStyle = defaults.backgroundStyle; p.backgroundTransparency = defaults.backgroundTransparency
                p.appearance = defaults.appearance; p.showNames = defaults.showNames
                p.brandNamePercent = defaults.brandNamePercent; p.colorVision = defaults.colorVision
                p.windowShadowEnabled = defaults.windowShadowEnabled
            case .shortcuts:
                p.magnificationEnabled = defaults.magnificationEnabled; p.animationsEnabled = defaults.animationsEnabled
                p.organizeWiggleEnabled = defaults.organizeWiggleEnabled; p.hapticFeedbackEnabled = defaults.hapticFeedbackEnabled
                p.f4ShortcutEnabled = defaults.f4ShortcutEnabled; p.hotCorner = "off"; p.folderNavigation = "inherit"
                p.swipeEnabled = defaults.swipeEnabled; p.reversePaging = defaults.reversePaging
                p.pagingDirection = defaults.pagingDirection; p.navigationStyle = defaults.navigationStyle
                p.gestureSensitivity = defaults.gestureSensitivity
                p.soundEffectsEnabled = defaults.soundEffectsEnabled; p.soundOpen = defaults.soundOpen
                p.soundClose = defaults.soundClose; p.soundNavigation = defaults.soundNavigation
                p.soundVolume = defaults.soundVolume; p.numberShortcutsEnabled = defaults.numberShortcutsEnabled
                p.showFrameStats = defaults.showFrameStats
            default: break
            }
        }
    }

    private func percentageRow(_ title: String, key: WritableKeyPath<LauncherPreferences, Double>,
                               range: ClosedRange<Double>, step: Double, multiplier: Double) -> some View {
        valueSlider(title, key: key, range: range, step: step,
                    value: "\(Int((model.preferences[keyPath: key] * multiplier).rounded()))%")
    }

    private func valueSlider(_ title: String, key: WritableKeyPath<LauncherPreferences, Double>,
                             range: ClosedRange<Double>, step: Double, value: String) -> some View {
        SettingsFormRow(model.text(title), controlWidth: 236) {
            HStack(alignment: .center, spacing: 10) {
                Slider(value: preference(key), in: range, step: step)
                    .accessibilityLabel(model.text(title))
                SettingsValueBadge(text: value, accentColor: model.accentColor)
            }
        }
        .id(title)
        .background {
            if highlightedSection == title {
                RoundedRectangle(cornerRadius: 8, style: .continuous)
                    .fill(model.accentColor.opacity(0.14))
            }
        }
    }

    private func segmentedRow<Value: Hashable>(_ title: String, selection: Binding<Value>, options: [(Value, String)]) -> some View {
        SettingsFormRow(model.text(title)) {
            SettingsSegmentedPicker(title: model.text(title), selection: selection, options: options, accentColor: model.accentColor)
        }
        .id(title)
        .background {
            if highlightedSection == title {
                RoundedRectangle(cornerRadius: 8, style: .continuous)
                    .fill(model.accentColor.opacity(0.14))
            }
        }
    }

    private func menuRow<Value: Hashable>(_ title: String, selection: Binding<Value>,
                                          minWidth: CGFloat = 86, maxWidth: CGFloat? = 230,
                                          options: [(Value, String)]) -> some View {
        SettingsFormRow(model.text(title)) {
            SettingsMenuPicker(
                title: model.text(title),
                selection: selection,
                options: options,
                accentColor: model.accentColor,
                minWidth: minWidth,
                maxWidth: maxWidth
            )
        }
        .id(title)
        .background {
            if highlightedSection == title {
                RoundedRectangle(cornerRadius: 8, style: .continuous)
                    .fill(model.accentColor.opacity(0.14))
            }
        }
    }

    private func gridControls(_ title: String, columns: WritableKeyPath<LauncherPreferences, Int>, rows: WritableKeyPath<LauncherPreferences, Int>) -> some View {
        let columnOptions: [(Int, String)] = [(0, model.text("自动"))] + (2...12).map { ($0, String($0)) }
        let rowOptions: [(Int, String)] = [(0, model.text("自动"))] + (1...8).map { ($0, String($0)) }
        return SettingsFormRow(model.text(title)) {
            HStack(alignment: .center, spacing: 14) {
                HStack(alignment: .center, spacing: 6) {
                    Text(model.text("列数"))
                        .font(.system(size: 12))
                        .foregroundStyle(.secondary)
                    SettingsMenuPicker(
                        title: model.text("列数"),
                        selection: preference(columns),
                        options: columnOptions,
                        accentColor: model.accentColor,
                        minWidth: 68,
                        maxWidth: 110
                    )
                }
                HStack(alignment: .center, spacing: 6) {
                    Text(model.text("横向／分页行数"))
                        .font(.system(size: 12))
                        .foregroundStyle(.secondary)
                    SettingsMenuPicker(
                        title: model.text("横向／分页行数"),
                        selection: preference(rows),
                        options: rowOptions,
                        accentColor: model.accentColor,
                        minWidth: 68,
                        maxWidth: 110
                    )
                }
            }
        }
    }

    private func soundRow(_ title: String, key: WritableKeyPath<LauncherPreferences, String>) -> some View {
        let soundOptions: [(String, String)] = [("", model.text("无"))] + LauncherSounds.options.map { ($0.name, $0.name) }
        return SettingsFormRow(model.text(title)) {
            HStack(alignment: .center, spacing: 8) {
                SettingsMenuPicker(
                    title: model.text(title + "音效"),
                    selection: preference(key),
                    options: soundOptions,
                    accentColor: model.accentColor,
                    minWidth: 104,
                    maxWidth: 160
                )
                Button {
                    model.playSound(.preview(model.preferences[keyPath: key]))
                } label: {
                    HStack(alignment: .center, spacing: 4) {
                        Image(systemName: "play.fill").font(.system(size: 9.5))
                        Text(model.text("试听"))
                    }
                }
                .settingsButton(.secondary)
                .disabled(model.preferences[keyPath: key].isEmpty)
                .accessibilityLabel(model.text("试听" + title))
            }
        }
    }

    private func switchRow(_ title: String, key: WritableKeyPath<LauncherPreferences, Bool>) -> some View {
        HStack(alignment: .center, spacing: 16) {
            Text(model.text(title))
                .font(.system(size: 13))
                .fixedSize(horizontal: false, vertical: true)
            Spacer(minLength: 16)
            Toggle(model.text(title), isOn: preference(key))
                .labelsHidden()
                .toggleStyle(.switch)
                .accessibilityLabel(model.text(title))
                .fixedSize()
        }
        .frame(minHeight: 30)
        .id(title)
        .background {
            if highlightedSection == title {
                RoundedRectangle(cornerRadius: 8, style: .continuous)
                    .fill(model.accentColor.opacity(0.14))
            }
        }
    }

    private func preference<Value>(_ key: WritableKeyPath<LauncherPreferences, Value>) -> Binding<Value> {
        Binding(get: { model.preferences[keyPath: key] }, set: { value in model.updatePreferences { $0[keyPath: key] = value } })
    }

    private func note(_ text: String) -> some View {
        Text(model.text(text))
            .fixedSize(horizontal: false, vertical: true)
            .font(.system(size: 12))
            .foregroundStyle(.secondary)
            .lineSpacing(2)
            .frame(maxWidth: .infinity, alignment: .leading)
    }

    private func card<Content: View>(_ title: String, collapsible: Bool = false, icon: String,
                                     @ViewBuilder content: () -> Content) -> some View {
        SettingsGroup(title: title, icon: icon, model: model, highlighted: highlightedSection == title,
                      collapsible: collapsible, content: content())
    }
}

private struct ReleaseNoteCard: View {
    let entry: ReleaseNote
    @ObservedObject var model: LauncherModel
    @State private var detailsExpanded = false

    var body: some View {
        SettingsGroup(title: entry.title, icon: "sparkles", model: model, highlighted: false, content: VStack(alignment: .leading, spacing: 11) {
            Text(.init(entry.summary(language: model.preferences.language)))
                .font(.system(size: 13))
                .lineSpacing(2)
                .textSelection(.enabled)
                .frame(maxWidth: .infinity, alignment: .leading)
            SettingsDivider()
            DisclosureGroup(isExpanded: $detailsExpanded) {
                Text(.init(entry.developerDetails))
                    .font(.system(size: 12))
                    .lineSpacing(2)
                    .foregroundStyle(.secondary)
                    .textSelection(.enabled)
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .padding(.top, 8)
            } label: {
                Text(model.text("开发者详细记录（英文）"))
                    .font(.system(size: 12.5, weight: .medium))
                    .foregroundStyle(.secondary)
            }
        })
    }
}
