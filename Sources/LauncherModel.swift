import AppKit
import Foundation


enum ItemDropPosition: Sendable { case before, center, after }

@MainActor
final class PagePresentation: ObservableObject {
    enum Axis { case horizontal, vertical }
    @Published var axis: Axis = .horizontal
    @Published var offset: CGFloat = 0
    @Published var active = false
}

/// Isolates live drop-hint text from LauncherModel so fast drags never invalidate the app grid.
@MainActor
final class DragStatusPresentation: ObservableObject {
    @Published private(set) var hint: String?
    func setHint(_ value: String?) {
        if hint != value { hint = value }
    }
}

/// Drag destination changes invalidate only the tiles whose appearance actually changes.
enum TileDropIndicator: Equatable { case merge, before, after }

@MainActor final class TileDragFeedback: ObservableObject {
    @Published private(set) var indicator: TileDropIndicator?
    @Published private(set) var isPressed = false
    var isMergeTarget: Bool { indicator == .merge }
    func setIndicator(_ value: TileDropIndicator?) {
        if indicator != value { indicator = value }
    }
    func setPressed(_ value: Bool) {
        if isPressed != value { isPressed = value }
    }
}

@MainActor
final class LauncherModel: ObservableObject {
    @Published var isFullscreen = false {
        didSet { if oldValue != isFullscreen && !switchingDisplayMode { switchLayoutMode(from: oldValue) } }
    }
    private var switchingDisplayMode = false
    @Published var displayWidth: CGFloat = 960 {
        didSet { if oldValue != displayWidth { pageIndex = min(pageIndex, pageCount - 1); selectedIndex = min(selectedIndex, max(0, visibleItems.count - 1)) } }
    }
    // High-frequency input updates only the page strip, never the app grid or text field.
    let pageMotion = PagePresentation()
    var pageDragOffset: CGFloat {
        get { pageMotion.offset }
        set { if pageMotion.offset != newValue { pageMotion.offset = newValue } }
    }
    var pageTransitionActive: Bool {
        get { pageMotion.active }
        set { if pageMotion.active != newValue { pageMotion.active = newValue } }
    }
    @Published var horizontalRowCount = 3
    @Published var displayHeight: CGFloat = 660
    @Published var pageHeight: CGFloat = 400
    var pageWidth: CGFloat { max(1, displayWidth - 2 * LauncherGeometry.contentInset(fullscreen: isFullscreen)) }
    var pageExtent: CGFloat { pageMotion.axis == .vertical ? max(1, pageHeight) : pageWidth }
    var requestedColumns: Int { isFullscreen ? preferences.fullscreenGridColumns : preferences.compactGridColumns }
    /// Rows are ignored where the setting is hidden, so a stale value cannot affect other browsing styles.
    var requestedRows: Int { !preferences.usesGridRows ? 0 : isFullscreen ? preferences.fullscreenGridRows : preferences.compactGridRows }
    var customGridEnabled: Bool { requestedColumns != 0 || requestedRows != 0 }
    var columnCount: Int {
        if requestedColumns != 0 { return min(12, max(2, requestedColumns)) }
        let standard = LauncherGeometry.columnCount(displayWidth: displayWidth, fullscreen: isFullscreen)
        guard requestedRows == 0, preferences.automaticCategories, isContinuousScrolling,
              openFolderID == nil, !isSearching else { return standard }
        let count = containerItems.count
        guard count > 1 else { return standard }
        return min(standard, max(2, Int(ceil(sqrt(Double(count))))))
    }
    var tileWidth: CGFloat { max(1, (gridWidth - CGFloat(columnCount - 1) * LauncherGeometry.gridSpacing) / CGFloat(columnCount)) }
    var displayedIconSize: CGFloat { min(preferences.iconPoints(fullscreen: isFullscreen), max(24, tileWidth - 18)) }
    var displayPageCapacity: Int { customGridEnabled ? columnCount * max(1, requestedRows == 0 ? 3 : requestedRows) : LauncherLayout.pageSize }
    func fittedRows(height: CGFloat, tileHeight: CGFloat) -> Int {
        let fitting = max(1, Int((height + 2) / (tileHeight + LauncherGeometry.gridSpacing)))
        return min(fitting, requestedRows == 0 ? (isFullscreen ? 100 : 3) : requestedRows)
    }
    var rootDisplayPages: [[LayoutItem]] {
        let source = browsingLayout
        guard customGridEnabled else { return source.pages }
        let capacity = displayPageCapacity
        // Check the cache before flattening: this runs per frame during window resizing.
        if let cachedDisplayPages, cachedDisplayPages.capacity == capacity { return cachedDisplayPages.pages }
        let items = source.allItems
        let pages = items.isEmpty ? [[]] : stride(from: 0, to: items.count, by: capacity).map { Array(items[$0..<min(items.count, $0 + capacity)]) }
        cachedDisplayPages = (capacity, pages); return pages
    }
    var gridWidth: CGFloat { LauncherGeometry.gridWidth(displayWidth: displayWidth, fullscreen: isFullscreen) }
    var onResetWindowPosition: (() -> Void)?
    var onDisplayModeRequested: (() -> Void)?
    var onMinimize: (() -> Void)?
    @Published var query = "" {
        didSet {
            guard query != oldValue else { return }
            isSearching = !query.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
            inlineResult = isSearching ? InlineResult.parse(query) : nil
            commandSuggestions = inlineResult == nil && isSearching ? SystemCommand.suggestions(for: query) : []
            if !isSearching { searchCategory = nil }
            cachedContainerItems = nil
            filter()
        }
    }
    @Published private(set) var initialDiscoveryPending = true
    @Published private(set) var apps: [InstalledApp] = []
    @Published private(set) var searchCategory: AppCategory?
    private var searchCategoryCounts: [AppCategory: Int] = [:]
    private var categoriesByID: [String: AppCategory] = [:]
    var availableSearchCategories: [AppCategory] { AppCategory.allCases.filter { searchCategoryCounts[$0, default: 0] > 0 } }
    func count(for category: AppCategory) -> Int { searchCategoryCounts[category, default: 0] }
    func selectSearchCategory(_ category: AppCategory?) {
        guard searchCategory != category else { return }
        searchCategory = category; cachedContainerItems = nil; filter()
    }
    @Published private(set) var results: [InstalledApp] = [] { didSet { cachedContainerItems = nil } }
    @Published var keyboardSelectionActive = false
    @Published var commandModifierHeld = false
    @Published private(set) var keyboardNavigationGeneration = 0
    @Published private(set) var sphereNudgeGeneration = 0
    private(set) var sphereNudgeDelta: CGPoint = .zero
    func nudgeSphere(dx: CGFloat, dy: CGFloat) {
        sphereNudgeDelta = CGPoint(x: dx, y: dy)
        sphereNudgeGeneration &+= 1
    }
    private var freeFrames: [String: CGRect] = [:]
    @Published private(set) var canUndoOrganization = false
    @Published private(set) var canRedoOrganization = false
    private var organizationEditDepth = 0
    private var replayingOrganization = false
    private var undoStates: [OrganizationState] = []
    private var redoStates: [OrganizationState] = []
    var onNavigate: (() -> Void)?
    var onPageRequested: ((Int) -> Void)?
    @Published private(set) var selectedIndex = 0 { didSet { if oldValue != selectedIndex { onNavigate?() } } }
    @Published private(set) var layout: LauncherLayout { didSet { cachedContainerItems = nil; cachedBrowsingLayout = nil } }
    @Published private(set) var pageIndex = 0 { didSet { if oldValue != pageIndex { onNavigate?() } } }
    @Published private(set) var openFolderID: String? { didSet { cachedContainerItems = nil; selectedItemIDs = []; pageMotion.axis = navigationDirection == .vertical ? .vertical : .horizontal } }
    @Published var inspectingApp: InstalledApp?
    var onSystemCommand: ((SystemCommand) -> Void)?
    var onChooseUninstaller: (() -> Void)?
    var onAddScanFolder: (() -> Void)?
    var onTrashApplication: ((InstalledApp) -> Void)?
    private(set) var inlineResult: InlineResult?
    private(set) var commandSuggestions: [SystemCommand] = []
    func performInlineResult(_ result: InlineResult) {
        switch result {
        case .calculation(let value):
            NSPasteboard.general.clearContents(); NSPasteboard.general.setString(value, forType: .string)
            message = .notice("计算结果已拷贝。")
        case .command(let command): onSystemCommand?(command)
        }
    }
    func inspectSelection(hoveredAppID: String?) {
        guard draggingID == nil, !editing else { return }
        inspectingApp = (!keyboardSelectionActive ? hoveredAppID.flatMap { app(for: $0) } : nil) ?? selectedApp
    }
    @Published var message: LocalizedMessage? { didSet { scheduleMessageDismissal() } }
    private var messageDismissal: Task<Void, Never>?
    var noticeDuration: Duration = .seconds(4)
    private func scheduleMessageDismissal() {
        messageDismissal?.cancel(); messageDismissal = nil
        guard let message, message.presentation == .notice else { return }
        let delay = noticeDuration
        messageDismissal = Task { @MainActor [weak self] in
            do { try await Task.sleep(for: delay) } catch { return }
            guard let self, self.message == message, !self.importInProgress else { return }
            self.message = nil
        }
    }
    var lastSettingsCategory: String {
        get { preferencesStore.defaults.string(forKey: "aplo.lastSettingsCategory.v1") ?? "general" }
        set { preferencesStore.defaults.set(newValue, forKey: "aplo.lastSettingsCategory.v1") }
    }
    @Published var focusGeneration = 0
    @Published var shortcutAvailable = true
    @Published var f4ShortcutAvailable = true
    @Published var editing = false { didSet { if !editing { multiSelectionActive = false; selectedItemIDs = []; organizesExplicitly = false } } }
    /// True when organize mode was entered deliberately (Arrange menu, keyboard, context
    /// action). Dragging an icon also enables `editing` so drop targets work, but that
    /// path must not start the jiggle animation on every other icon.
    @Published private(set) var organizesExplicitly = false
    @Published var multiSelectionActive = false
    @Published private(set) var selectedItemIDs: Set<String> = []
    @Published var showingPageOrganizer = false
    var onSettingsVisibilityChanged: (() -> Void)?
    var onPreferencesChanged: ((PreferenceChanges) -> Void)?
    @Published private(set) var preferences: LauncherPreferences { didSet {
        cachedContainerItems = nil
        if oldValue.hiddenAppIDs != preferences.hiddenAppIDs || oldValue.automaticCategories != preferences.automaticCategories || oldValue.systemAppsLast != preferences.systemAppsLast { cachedBrowsingLayout = nil; cachedDisplayPages = nil }
    } }
    @Published var searchExpanded = false
    @Published var showingSettings = false {
        didSet { if oldValue != showingSettings { onSettingsVisibilityChanged?() } }
    }
    @Published var recordingShortcut = false
    @Published var renamingFolderID: String?
    @Published var folderNameDraft = ""
    @Published var draggingID: String? {
        didSet {
            if CommandLine.arguments.contains("--diagnostics") {
                FileHandle.standardError.write(Data(("[Aplo] drag source=\(draggingID ?? "none")\n").utf8))
            }
        }
    }
    private(set) var dropTargetID: String?
    let dragStatus = DragStatusPresentation()
    var dropHint: String? {
        get { dragStatus.hint }
        set { setDropTarget(newValue == nil ? nil : dropTargetID, hint: newValue) }
    }
    private var tileFeedback: [String: TileDragFeedback] = [:]
    func dragFeedback(for id: String) -> TileDragFeedback {
        if let feedback = tileFeedback[id] { return feedback }
        let feedback = TileDragFeedback()
        tileFeedback[id] = feedback
        return feedback
    }
    var onShortcutRequested: ((ShortcutBinding) -> Bool)?
    var onRecordingChanged: ((Bool) -> Void)?
    var onExport: (() -> Void)?
    var onRestore: (() -> Void)?
    var onLegacyImport: (() -> Void)?
    var onNativeImport: (() -> Void)?
    private let preferencesStore: PreferencesStore
    private var pendingPreferencesSave: Task<Void, Never>?
    private var preferencesDirty = false
    private let searchIndex = IntegratedSearch()
    private let sounds = LauncherSounds()
    func playSound(_ event: LauncherSounds.Event) {
        sounds.play(event, preferences: preferences)
    }
    private let catalog: AppCatalog
    var activeCatalog: AppCatalog { catalog.addingRoots(preferences.extraScanPaths) }
    var catalogRoots: [URL] { activeCatalog.roots }
    let store: LayoutStore
    private let iconProvider = IconProvider()
    func trimMemoryForBackground() {
        iconProvider.trimForBackground()
        pruneTileFeedback()
        NotificationCenter.default.post(name: .aploTrimBackgroundMemory, object: nil)
    }
    // Native scrolling owns the frame budget; no published changes per event.
    private var scrollBusyUntil: TimeInterval = 0
    func noteScrollInteraction() { scrollBusyUntil = ProcessInfo.processInfo.systemUptime + 0.15 }
    private var catalogRefresh: Task<Void, Never>?
    private var refreshGeneration: UInt64 = 0
    private var lastCompletedScan: TimeInterval?
    private var refreshInFlight = false
    private var hasTrustedInventory = false
    private var archivedUntrustedLayout = false
    private var completedRefreshGeneration: UInt64 = 0
    @Published var importInProgress = false
    var onCancelImport: (() -> Void)?
    var onRestoreHistory: ((URL) -> Void)?
    private var lookup: [String: InstalledApp] = [:]
    private var startupMessage: String?
    private var canWriteLayout = true
    /// Set after a synchronous write proves the layout file is writable; until then (and
    /// after any background failure) commits write synchronously so a failed save leaves
    /// the in-memory layout unchanged rather than silently diverging from disk.
    private var layoutWriteVerified = false
    private lazy var layoutWriter = LayoutWriter(store: store) { [weak self] error in
        Task { @MainActor in self?.layoutWriteFailed(error) }
    }
    private func layoutWriteFailed(_ error: Error) {
        layoutWriteVerified = false
        message = "无法保存布局：\(error.localizedDescription)"
    }
    /// Writes any coalesced layout change now. Call before reading the file or quitting.
    func flushLayoutWrites() { layoutWriter.flush() }
    private var categorizedLayout = LauncherLayout() { didSet { cachedContainerItems = nil; cachedBrowsingLayout = nil } }
    private var cachedBrowsingLayout: LauncherLayout? { didSet { cachedDisplayPages = nil } }
    private var cachedDisplayPages: (capacity: Int, pages: [[LayoutItem]])?
    private var cachedContainerItems: [LayoutItem]?

    init(catalog: AppCatalog = AppCatalog(includeSystemApplications: true), store: LayoutStore = .standard, defaults: UserDefaults = .standard) {
        preferencesStore = PreferencesStore(defaults: defaults)
        preferences = preferencesStore.load()
        self.catalog = catalog
        self.store = store
        do { layout = try store.load() ?? LauncherLayout() }
        catch {
            layout = LauncherLayout()
            do {
                _ = try store.archiveCurrent()
                startupMessage = "布局文件无法读取，原文件已保留到 Backups；暂时使用默认排列。"
            } catch {
                canWriteLayout = false
                startupMessage = "布局无法读取，且无法备份原文件。请先检查布局文件的访问权限。"
            }
        }
        layout.prepareDisplayMode(fullscreen: isFullscreen)
        pageMotion.axis = navigationDirection == .vertical ? .vertical : .horizontal
    }

    private func switchLayoutMode(from previousMode: Bool) {
        var updated = layout
        updated.prepareDisplayMode(fullscreen: isFullscreen)
        if !commit(updated, recordUndo: false) {
            switchingDisplayMode = true
            isFullscreen = previousMode
            switchingDisplayMode = false
            return
        }
        if editing { editing = false }
        endDrag()
        if openFolderID != nil { openFolderID = nil }
        if renamingFolderID != nil { renamingFolderID = nil }
        if !query.isEmpty { query = "" }
        if pageIndex != 0 { pageIndex = 0 }
        if selectedIndex != 0 { selectedIndex = 0 }
        focusGeneration += 1
        pageMotion.active = false; pageMotion.offset = 0
    }

    var visibleApplicationCount: Int { previewApplications.count }
    /// Settings previews must not reveal apps the user chose to hide.
    var previewApplications: [InstalledApp] { apps.filter { !preferences.hiddenAppIDs.contains($0.id) } }
    private(set) var isSearching = false
    var browsingLayout: LauncherLayout {
        if let cachedBrowsingLayout { return cachedBrowsingLayout }
        var visible = preferences.automaticCategories ? categorizedLayout : layout
        let hidden = preferences.hiddenAppIDs
        if !hidden.isEmpty {
            visible.pages = visible.pages.map { page in page.compactMap { item in
                if item.kind == .app { return item.appID.map { hidden.contains($0) } == true ? nil : item }
                var folder = item; folder.children.removeAll { hidden.contains($0) }
                return folder.children.isEmpty ? nil : folder
            } }.filter { !$0.isEmpty }
        }
        if preferences.systemAppsLast {
            // Display-only partition: downloaded apps fill the leading pages, system apps trail.
            visible.pages = Self.systemLastDisplayPages(visible.pages, appsByID: lookup)
        }
        if visible.pages.isEmpty { visible.pages = [[]] }
        cachedBrowsingLayout = visible
        return visible
    }
    @Published private(set) var recentLaunchIDs: [String]?
    private var recentIDs: [String] {
        recentLaunchIDs ?? preferencesStore.defaults.stringArray(forKey: "aplo.recentLaunchIDs.v1") ?? []
    }
    var recentApplications: [InstalledApp] {
        return recentIDs.lazy.filter { !self.preferences.hiddenAppIDs.contains($0) }.compactMap { self.lookup[$0] }.prefix(columnCount).map { $0 }
    }
    func recordRecentLaunch(_ id: String) {
        let updated = Array(([id] + recentIDs.filter { $0 != id }).prefix(24))
        guard updated != recentIDs else { return }
        preferencesStore.defaults.set(updated, forKey: "aplo.recentLaunchIDs.v1")
        recentLaunchIDs = updated
    }
    func removeRecentLaunch(_ id: String) {
        let updated = recentIDs.filter { $0 != id }
        guard updated != recentIDs else { return }
        preferencesStore.defaults.set(updated, forKey: "aplo.recentLaunchIDs.v1")
        recentLaunchIDs = updated
    }
    func clearRecentLaunches() {
        guard !recentIDs.isEmpty else { return }
        preferencesStore.defaults.removeObject(forKey: "aplo.recentLaunchIDs.v1")
        recentLaunchIDs = []
        if showingSettings { message = .notice("最近使用记录已清空。") }
    }
    func isSystemItem(_ item: LayoutItem) -> Bool {
        if let id = item.appID { return lookup[id]?.isSystemApplication == true }
        return !item.children.isEmpty && item.children.allSatisfy { lookup[$0]?.isSystemApplication == true }
    }
    var openFolder: LayoutItem? {
        guard let openFolderID else { return nil }
        return browsingLayout.pages.lazy.flatMap { $0 }.first { $0.kind == .folder && $0.id == openFolderID }
    }
    var containerItems: [LayoutItem] {
        if let cachedContainerItems { return cachedContainerItems }
        let items: [LayoutItem]
        if isSearching { items = results.map { .app($0.id) } }
        else {
            let source = openFolder.map { $0.children.map { LayoutItem.app($0) } } ?? browsingLayout.allItems
            items = (isContinuousScrolling || isSphereBrowsing) && preferences.systemAppsLast ? AppClassifier.systemLast(source, appsByID: lookup) : source
        }
        cachedContainerItems = items
        return items
    }

    /// Display-only page partition used when 系统应用排在最后 is enabled in paged mode:
    /// downloaded items fill the leading pages, system items trail, folders keep their members.
    private static func systemLastDisplayPages(_ pages: [[LayoutItem]], appsByID: [String: InstalledApp]) -> [[LayoutItem]] {
        let items = pages.flatMap { $0 }
        let isSystem: (LayoutItem) -> Bool = { item in
            if let id = item.appID { return appsByID[id]?.isSystemApplication == true }
            return !item.children.isEmpty && item.children.allSatisfy { appsByID[$0]?.isSystemApplication == true }
        }
        // Nothing to partition: keep the stored pages untouched.
        guard items.contains(where: isSystem), items.contains(where: { !isSystem($0) }) else { return pages }
        let ordered = AppClassifier.systemLast(items, appsByID: appsByID)
        let repaginated = stride(from: 0, to: ordered.count, by: max(1, LauncherLayout.pageSize)).map {
            Array(ordered[$0..<min(ordered.count, $0 + LauncherLayout.pageSize)])
        }
        return repaginated.isEmpty ? [[]] : repaginated
    }
    var pageCount: Int {
        if !isSearching && openFolder == nil { return max(1, rootDisplayPages.count) }
        return max(1, (containerItems.count + displayPageCapacity - 1) / displayPageCapacity)
    }
    var navigationDirection: LauncherPagingDirection {
        // Folders follow the main view; the globe has no folder equivalent, so they scroll vertically.
        if openFolderID != nil && effectiveNavigationStyle == .sphere { return .vertical }
        return preferences.pagingDirection
    }
    var isContinuousScrolling: Bool {
        // Folders and search results scroll like the main view, including under free placement.
        if openFolderID != nil && effectiveNavigationStyle == .sphere { return true }
        return effectiveNavigationStyle == .continuous
    }
    var isSphereBrowsing: Bool {
        openFolderID == nil && !isSearching && !usesFreePlacement && !editing && preferences.navigationStyle == .sphere
    }
    var visibleItems: [LayoutItem] { (isContinuousScrolling || isSphereBrowsing) ? containerItems : items(onPage: pageIndex) }
    func items(onPage page: Int) -> [LayoutItem] {
        guard page >= 0 else { return [] }
        if !isSearching && openFolder == nil {
            let pages = rootDisplayPages
            return pages.indices.contains(page) ? pages[page] : []
        }
        let items = containerItems
        let capacity = displayPageCapacity
        guard !items.isEmpty, page <= (items.count - 1) / capacity else { return [] }
        let start = page * capacity
        return Array(items[start..<(start + min(capacity, items.count - start))])
    }
    var selectedItem: LayoutItem? {
        let items = visibleItems
        return items.indices.contains(selectedIndex) ? items[selectedIndex] : nil
    }
    var selectedApp: InstalledApp? { selectedItem?.appID.flatMap { lookup[$0] } }
    var canBeginIconDrag: Bool { !preferences.automaticCategories && !isSearching && !showingSettings && !usesFreePlacement && !importInProgress }
    func beginInteractiveDrag(_ id: String) {
        guard canBeginIconDrag else { return }
        editing = true
        draggingID = id
    }
    var canOrganize: Bool { !importInProgress && !preferences.automaticCategories && editing && !isSearching && !showingSettings }
    var shortcutDisplayName: String { layout.shortcut.localizedDisplayName(language: preferences.language) }
    var shortcutLabel: String { shortcutAvailable ? shortcutDisplayName : text("菜单栏打开") }
    var dropDescription: String { if usesFreePlacement { return "拖动图标自由放置 · 整理菜单可返回网格" }; return dropHint ?? (openFolder == nil ? "拖到图标中心分组，边缘排序" : "拖放排序 · 右键可移出文件夹") }

    func updatePreferences(_ change: (inout LauncherPreferences) -> Void) {
        var updated = preferences
        change(&updated)
        if updated.pinToDesktop && !preferences.pinToDesktop { updated.dismissStyle = .escapeOnly }
        guard updated != preferences else { return }
        let organizationChanged = updated.hiddenAppIDs != preferences.hiddenAppIDs || updated.arrangement != preferences.arrangement || updated.compactArrangement != preferences.compactArrangement || updated.automaticCategories != preferences.automaticCategories
        let previousOrganization = organizationChanged ? organizationState : nil
        let hiddenChanged = updated.hiddenAppIDs != preferences.hiddenAppIDs
        let changes = PreferenceChanges(from: preferences, to: updated)
        let navigationChanged = changes.contains(.navigation)
        let orderingChanged = updated.systemAppsLast != preferences.systemAppsLast
        let categoryChanged = updated.automaticCategories != preferences.automaticCategories
        let languageChanged = updated.language != preferences.language
        preferences = updated
        preferencesDirty = true
        pendingPreferencesSave?.cancel()
        if changes.contains(.deferredSave) {
            pendingPreferencesSave = Task { @MainActor [weak self] in
                do { try await Task.sleep(for: .milliseconds(200)) } catch { return }
                self?.flushPreferences()
            }
        } else { flushPreferences() }
        if navigationChanged || orderingChanged {
            if pageIndex != 0 { pageIndex = 0 }
            if selectedIndex != 0 { selectedIndex = 0 }
        }
        if hiddenChanged {
            if openFolderID != nil && openFolder == nil { openFolderID = nil }
            filter()
        }
        if categoryChanged {
            if openFolderID != nil { openFolderID = nil }
            if renamingFolderID != nil { renamingFolderID = nil }
            if !folderNameDraft.isEmpty { folderNameDraft = "" }
            if editing { editing = false }
            if !query.isEmpty { query = "" }
            focusGeneration += 1
        }
        if let previousOrganization { recordOrganizationEdit(previousOrganization) }
        onPreferencesChanged?(changes)
        if languageChanged || changes.contains(.catalog) { requestRefresh(resetSearch: false) }
    }

    func flushPreferences() {
        pendingPreferencesSave?.cancel(); pendingPreferencesSave = nil
        guard preferencesDirty else { return }
        preferencesStore.save(preferences); preferencesDirty = false
    }

    func text(_ source: String) -> String { AppStrings.text(source, language: preferences.language) }
    func app(for id: String) -> InstalledApp? { lookup[id] }
    /// A cheap, allocation-free identity for the icon's current cached bitmap. Uses the
    /// cache-hit path only: it never schedules raster jobs or registers waiters, so
    /// SwiftUI diffing can call it on every tile without side effects.
    func cachedIconIdentity(for app: InstalledApp) -> ObjectIdentifier {
        iconProvider.cachedIdentity(path: app.url.path)
    }
    func name(for item: LayoutItem) -> String {
        item.kind == .folder ? (item.id.hasPrefix("category:") ? text(item.title ?? "文件夹") : item.title ?? "文件夹") : item.appID.flatMap { lookup[$0]?.name }.map { preferences.language.usesTraditionalChinese ? text($0) : $0 } ?? text("应用")
    }
    private var iconPixelSize: Int {
        IconRaster.pixelSize(points: preferences.iconPoints(fullscreen: isFullscreen), scale: iconProvider.backingScale)
    }
    private var previewIconPixelSize: Int {
        // Folder 3x3 thumbnails render at ~0.23x icon size; 64–96 px stays crisp on Retina
        // while cutting idle folder-preview bitmap RAM by up to 16x.
        let target = Int(ceil(displayedIconSize * 0.28 * iconProvider.backingScale / 32)) * 32
        return min(iconPixelSize, max(64, target))
    }
    func updateBackingScale(_ scale: CGFloat) {
        if iconProvider.updateBackingScale(scale) {
            for feedback in tileFeedback.values { feedback.objectWillChange.send() }
            objectWillChange.send()
        }
    }
    func icon(for app: InstalledApp, notifying feedback: TileDragFeedback? = nil, prewarm: Bool = false) -> NSImage {
        iconProvider.icon(path: app.url.path, pixelSize: iconPixelSize, notifying: feedback, prewarm: prewarm)
    }
    func icon(for app: InstalledApp, preferredPixels: Int, notifying feedback: TileDragFeedback? = nil) -> NSImage {
        let clamped = min(iconPixelSize, max(64, preferredPixels))
        return iconProvider.icon(path: app.url.path, pixelSize: clamped, notifying: feedback, prewarm: false)
    }
    func previewIcon(for app: InstalledApp, notifying feedback: TileDragFeedback? = nil) -> NSImage {
        iconProvider.previewIcon(path: app.url.path, pixelSize: previewIconPixelSize, notifying: feedback)
    }

    /// Synchronous entry retained for deterministic imports/tests. UI presentation uses requestRefresh.
    private var applicationNamingLanguages: [String]? {
        preferences.language == .system ? nil : [preferences.language.localeIdentifier]
    }
    func refresh(resetSearch: Bool = true) {
        refreshGeneration &+= 1
        catalogRefresh?.cancel()
        applySnapshot(activeCatalog.snapshot(preferredLanguages: applicationNamingLanguages), resetSearch: resetSearch)
        completedRefreshGeneration = refreshGeneration
        refreshInFlight = false; lastCompletedScan = ProcessInfo.processInfo.systemUptime
    }
    @discardableResult
    func requestRefresh(resetSearch: Bool = true, minimumInterval: TimeInterval = 0) -> Bool {
        if resetSearch { resetBrowsingState() }
        if minimumInterval > 0 {
            if refreshInFlight { return false }
            if hasTrustedInventory, let lastCompletedScan, ProcessInfo.processInfo.systemUptime - lastCompletedScan < minimumInterval { return false }
        }
        refreshGeneration &+= 1
        refreshInFlight = true
        let generation = refreshGeneration
        catalogRefresh?.cancel()
        let catalog = activeCatalog
        let namingLanguages = applicationNamingLanguages
        let previousApps = apps
        let previousEntries = searchIndex.entries
        let scan = Task.detached(priority: .userInitiated) {
            let snapshot = catalog.snapshot(preferredLanguages: namingLanguages)
            let inventory = snapshot.inventory(retaining: previousApps)
            let prepared = inventory == previousApps ? nil : IntegratedSearch.prepare(inventory, reusing: previousEntries)
            return (snapshot, prepared)
        }
        catalogRefresh = Task { @MainActor [weak self] in
            let (snapshot, preparedIndex) = await withTaskCancellationHandler(operation: { await scan.value }, onCancel: { scan.cancel() })
            guard !Task.isCancelled, let self, self.refreshGeneration == generation else { return }
            // A completed scan must not replace drag sources or rebuild an animating page.
            while true {
                let scrollDelay = self.scrollBusyUntil - ProcessInfo.processInfo.systemUptime
                let animationDelay = self.draggingID != nil || self.pageTransitionActive ? 0.016 : 0
                let delay = max(scrollDelay, animationDelay)
                guard delay > 0 else { break }
                try? await Task.sleep(for: .seconds(delay))
                guard !Task.isCancelled, self.refreshGeneration == generation else { return }
            }
            self.applySnapshot(snapshot, resetSearch: false, preparedIndex: preparedIndex)
            self.completedRefreshGeneration = generation
            self.refreshInFlight = false
            self.lastCompletedScan = ProcessInfo.processInfo.systemUptime
        }
        return true
    }
    func waitForCatalogRefresh() async { await catalogRefresh?.value }
    private func resetBrowsingState() {
        if keyboardSelectionActive { keyboardSelectionActive = false }
        if searchExpanded { searchExpanded = false }
        if openFolderID != nil { openFolderID = nil }
        if renamingFolderID != nil { renamingFolderID = nil }
        if editing { editing = false }
        if showingSettings { showingSettings = false }
        if !query.isEmpty { query = "" }
        focusGeneration += 1
    }
    private func applySnapshot(_ snapshot: CatalogSnapshot, resetSearch: Bool, preparedIndex: PreparedSearchIndex? = nil) {
        if initialDiscoveryPending { initialDiscoveryPending = false }
        if snapshot.isComplete { archivedUntrustedLayout = false }
        hasTrustedInventory = snapshot.isComplete
        let inventory = snapshot.inventory(retaining: apps)
        if !snapshot.isComplete {
            let warning: LocalizedMessage = "部分应用暂时无法读取，已保留原布局；请稍后刷新重试。"
            if message != warning { message = warning }
        }
        let inventoryChanged = apps != inventory
        if inventoryChanged {
            clearOrganizationHistory()
            apps = inventory
            categorizedLayout = AppClassifier.layout(for: apps)
            // Keep the first entry rather than trapping if two catalog entries ever share an ID.
            categoriesByID = Dictionary(apps.map { ($0.id, AppClassifier.category(for: $0)) }, uniquingKeysWith: { first, _ in first })
            if let preparedIndex { searchIndex.install(preparedIndex) }
            else { searchIndex.update(apps) }
            lookup = Dictionary(apps.map { ($0.id, $0) }, uniquingKeysWith: { first, _ in first })
            iconProvider.resize(forApplicationCount: apps.count)
            cachedContainerItems = nil
        }
        if iconProvider.apply(versions: snapshot.iconVersions) {
            for feedback in tileFeedback.values { feedback.objectWillChange.send() }
            // Same-path application updates still invalidate visible native icon identities.
            if !inventoryChanged { objectWillChange.send() }

        }
        var updated = layout
        updated.reconcile(with: apps.map(\.id), preservingMissing: !hasTrustedInventory)
        if updated != layout || (!layoutWriter.hasPendingWrite && !FileManager.default.fileExists(atPath: store.url.path)) {
            _ = commit(updated, recordUndo: false)
        }
        if openFolderID != nil && openFolder == nil { openFolderID = nil }
        if resetSearch { resetBrowsingState() }
        else if inventoryChanged { filter() }
        if let startupMessage { message = LocalizedMessage(startupMessage); self.startupMessage = nil }
        pruneTileFeedback()
    }

    private func pruneTileFeedback() {
        let other = layout.otherDisplayLayout?.pages.flatMap { $0 }.map(\.id) ?? []
        let valid = Set(layout.allItems.map(\.id) + other + categorizedLayout.allItems.map(\.id) + apps.map { "app:" + $0.id })
        tileFeedback = tileFeedback.filter { valid.contains($0.key) || $0.key == draggingID }
        iconProvider.pruneWaiters()
    }

    private func filter() {
        let matches = searchIndex.matching(apps.filter { !preferences.hiddenAppIDs.contains($0.id) }, query: query)
        searchCategoryCounts = [:]
        for app in matches { searchCategoryCounts[categoriesByID[app.id] ?? .other, default: 0] += 1 }
        let nextResults = searchCategory.map { category in matches.filter { categoriesByID[$0.id] == category } } ?? matches
        if results != nextResults { results = nextResults }
        if pageIndex != 0 { pageIndex = 0 }
        if selectedIndex != 0 { selectedIndex = 0 }
        if draggingID != nil { draggingID = nil }
        clearDropTarget()
    }

    func select(_ index: Int) {
        if keyboardSelectionActive { keyboardSelectionActive = false }
        if visibleItems.indices.contains(index), selectedIndex != index { selectedIndex = index }
    }
    func moveSelection(by offset: Int) {
        guard !containerItems.isEmpty else { return }
        keyboardSelectionActive = true
        defer { keyboardNavigationGeneration &+= 1 }
        if usesFreePlacement, abs(offset) == 1 || abs(offset) == columnCount {
            let frames = containerItems.map { freeFrames[$0.id] ?? .zero }
            let direction = abs(offset) == 1 ? CGPoint(x: offset > 0 ? 1 : -1, y: 0) : CGPoint(x: 0, y: offset > 0 ? 1 : -1)
            selectedIndex = SpatialNavigation.neighbor(from: selectedIndex, frames: frames, direction: direction)
            return
        }
        if isContinuousScrolling {
            if navigationDirection == .horizontal && (abs(offset) == 1 || abs(offset) == columnCount) {
                selectedIndex = LauncherGeometry.horizontalNeighbor(index: selectedIndex, offset: offset, itemCount: containerItems.count, rows: horizontalRowCount, columns: columnCount)
            } else { selectedIndex = min(max(0, selectedIndex + offset), containerItems.count - 1) }
            return
        }
        if !isSearching && openFolder == nil {
            let before = rootDisplayPages.prefix(pageIndex).reduce(0) { $0 + $1.count }
            var target = min(max(before + selectedIndex + offset, 0), containerItems.count - 1)
            for (index, page) in rootDisplayPages.enumerated() {
                if target < page.count { pageIndex = index; selectedIndex = target; return }
                target -= page.count
            }
        } else {
            let target = min(max(pageIndex * displayPageCapacity + selectedIndex + offset, 0), containerItems.count - 1)
            pageIndex = target / displayPageCapacity
            selectedIndex = target % displayPageCapacity
        }
    }
    func requestPage(_ page: Int) {
        let target = min(max(0, page), pageCount - 1)
        if let onPageRequested { onPageRequested(target) }
        else { goToPage(target) }
    }
    func changePage(by delta: Int) {
        if isContinuousScrolling { moveSelection(by: delta * displayPageCapacity) }
        else { requestPage(pageIndex + delta) }
    }
    func goToPage(_ page: Int) {
        let clamped = min(max(page, 0), pageCount - 1)
        if pageIndex != clamped { pageIndex = clamped }
        if selectedIndex != 0 { selectedIndex = 0 }
    }
    func open(_ folder: LayoutItem) {
        guard folder.kind == .folder else { return }
        if openFolderID != folder.id { openFolderID = folder.id }
        if !query.isEmpty { query = "" }
        focusGeneration += 1
    }
    func closeFolder() {
        if renamingFolderID != nil { renamingFolderID = nil }
        if openFolderID != nil { openFolderID = nil }
        if !query.isEmpty { query = "" }
        focusGeneration += 1
    }
    var activeArrangement: LauncherArrangement { isFullscreen ? preferences.arrangement : preferences.compactArrangement ?? .grid }
    var usesFreePlacement: Bool { openFolderID == nil && activeArrangement == .free && !preferences.automaticCategories && !isSearching }
    /// Free placement always scrolls continuously, whatever browsing style is saved.
    var freePlacementOverridesBrowsing: Bool { activeArrangement == .free && !preferences.automaticCategories }
    var effectiveNavigationStyle: LauncherNavigationStyle { freePlacementOverridesBrowsing ? .continuous : preferences.navigationStyle }
    /// Paging and the globe cannot show freely placed icons, so choosing one returns the
    /// current window mode to the grid. Saved free positions stay in the layout.
    func chooseNavigationStyle(_ style: LauncherNavigationStyle) {
        let leavesFreePlacement = style != .continuous && freePlacementOverridesBrowsing
        updatePreferences {
            $0.navigationStyle = style
            if leavesFreePlacement {
                if isFullscreen { $0.arrangement = .grid } else { $0.compactArrangement = .grid }
            }
        }
        if leavesFreePlacement { message = .notice("已切回网格排列，自由放置的位置仍会保留。") }
    }
    func chooseArrangement(_ arrangement: LauncherArrangement) {
        updatePreferences {
            if isFullscreen { $0.arrangement = arrangement } else { $0.compactArrangement = arrangement }
            $0.automaticCategories = false
        }
        if !showingSettings { beginEditing() }
    }
    func freePositionKey(_ id: String) -> String {
        (openFolderID ?? "root") + ":" + preferences.pagingDirection.rawValue + ":" + id
    }
    func setFreePosition(_ id: String, x: Double, y: Double) {
        guard !importInProgress, x.isFinite, y.isFinite else { return }
        var updated = layout
        if updated.freePositions == nil { updated.freePositions = [:] }
        updated.freePositions?[freePositionKey(id)] = FreeIconPosition(x: min(1, max(0, x)), y: min(1, max(0, y)))
        _ = commit(updated)
    }
    /// Shared transaction for menu-driven reordering: back up, transform the open folder or
    /// the whole root layout, then commit as a single undoable organization edit.
    private func performLayoutReorder(failureMessage: LocalizedMessage, _ transform: (inout LauncherLayout) -> Void) {
        withOrganizationEdit {
            do { flushLayoutWrites(); _ = try store.archiveCurrent() }
            catch { message = failureMessage; return }
            var updated = layout
            transform(&updated)
            guard commit(updated) else { return }
            updatePreferences {
                if isFullscreen { $0.arrangement = .grid } else { $0.compactArrangement = .grid }
                $0.automaticCategories = false
            }
            pageIndex = 0; selectedIndex = 0
        }
    }

    /// Folder children are plain app IDs, so sort by the localized name the user actually sees.
    /// Shared localized ordering for menu-driven sorts of folder children and root items.
    private func childNameOrder(_ lhs: String, _ rhs: String) -> Bool {
        childName(lhs).localizedStandardCompare(childName(rhs)) == .orderedAscending
    }
    private func itemNameOrder(_ lhs: LayoutItem, _ rhs: LayoutItem) -> Bool {
        name(for: lhs).localizedStandardCompare(name(for: rhs)) == .orderedAscending
    }
    private func childName(_ appID: String) -> String {
        (lookup[appID]?.name).map { preferences.language.usesTraditionalChinese ? text($0) : $0 } ?? text("应用")
    }

    private func repaginate(_ items: [LayoutItem]) -> [[LayoutItem]] {
        let pages = stride(from: 0, to: items.count, by: LauncherLayout.pageSize).map { Array(items[$0..<min($0 + LauncherLayout.pageSize, items.count)]) }
        return pages.isEmpty ? [[]] : pages
    }

    func shuffleLayout() {
        performLayoutReorder(failureMessage: "无法备份布局，未打乱排列。") { updated in
            if let folderID = openFolderID, layout.folders.contains(where: { $0.id == folderID }) {
                updated.mutateFolder(folderID) { $0.children.shuffle() }
            } else {
                updated.pages = repaginate(updated.allItems.shuffled())
            }
        }
    }
    func organizeDownloadedFirst() {
        performLayoutReorder(failureMessage: "无法备份布局，未调整排列。") { updated in
            if let folderID = openFolderID, layout.folders.contains(where: { $0.id == folderID }) {
                updated.mutateFolder(folderID) { folder in
                    let downloaded = folder.children.filter { self.lookup[$0]?.isSystemApplication != true }.sorted(by: self.childNameOrder)
                    let system = folder.children.filter { self.lookup[$0]?.isSystemApplication == true }.sorted(by: self.childNameOrder)
                    folder.children = downloaded + system
                }
            } else {
                let items = updated.allItems
                let downloaded = items.filter { !self.isSystemItem($0) }.sorted(by: self.itemNameOrder)
                let system = items.filter { self.isSystemItem($0) }.sorted(by: self.itemNameOrder)
                updated.pages = self.repaginate(downloaded + system)
            }
        }
    }
    func sortByName() {
        performLayoutReorder(failureMessage: "无法备份布局，未调整排列。") { updated in
            if let folderID = openFolderID, layout.folders.contains(where: { $0.id == folderID }) {
                updated.mutateFolder(folderID) { $0.children.sort(by: self.childNameOrder) }
            } else {
                let items = updated.allItems.sorted(by: self.itemNameOrder)
                updated.pages = self.repaginate(items)
            }
        }
    }
    func convertCategoriesToManualLayout() {
        guard !importInProgress else { return }
        guard hasTrustedInventory else {
            message = "应用扫描尚未完成或部分应用暂时无法读取，布局未改变。请稍后刷新重试。"
            return
        }
        let groups = Dictionary(grouping: apps, by: AppClassifier.category)
        let manualFolders = AppCategory.allCases.compactMap { category -> LayoutItem? in
            guard let members = groups[category], !members.isEmpty else { return nil }
            return LayoutItem.folder(text(category.title), children: members.map(\.id))
        }
        guard !manualFolders.isEmpty else { return }
        performLayoutReorder(failureMessage: "无法备份布局，未调整排列。") { updated in
            updated.pages = self.repaginate(manualFolders)
        }
        message = .notice("已转为手动文件夹布局，可直接拖动微调；按 ⌘Z 可撤销。")
    }
    /// Enter organize mode on purpose. Only this path may start the edit jiggle.
    func beginEditing() {
        editing = true
        organizesExplicitly = true
    }
    func toggleEditing() {
        guard !preferences.automaticCategories else { openSettings(); return }
        if editing { editing = false } else { beginEditing() }
        if isSearching { query = "" }
        if draggingID != nil { draggingID = nil }
        clearDropTarget()
    }

    func beginRename(_ folder: LayoutItem) {
        open(folder)
        folderNameDraft = folder.title ?? ""
        renamingFolderID = folder.id
    }
    func finishRename(cancel: Bool = false) {
        guard let id = renamingFolderID else { return }
        if !cancel {
            let title = folderNameDraft.trimmingCharacters(in: .whitespacesAndNewlines)
            guard !title.isEmpty else { message = "文件夹名称不能为空。"; return }
            var updated = layout
            updated.mutateFolder(id) { $0.title = String(title.prefix(40)) }
            guard commit(updated) else { return }
        }
        renamingFolderID = nil
        focusGeneration += 1
    }

    func createFolder(containing appID: String) {
        var updated = layout
        guard let page = updated.pages.firstIndex(where: { $0.contains { $0.appID == appID && $0.kind == .app } }),
              let index = updated.pages[page].firstIndex(where: { $0.appID == appID && $0.kind == .app }) else { return }
        let folder = LayoutItem.folder(children: [appID])
        updated.pages[page][index] = folder
        // Move both directional coordinates with the replacement, leaving all other icons alone.
        if let positions = updated.freePositions {
            for (key, value) in positions where key.hasPrefix("root:") && key.hasSuffix(":app:" + appID) {
                updated.freePositions?[String(key.dropLast(("app:" + appID).count)) + folder.id] = value
                updated.freePositions?.removeValue(forKey: key)
            }
        }
        guard commit(updated) else { return }
        beginEditing()
        beginRename(folder)
    }
    func dissolve(_ folderID: String) {
        var updated = layout
        guard let (page, index) = updated.folderLocation(folderID) else { return }
        let children = updated.pages[page][index].children
        updated.pages[page].replaceSubrange(index...index, with: children.map { .app($0) })
        if commitReconciled(updated), openFolderID == folderID { closeFolder() }
    }
    func moveApp(_ appID: String, toFolder folderID: String?) {
        var updated = layout
        guard let node = updated.remove("app:" + appID) else { return }
        if let folderID {
            guard updated.mutateFolder(folderID, { $0.children.append(appID) }) else { return }
        } else {
            if updated.pages.isEmpty { updated.pages = [[]] }
            updated.pages[updated.pages.count - 1].append(node)
        }
        _ = commitReconciled(updated)
    }

    func drop(_ sourceID: String, onto targetID: String, position: ItemDropPosition) {
        // Every exit, including an unmatched target, must clear drag state; a stale
        // draggingID would also postpone catalog refreshes indefinitely.
        defer { endDrag() }
        guard sourceID != targetID, canOrganize else { return }
        if multiSelectionActive && selectedItemIDs.contains(sourceID) && selectedItemIDs.count > 1 {
            dropSelection(onto: targetID, position: position); return
        }
        var updated = layout
        guard let source = updated.remove(sourceID) else { return }
        if let folderID = openFolderID {
            guard let appID = source.appID else { return }
            guard let (page, index) = updated.folderLocation(folderID),
                  let target = updated.pages[page][index].children.firstIndex(where: { "app:" + $0 == targetID }) else { return }
            updated.pages[page][index].children.insert(appID, at: target + (position == .after ? 1 : 0))
            _ = commitReconciled(updated)
            return
        }
        for page in updated.pages.indices {
            guard let index = updated.pages[page].firstIndex(where: { $0.id == targetID }) else { continue }
            let target = updated.pages[page][index]
            if position == .center && target.kind == .folder {
                if source.kind == .app {
                    guard let appID = source.appID else { endDrag(); return }
                    updated.pages[page][index].children.append(appID)
                } else { updated.pages[page][index].children += source.children }
            } else if position == .center && source.kind == .app && target.kind == .app {
                guard let targetID = target.appID, let sourceID = source.appID else { endDrag(); return }
                updated.pages[page][index] = .folder(children: [targetID, sourceID])
            } else {
                updated.pages[page].insert(source, at: index + (position == .after ? 1 : 0))
            }
            _ = commitReconciled(updated)
            endDrag()
            return
        }
    }
    func drop(_ sourceID: String, toPage requestedPage: Int) {
        defer { endDrag() }
        guard canOrganize, requestedPage >= 0 else { return }
        if multiSelectionActive && selectedItemIDs.contains(sourceID) && selectedItemIDs.count > 1 {
            moveSelection(toPage: requestedPage); return
        }
        if customGridEnabled {
            guard rootDisplayPages.indices.contains(requestedPage),
                  let anchor = rootDisplayPages[requestedPage].last(where: { $0.id != sourceID }) else { endDrag(); return }
            var updated = layout
            guard let source = updated.remove(sourceID) else { endDrag(); return }
            for page in updated.pages.indices {
                if let index = updated.pages[page].firstIndex(where: { $0.id == anchor.id }) {
                    updated.pages[page].insert(source, at: index + 1)
                    if commitReconciled(updated) { goToPage(requestedPage) }
                    endDrag(); return
                }
            }
            endDrag(); return
        }
        guard requestedPage <= layout.pages.count else { return }
        var updated = layout
        guard let source = updated.remove(sourceID) else { return }
        if requestedPage == updated.pages.count { updated.pages.append([]) }
        updated.pages[requestedPage].append(source)
        if commitReconciled(updated) { goToPage(min(requestedPage, pageCount - 1)) }
        endDrag()
    }
    private func setDropTarget(_ id: String?, hint: String?, indicator: TileDropIndicator? = nil) {
        guard dropTargetID != id || dragStatus.hint != hint || id.flatMap({ tileFeedback[$0]?.indicator }) != indicator else { return }
        let previous = dropTargetID
        dropTargetID = id
        dragStatus.setHint(hint)
        if let previous, previous != id { tileFeedback[previous]?.setIndicator(nil) }
        if let id { dragFeedback(for: id).setIndicator(indicator) }
    }
    func updateDropTarget(_ id: String, hint: String, indicator: TileDropIndicator) { setDropTarget(id, hint: hint, indicator: indicator) }
    func clearDropTarget(_ expectedID: String? = nil) {
        guard expectedID == nil || dropTargetID == expectedID else { return }
        setDropTarget(nil, hint: nil)
    }
    func endDrag() {
        clearDropTarget()
        if draggingID != nil { draggingID = nil }
    }

    func openSettings() {
        finishRename()
        guard renamingFolderID == nil else { return }
        if editing { editing = false }
        endDrag()
        if !showingSettings { showingSettings = true }
    }
    func closeSettings() {
        if recordingShortcut { cancelRecording() }
        showingSettings = false
        focusGeneration += 1
    }
    func beginRecording() { recordingShortcut = true; onRecordingChanged?(true) }
    func cancelRecording() { recordingShortcut = false; onRecordingChanged?(false) }
    func acceptShortcut(_ shortcut: ShortcutBinding) {
        recordingShortcut = false
        _ = onShortcutRequested?(shortcut)
    }
    func saveShortcut(_ shortcut: ShortcutBinding) -> Bool {
        var updated = layout
        updated.shortcut = shortcut
        return commit(updated, recordUndo: false)
    }
    func resetShortcut() { _ = onShortcutRequested?(.standard) }

    func backupData() throws -> Data {
        var backup = layout
        backup.backupPresentation = BackupPresentation(hiddenAppIDs: preferences.hiddenAppIDs, fullscreen: preferences.arrangement, compact: preferences.compactArrangement ?? .grid)
        return try LayoutStore.encode(backup)
    }
    func ensureInventoryForImport() async throws {
        // Import matching must not use the panel-open throttle's stale inventory.
        requestRefresh(resetSearch: false)
        while completedRefreshGeneration < refreshGeneration {
            try await Task.sleep(for: .milliseconds(20))
        }
        try Task.checkCancellation()
        guard hasTrustedInventory else { throw LayoutError.inventoryUnavailable }
    }
    func beginFreeDrag(_ id: String) {
        guard usesFreePlacement, !showingSettings, !importInProgress else { return }
        draggingID = id
    }
    func restore(_ candidate: LauncherLayout) throws {
        try withOrganizationEdit {
            guard hasTrustedInventory else { throw LayoutError.inventoryUnavailable }
            _ = try candidate.validated()
            flushLayoutWrites()
            _ = try store.archiveCurrent()
            var updated = candidate
            updated.prepareDisplayMode(fullscreen: isFullscreen)
            updated.shortcut = layout.shortcut
            updated.backupPresentation = nil
            updated.reconcile(with: apps.map(\.id))
            try store.save(updated); layoutWriteVerified = true
            layout = updated
            updatePreferences {
                $0.automaticCategories = false
                if let presentation = candidate.backupPresentation {
                    if let hidden = presentation.hiddenAppIDs { $0.hiddenAppIDs = hidden }
                    $0.arrangement = presentation.fullscreen
                    $0.compactArrangement = presentation.compact
                }
            }
            openFolderID = nil
            query = ""
        }
    }
    @discardableResult
    private func commitReconciled(_ candidate: LauncherLayout) -> Bool {
        var candidate = candidate
        candidate.reconcile(with: apps.map(\.id), preservingMissing: !hasTrustedInventory)
        let succeeded = commit(candidate)
        if openFolderID != nil && openFolder == nil { openFolderID = nil }
        pageIndex = min(pageIndex, pageCount - 1)
        selectedIndex = min(selectedIndex, max(0, visibleItems.count - 1))
        return succeeded
    }
    @discardableResult
    private func commit(_ candidate: LauncherLayout, recordUndo: Bool = true) -> Bool {
        guard canWriteLayout else { message = "原布局文件尚未安全备份，已停止覆盖写入。"; return false }
        let previous = organizationState
        let removedIDs = candidate.removedAppIDs(from: layout)
        guard hasTrustedInventory || removedIDs.isEmpty else {
            message = "部分应用暂时无法读取，已暂停可能移除应用的布局操作。"; return false
        }
        do {
            // Guard every write path, including organization after a partial cold-start scan.
            if !removedIDs.isEmpty || (!hasTrustedInventory && !archivedUntrustedLayout) {
                flushLayoutWrites()
                _ = try store.archiveCurrent()
                if !hasTrustedInventory { archivedUntrustedLayout = true }
            }
            if layoutWriteVerified { layoutWriter.enqueue(candidate) }
            else { flushLayoutWrites(); try store.save(candidate); layoutWriteVerified = true }
            layout = candidate; pruneTileFeedback()
            if recordUndo { recordOrganizationEdit(previous) }
            return true
        }
        catch { message = "无法保存布局：\(error.localizedDescription)"; return false }
    }
}


extension LauncherModel {
    func updateFreeFrames(_ frames: [String: CGRect]) { freeFrames = frames }
    private var organizationState: OrganizationState { OrganizationState(layout: layout, hiddenAppIDs: preferences.hiddenAppIDs, arrangement: preferences.arrangement, compactArrangement: preferences.compactArrangement, automaticCategories: preferences.automaticCategories) }
    private func withOrganizationEdit(_ action: () throws -> Void) rethrows {
        let before = organizationState
        organizationEditDepth += 1
        defer { organizationEditDepth -= 1; recordOrganizationEdit(before) }
        try action()
    }
    private func clearOrganizationHistory() {
        undoStates.removeAll(); redoStates.removeAll()
        canUndoOrganization = false; canRedoOrganization = false
    }
    private func recordOrganizationEdit(_ previous: OrganizationState) {
        guard !replayingOrganization, organizationEditDepth == 0, previous != organizationState else { return }
        undoStates.append(previous)
        if undoStates.count > 50 { undoStates.removeFirst() }
        redoStates.removeAll(); canUndoOrganization = true; canRedoOrganization = false
    }
    func setAppHidden(_ id: String, hidden: Bool) {
        guard !importInProgress else { return }
        updatePreferences { if hidden { $0.hiddenAppIDs.insert(id) } else { $0.hiddenAppIDs.remove(id) } }
    }
    func showAllApplications() {
        guard !importInProgress else { return }
        updatePreferences { $0.hiddenAppIDs.removeAll() }
    }
    func undoOrganization() { applyOrganizationHistory(redo: false) }
    func redoOrganization() { applyOrganizationHistory(redo: true) }
    private func applyOrganizationHistory(redo: Bool) {
        guard !importInProgress, draggingID == nil, var target = (redo ? redoStates.last : undoStates.last) else { return }
        let current = organizationState
        target.layout.prepareDisplayMode(fullscreen: isFullscreen)
        guard commit(target.layout, recordUndo: false) else { return }
        replayingOrganization = true
        updatePreferences {
            $0.hiddenAppIDs = target.hiddenAppIDs
            $0.arrangement = target.arrangement; $0.compactArrangement = target.compactArrangement
            $0.automaticCategories = target.automaticCategories
        }
        replayingOrganization = false
        if redo { redoStates.removeLast(); undoStates.append(current) }
        else { undoStates.removeLast(); redoStates.append(current) }
        canUndoOrganization = !undoStates.isEmpty; canRedoOrganization = !redoStates.isEmpty
        endDrag(); renamingFolderID = nil; openFolderID = nil; query = ""
    }
}


extension LauncherModel {
    var selectedAppIDs: [String] { containerItems.filter { selectedItemIDs.contains($0.id) }.compactMap(\.appID) }
    func toggleMultiSelection() {
        guard !isSearching, !showingSettings, !importInProgress else { return }
        if !multiSelectionActive {
            chooseArrangement(.grid); beginEditing(); multiSelectionActive = true
        } else { multiSelectionActive = false }
        selectedItemIDs = []
    }
    func toggleItemSelection(_ item: LayoutItem) {
        guard multiSelectionActive, item.kind == .app else { return }
        if !selectedItemIDs.insert(item.id).inserted { selectedItemIDs.remove(item.id) }
    }
    func dragItems(startingAt id: String) -> [LayoutItem] {
        if multiSelectionActive, selectedItemIDs.contains(id) { return containerItems.filter { selectedItemIDs.contains($0.id) } }
        return containerItems.filter { $0.id == id }
    }
    func createFolderFromSelection() {
        let ids = selectedAppIDs
        guard canOrganize, ids.count > 1 else { return }
        var updated = layout
        let selected = Set(ids.map { "app:" + $0 })
        // Replace the first selected root slot, before removing the remaining apps.
        guard let page = updated.pages.firstIndex(where: { $0.contains { selected.contains($0.id) } }),
              let slot = updated.pages[page].firstIndex(where: { selected.contains($0.id) }) else { return }
        let anchorID = updated.pages[page][slot].id
        for id in ids where "app:" + id != anchorID { _ = updated.remove("app:" + id) }
        guard let anchor = updated.pages[page].firstIndex(where: { $0.id == anchorID }) else { return }
        let folder = LayoutItem.folder(children: ids)
        updated.pages[page][anchor] = folder
        if commitReconciled(updated) { selectedItemIDs = []; beginRename(folder) }
    }
    func moveSelection(toFolder folderID: String?) {
        let ids = selectedAppIDs
        guard canOrganize, !ids.isEmpty else { return }
        var updated = layout
        if let folderID {
            guard folderID != openFolderID, updated.folders.contains(where: { $0.id == folderID }) else { return }
            for id in ids { _ = updated.remove("app:" + id) }
            updated.mutateFolder(folderID) { $0.children += ids }
        } else {
            for id in ids { _ = updated.remove("app:" + id) }
            if updated.pages.isEmpty { updated.pages = [[]] }
            updated.pages[updated.pages.count - 1] += ids.map { .app($0) }
        }
        if commitReconciled(updated) { selectedItemIDs = [] }; endDrag()
    }
    func dropSelection(onto targetID: String, position: ItemDropPosition) {
        let ids = selectedAppIDs
        guard canOrganize, !ids.isEmpty, !selectedItemIDs.contains(targetID) else { endDrag(); return }
        var updated = layout
        for id in ids { _ = updated.remove("app:" + id) }
        if let folderID = openFolderID {
            if let (page, slot) = updated.folderLocation(folderID),
               let target = updated.pages[page][slot].children.firstIndex(where: { "app:" + $0 == targetID }) {
                updated.pages[page][slot].children.insert(contentsOf: ids, at: target + (position == .after ? 1 : 0))
                if commitReconciled(updated) { selectedItemIDs = [] }; endDrag(); return
            }
        } else {
            for page in updated.pages.indices {
                guard let slot = updated.pages[page].firstIndex(where: { $0.id == targetID }) else { continue }
                let target = updated.pages[page][slot]
                if position == .center {
                    if target.kind == .folder { updated.pages[page][slot].children += ids }
                    else if let id = target.appID { updated.pages[page][slot] = .folder(children: [id] + ids) }
                } else { updated.pages[page].insert(contentsOf: ids.map { .app($0) }, at: slot + (position == .after ? 1 : 0)) }
                if commitReconciled(updated) { selectedItemIDs = [] }; endDrag(); return
            }
        }
        endDrag()
    }
    func moveSelection(toPage page: Int) {
        defer { endDrag() }
        let ids = selectedAppIDs
        guard canOrganize, !ids.isEmpty, page >= 0 else { return }
        var updated = layout
        if customGridEnabled {
            guard rootDisplayPages.indices.contains(page), let anchor = rootDisplayPages[page].last(where: { !selectedItemIDs.contains($0.id) }) else { endDrag(); return }
            for id in ids { _ = updated.remove("app:" + id) }
            for p in updated.pages.indices {
                if let slot = updated.pages[p].firstIndex(where: { $0.id == anchor.id }) { updated.pages[p].insert(contentsOf: ids.map { .app($0) }, at: slot + 1); break }
            }
        } else {
            guard page <= updated.pages.count else { return }
            for id in ids { _ = updated.remove("app:" + id) }
            if page == updated.pages.count { updated.pages.append([]) }
            let slot = min(updated.pages[page].count, max(0, LauncherLayout.pageSize - ids.count))
            updated.pages[page].insert(contentsOf: ids.map { .app($0) }, at: slot)
        }
        if commitReconciled(updated) { selectedItemIDs = []; goToPage(min(page, pageCount - 1)) }; endDrag()
    }
    func pageTitle(_ index: Int) -> String { LocalizedMessage("第 \(index + 1) 页").localized(language: preferences.language) }
    var canReorderPages: Bool { canOrganize && openFolderID == nil && !customGridEnabled }
    func movePage(identifiedBy ids: [String], to target: Int) {
        guard canReorderPages, !ids.isEmpty, layout.pages.indices.contains(target),
              let source = layout.pages.firstIndex(where: { $0.map(\.id) == ids }), source != target else { return }
        var updated = layout
        let page = updated.pages.remove(at: source); updated.pages.insert(page, at: target)
        if commit(updated) { pageIndex = target; selectedIndex = 0 }
    }
}
