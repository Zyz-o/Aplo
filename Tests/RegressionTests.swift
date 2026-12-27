#if SWIFT_PACKAGE
import XCTest
import AppKit
import SwiftUI
@testable import Aplo

@MainActor final class RegressionTests: XCTestCase {
    private final class WeakFeedbackReference {
        weak var value: TileDragFeedback?
        init(_ value: TileDragFeedback) { self.value = value }
    }
    func testCatalog() async throws { try await CatalogTests.main() }
    func testLayout() async throws { try await LayoutTests.main() }
    func testSearch() async { SearchTests.main() }
    func testPreferences() async throws { try PreferencesTests.main() }
    func testClassification() async throws { try ClassificationTests.main() }
    func testPageMotion() async { PageMotionTests.main() }

    func testContinuousGridBounds() {
        XCTAssertTrue(LauncherGeometry.keepsRowsMounted(itemCount: 105, rowCount: 10))
        XCTAssertTrue(LauncherGeometry.keepsRowsMounted(itemCount: 105, rowCount: 18))
        XCTAssertFalse(LauncherGeometry.keepsRowsMounted(itemCount: 105, rowCount: 35))
        XCTAssertFalse(LauncherGeometry.keepsRowsMounted(itemCount: 240, rowCount: 10))
    }

    func testMountedGridPreservesScrollUntilSearchOrKeyboardNavigation() throws {
        _ = NSApplication.shared
        let frame = CGRect(x: 0, y: 0, width: 400, height: 240)
        let window = NSWindow(contentRect: frame, styleMask: .borderless, backing: .buffered, defer: false)
        window.isReleasedWhenClosed = false
        defer { window.close() }
        func grid(query: String = "", row: Int = 0, generation: Int = 0, rows: Int = 10) -> some View {
            MountedGridScrollView(viewport: frame.size, rowCount: rows, tileHeight: 92,
                                  query: query, selectedRow: row, navigationGeneration: generation, content: Color.clear)
        }
        let host = NSHostingView(rootView: grid())
        host.sizingOptions = []
        host.frame = frame
        window.contentView = host
        window.layoutIfNeeded()
        func findScrollView(_ view: NSView) -> NSScrollView? {
            if let scroll = view as? NSScrollView { return scroll }
            return view.subviews.lazy.compactMap { findScrollView($0) }.first
        }
        let scroll = try XCTUnwrap(findScrollView(host))
        let doc = try XCTUnwrap(scroll.documentView)
        XCTAssertTrue(doc.isFlipped)
        XCTAssertEqual(doc.bounds.height, 1000)
        var sensitivity = ContinuousScrollSensitivity()
        func wheel(_ delta: Int32, phase: CGScrollPhase? = nil, momentum: CGMomentumScrollPhase = .none) throws {
            let raw = try XCTUnwrap(CGEvent(scrollWheelEvent2Source: nil, units: .pixel,
                                            wheelCount: 1, wheel1: delta, wheel2: 0, wheel3: 0))
            raw.setIntegerValueField(.scrollWheelEventScrollPhase, value: Int64(phase?.rawValue ?? 0))
            raw.setIntegerValueField(.scrollWheelEventMomentumPhase, value: Int64(momentum.rawValue))
            let event = try XCTUnwrap(NSEvent(cgEvent: raw))
            scroll.scrollWheel(with: sensitivity.adjusted(event, factor: 1.7))
        }
        try wheel(-10, phase: .began)
        XCTAssertEqual(scroll.documentVisibleRect.minY, 17)
        try wheel(-20, phase: .changed)
        XCTAssertEqual(scroll.documentVisibleRect.minY, 51)
        try wheel(10, phase: .changed)
        XCTAssertEqual(scroll.documentVisibleRect.minY, 34)
        try wheel(0, phase: .ended)
        try wheel(10, momentum: .begin)
        XCTAssertEqual(scroll.documentVisibleRect.minY, 17)
        try wheel(0, momentum: .end)
        host.rootView = grid(row: 1)
        window.layoutIfNeeded()
        XCTAssertEqual(scroll.documentVisibleRect.minY, 17)
        host.rootView = grid(row: 9, generation: 1)
        window.layoutIfNeeded()
        XCTAssertGreaterThanOrEqual(scroll.documentVisibleRect.maxY, 996)
        try wheel(-60, phase: .began)
        XCTAssertEqual(scroll.documentVisibleRect.maxY, doc.bounds.maxY)
        try wheel(10, phase: .changed)
        XCTAssertEqual(scroll.documentVisibleRect.maxY, doc.bounds.maxY - 17)
        try wheel(0, phase: .ended)
        host.rootView = grid(query: "app", generation: 1, rows: 5)
        window.layoutIfNeeded()
        XCTAssertTrue(scroll.documentView === doc)
        XCTAssertEqual(scroll.documentVisibleRect.minY, 0)
        XCTAssertEqual(doc.bounds.height, 500)
    }

    func testInspectUnderPointerHonorsLabelsAndClipping() {
        _ = NSApplication.shared
        let frame = NSRect(x: 0, y: 0, width: 320, height: 300)
        let window = NSWindow(contentRect: frame, styleMask: .borderless, backing: .buffered, defer: false)
        window.isReleasedWhenClosed = false
        defer { window.close() }
        let scroll = NSScrollView(frame: NSRect(x: 0, y: 100, width: 300, height: 180))
        let document = NSView(frame: NSRect(x: 0, y: 0, width: 300, height: 600))
        window.contentView?.addSubview(scroll)
        scroll.documentView = document
        let icon = MagnificationIconView(frame: NSRect(x: 30, y: 60, width: 64, height: 64))
        icon.applicationID = "test.app"
        document.addSubview(icon)
        func app(at point: NSPoint) -> String? {
            DockMagnificationController.shared.applicationID(at: point, in: window, tileWidth: 120, labelHeight: 34)
        }
        scroll.contentView.scroll(to: .zero)
        let rect = icon.convert(icon.bounds, to: nil)
        XCTAssertEqual(app(at: NSPoint(x: rect.midX, y: rect.midY)), "test.app")
        XCTAssertEqual(app(at: NSPoint(x: rect.midX, y: rect.minY - 12)), "test.app")
        XCTAssertNil(app(at: NSPoint(x: rect.midX + 70, y: rect.midY)))
        scroll.contentView.scroll(to: NSPoint(x: 0, y: 130))
        let clipped = icon.convert(icon.bounds, to: nil)
        XCTAssertNil(app(at: NSPoint(x: clipped.midX, y: clipped.midY)))
    }

    func testSoundChoicesAndNavigationThrottle() async throws {
        var settings = LauncherPreferences()
        settings.soundEffectsEnabled = false
        settings.soundVolume = 0.25
        for name in [settings.soundOpen, settings.soundClose, settings.soundNavigation] {
            let option = try XCTUnwrap(LauncherSounds.options.first { $0.name == name })
            XCTAssertNotNil(NSSound(contentsOf: option.url, byReference: true))
        }

        var played: [String] = []
        var success = true
        let sounds = LauncherSounds { url, volume in
            XCTAssertEqual(volume, 0.25)
            played.append(url.deletingPathExtension().lastPathComponent)
            return success
        }
        let start = ContinuousClock.now
        func send(_ event: LauncherSounds.Event, _ ms: Int = 0) {
            sounds.play(event, preferences: settings, at: start.advanced(by: .milliseconds(ms)))
        }
        send(.open)
        send(.navigation)
        send(.preview(""))
        send(.preview("unknown"))
        XCTAssertTrue(played.isEmpty)
        send(.preview(settings.soundClose))
        XCTAssertEqual(played, [settings.soundClose])

        settings.soundEffectsEnabled = true
        played.removeAll()
        success = false
        send(.navigation)
        success = true
        send(.navigation, 1)
        send(.open, 2)
        send(.close, 3)
        send(.navigation, 50)
        send(.navigation, 51)
        XCTAssertEqual(played, [settings.soundNavigation, settings.soundNavigation,
                                settings.soundOpen, settings.soundClose, settings.soundNavigation])
        settings.soundVolume = 0
        send(.preview(settings.soundOpen))
        send(.open)
        XCTAssertEqual(played.count, 5)
    }

    private func fixture() -> (LauncherModel, UserDefaults, () -> Void) {
        let domain = "local.aplo.performance-tests." + UUID().uuidString
        let defaults = UserDefaults(suiteName: domain)!
        let root = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        let model = LauncherModel(catalog: AppCatalog(roots: [], excludedRoots: []), store: LayoutStore(url: root.appendingPathComponent("layout.json")), defaults: defaults)
        model.refresh()
        return (model, defaults, {
            model.flushPreferences(); defaults.removePersistentDomain(forName: domain)
            try? FileManager.default.removeItem(at: root)
        })
    }

    func testIndependentSettingsWindowClosesWithoutLosingPreferences() async throws {
        let (model, defaults, cleanup) = fixture()
        defer { cleanup() }
        _ = NSApplication.shared
        let originalLayout = model.layout
        let controller = SettingsWindowController(model: model, defaults: defaults)
        let window = try XCTUnwrap(controller.window)
        model.openSettings()
        model.updatePreferences { $0.textScalePercent = 140 }
        model.beginRecording()
        let screen = try XCTUnwrap(NSScreen.main)
        let available = screen.visibleFrame.insetBy(dx: 40, dy: 40)
        let testSize = NSSize(width: floor(min(900, available.width)), height: floor(min(650, available.height)))
        window.setFrame(NSRect(origin: available.origin, size: testSize), display: false)
        controller.windowDidResize(Notification(name: NSWindow.didResizeNotification, object: window))
        XCTAssertFalse(controller.windowShouldClose(window))
        XCTAssertFalse(model.showingSettings)
        XCTAssertFalse(model.recordingShortcut)
        XCTAssertEqual(model.preferences.textScalePercent, 140)
        XCTAssertEqual(model.layout, originalLayout)
        XCTAssertEqual(NSRectFromString(try XCTUnwrap(defaults.string(forKey: "aplo.settingsWindow.frame"))).size,
                       testSize)
        let restored = SettingsWindowController(model: model, defaults: defaults)
        XCTAssertEqual(restored.window?.frame.size, window.frame.size)
    }

    func testSliderDiffAndPersistence() async throws {
        let (model, defaults, cleanup) = fixture(); defer { cleanup() }
        var changes: [PreferenceChanges] = []
        model.onPreferencesChanged = { changes.append($0) }
        for i in 0..<100 { model.updatePreferences { $0.backgroundTransparency = 0.2 + Double(i) / 1000 } }
        XCTAssertEqual(changes.count, 100)
        XCTAssertTrue(changes.allSatisfy { $0 == .deferredSave })
        XCTAssertNil(defaults.data(forKey: "aplo.preferences.v1"))
        // Debounce is a minimum delay, not a scheduling deadline on busy CI runners.
        for _ in 0..<100 {
            if defaults.data(forKey: "aplo.preferences.v1") != nil { break }
            try await Task.sleep(for: .milliseconds(20))
        }
        XCTAssertEqual(PreferencesStore(defaults: defaults).load(), model.preferences)
        model.updatePreferences { $0.textScalePercent = 123 }
        model.flushPreferences()
        XCTAssertEqual(PreferencesStore(defaults: defaults).load().textScalePercent, 123)
        model.updatePreferences { $0.language = .english }
        XCTAssertTrue(changes.last!.contains(.menus))
        XCTAssertFalse(changes.last!.contains(.frame))
    }

    func testTileEqualityAndActionIndex() async {
        let (model, _, cleanup) = fixture(); defer { cleanup() }
        let item = LayoutItem.app("sample")
        let original = LauncherTile(model: model, item: item, index: 0, selected: false, action: {})
        model.message = "Unrelated notification"
        XCTAssertEqual(original, LauncherTile(model: model, item: item, index: 0, selected: false, action: {}))
        XCTAssertNotEqual(original, LauncherTile(model: model, item: item, index: 1, selected: false, action: {}))
        XCTAssertNotEqual(original, LauncherTile(model: model, item: item, index: 0, selected: true, action: {}))
        model.updatePreferences { $0.backgroundTransparency = 0.4 }
        XCTAssertEqual(original, LauncherTile(model: model, item: item, index: 0, selected: false, action: {}))
        model.updatePreferences { $0.showNames.toggle() }
        XCTAssertNotEqual(original, LauncherTile(model: model, item: item, index: 0, selected: false, action: {}))
    }

    func testScanLimitAndFeedbackLifetime() async {
        let (model, _, cleanup) = fixture(); defer { cleanup() }
        XCTAssertFalse(model.requestRefresh(resetSearch: false, minimumInterval: 20))
        XCTAssertTrue(model.requestRefresh(resetSearch: false))
        await model.waitForCatalogRefresh()
        let orphan = WeakFeedbackReference(model.dragFeedback(for: "removed-folder"))
        XCTAssertNotNil(orphan.value)
        model.refresh()
        XCTAssertNil(orphan.value)
    }

    func testSearchPresentationAndPageBoundsFollowQuery() async {
        let (model, _, cleanup) = fixture(); defer { cleanup() }
        model.query = "/sl"
        XCTAssertTrue(model.isSearching)
        XCTAssertNil(model.inlineResult)
        XCTAssertEqual(model.commandSuggestions, [.sleep])
        XCTAssertTrue(model.items(onPage: Int.max).isEmpty)

        model.query = "= (12+8)*6"
        XCTAssertEqual(model.inlineResult, .calculation("120"))
        XCTAssertTrue(model.commandSuggestions.isEmpty)
        model.query = "  "
        XCTAssertFalse(model.isSearching)
        XCTAssertNil(model.inlineResult)
        XCTAssertTrue(model.commandSuggestions.isEmpty)
    }

    func testSearchIndexToleratesDuplicateIDs() {
        let url = URL(fileURLWithPath: "/Test.app")
        let first = InstalledApp(id: "test", name: "First", url: url, bundleIdentifier: "test")
        let duplicate = InstalledApp(id: "test", name: "Duplicate", url: url, bundleIdentifier: "test")
        let prepared = IntegratedSearch.prepare([first, duplicate], reusing: [:])
        XCTAssertEqual(prepared.appEntries["test"]?.count, 1)
        let search = IntegratedSearch()
        search.install(prepared)
        XCTAssertEqual(search.matching([first], query: "First"), [first])
    }

    func testImportBypassesScanThrottle() async throws {
        let (baseModel, defaults, cleanup) = fixture(); defer { cleanup() }
        let root = baseModel.store.url.deletingLastPathComponent().appendingPathComponent("Apps")
        func install(_ name: String) throws {
            let contents = root.appendingPathComponent(name + ".app/Contents")
            try FileManager.default.createDirectory(at: contents, withIntermediateDirectories: true)
            let info = ["CFBundlePackageType": "APPL", "CFBundleIdentifier": "test." + name, "CFBundleName": name]
            try PropertyListSerialization.data(fromPropertyList: info, format: .binary, options: 0).write(to: contents.appendingPathComponent("Info.plist"))
        }
        try install("first")
        baseModel.flushLayoutWrites()
        let model = LauncherModel(catalog: AppCatalog(roots: [root], excludedRoots: []), store: baseModel.store, defaults: defaults)
        model.refresh()
        try install("second")
        XCTAssertFalse(model.requestRefresh(resetSearch: false, minimumInterval: 20))
        XCTAssertFalse(model.apps.contains { $0.id == "test.second" })
        try await model.ensureInventoryForImport()
        XCTAssertTrue(model.apps.contains { $0.id == "test.second" })
    }

    func testIconDeliveryDoesNotPublishModel() async throws {
        let (model, _, cleanup) = fixture(); defer { cleanup() }
        let feedback = model.dragFeedback(for: "app:sample")
        var modelChanges = 0; var tileChanges = 0
        let modelSubscription = model.objectWillChange.sink { modelChanges += 1 }
        let tileSubscription = feedback.objectWillChange.sink { tileChanges += 1 }
        let app = InstalledApp(id: "sample", name: "Sample", url: URL(fileURLWithPath: "/nonexistent-aplo-icon-test.app"), bundleIdentifier: "sample")
        let pending = model.icon(for: app, notifying: feedback)
        let source = DragSourceView()
        source.resolveIconResources = { (model.icon(for: app), []) }
        source.refreshIconResources()
        for _ in 0..<250 {
            if model.icon(for: app) !== pending { break }
            try await Task.sleep(for: .milliseconds(10))
        }
        XCTAssertFalse(model.icon(for: app) === pending)
        XCTAssertEqual(modelChanges, 0)
        XCTAssertEqual(tileChanges, 1)
        source.refreshIconResources()
        XCTAssertTrue(source.icon === model.icon(for: app))
        XCTAssertFalse(source.icon === pending)
        withExtendedLifetime((modelSubscription, tileSubscription)) {}
    }
    func testCachedIconLookupDoesNotRegisterWaitersOrPublishModel() async throws {
        let (model, _, cleanup) = fixture(); defer { cleanup() }
        let feedback = model.dragFeedback(for: "app:cached")
        var modelChanges = 0; var tileChanges = 0
        let modelSubscription = model.objectWillChange.sink { modelChanges += 1 }
        let tileSubscription = feedback.objectWillChange.sink { tileChanges += 1 }
        let app = InstalledApp(id: "cached", name: "Cached", url: URL(fileURLWithPath: "/nonexistent-aplo-cached-test.app"), bundleIdentifier: "cached")
        let pending = model.icon(for: app, notifying: feedback)
        for _ in 0..<250 {
            if model.icon(for: app) !== pending { break }
            try await Task.sleep(for: .milliseconds(10))
        }
        let loaded = model.icon(for: app)
        XCTAssertFalse(loaded === pending)
        // Repeated reads of a ready icon must not schedule work or wake the tile again.
        for _ in 0..<200 { _ = model.icon(for: app, notifying: feedback) }
        for _ in 0..<200 { _ = model.cachedIconIdentity(for: app) }
        XCTAssertEqual(modelChanges, 0)
        XCTAssertEqual(tileChanges, 1)
        withExtendedLifetime((modelSubscription, tileSubscription)) {}
    }
    func testPreviewIconSchedulesRasterWithoutPublishingModel() async throws {
        let (model, _, cleanup) = fixture(); defer { cleanup() }
        let feedback = model.dragFeedback(for: "app:preview")
        var modelChanges = 0; var tileChanges = 0
        let modelSubscription = model.objectWillChange.sink { modelChanges += 1 }
        let tileSubscription = feedback.objectWillChange.sink { tileChanges += 1 }
        let app = InstalledApp(id: "preview", name: "Preview", url: URL(fileURLWithPath: "/nonexistent-aplo-preview-test.app"), bundleIdentifier: "preview")
        // A folder preview reads the icon before it exists: it must queue the raster.
        let placeholder = model.previewIcon(for: app, notifying: feedback)
        XCTAssertNotNil(placeholder)
        for _ in 0..<250 {
            if model.previewIcon(for: app) !== placeholder { break }
            try await Task.sleep(for: .milliseconds(10))
        }
        XCTAssertFalse(model.previewIcon(for: app) === placeholder)
        // Re-reading a ready preview icon must not wake the tile again.
        for _ in 0..<200 { _ = model.previewIcon(for: app, notifying: feedback) }
        XCTAssertEqual(modelChanges, 0)
        XCTAssertEqual(tileChanges, 1)
        withExtendedLifetime((modelSubscription, tileSubscription)) {}
    }
    func testNoticeTimerNeverDismissesReplacementErrors() async throws {
        let (model, defaults, cleanup) = fixture(); defer { cleanup() }
        model.noticeDuration = .milliseconds(20)
        model.message = .notice("计算结果已拷贝。")
        let deadline = ContinuousClock.now + .seconds(2)
        while model.message != nil && ContinuousClock.now < deadline {
            try await Task.sleep(for: .milliseconds(10))
        }
        XCTAssertNil(model.message)
        model.message = .notice("计算结果已拷贝。")
        model.message = "文件夹名称不能为空。"
        try await Task.sleep(for: .milliseconds(60))
        XCTAssertEqual(model.message?.template, "文件夹名称不能为空。")
        model.lastSettingsCategory = "appearance"
        XCTAssertEqual(defaults.string(forKey: "aplo.lastSettingsCategory.v1"), "appearance")
        XCTAssertNil(defaults.data(forKey: "aplo.preferences.v1"))
    }
    func testNewPreferenceMigrationAndHotCornerGeometry() async throws {
        let old = try JSONDecoder().decode(LauncherPreferences.self, from: Data("{}".utf8))
        XCTAssertEqual(old.uninstallerPath, "")
        var withTool = old
        withTool.uninstallerPath = "/Applications/Pearcleaner.app"
        let restoredTool = try JSONDecoder().decode(LauncherPreferences.self, from: JSONEncoder().encode(withTool))
        XCTAssertEqual(restoredTool.uninstallerPath, withTool.uninstallerPath)
        XCTAssertFalse(old.f4ShortcutEnabled); XCTAssertEqual(old.hotCorner, "off")
        XCTAssertTrue(old.hapticFeedbackEnabled)
        XCTAssertEqual(AploVisual.folderRadius(for: 72), 16)
        XCTAssertGreaterThan(AploVisual.folderRadius(for: 108), AploVisual.folderRadius(for: 60))
        XCTAssertEqual(old.compactGridColumns, 0)
        var p = old; p.hotCorner = "bottomRight"; p.f4ShortcutEnabled = true; p.compactGridRows = 5
        XCTAssertEqual(try JSONDecoder().decode(LauncherPreferences.self, from: JSONEncoder().encode(p)), p)
        // Settings saved by earlier versions keep loading after options were removed.
        let retired = try JSONDecoder().decode(LauncherPreferences.self, from: Data(#"{"folderNavigation":"paged","organizeWiggleEnabled":false,"showFrameStats":true,"hotCorner":"topLeft"}"#.utf8))
        XCTAssertEqual(retired.hotCorner, "topLeft")
        let rect = CGRect(x: -1000, y: 30, width: 1000, height: 800)
        XCTAssertTrue(HotCornerController.contains(CGPoint(x: -999, y: 829), screen: rect, corner: "topLeft"))
        XCTAssertFalse(HotCornerController.contains(CGPoint(x: -980, y: 810), screen: rect, corner: "topLeft"))
        XCTAssertFalse(HotCornerController.contains(CGPoint(x: -999, y: 829), screen: rect, corner: "off"))
        XCTAssertTrue(PreferenceChanges(from: old, to: p).contains(.navigation))
        XCTAssertTrue(PreferenceChanges(from: old, to: p).contains(.hotKeys))
    }

    func testTilePressFeedbackAndNoOpStateHygiene() {
        let (model, _, cleanup) = fixture(); defer { cleanup() }
        let feedback = model.dragFeedback(for: "app:press-test")
        var modelPublishes = 0; var tilePublishes = 0
        let modelSub = model.objectWillChange.sink { modelPublishes += 1 }
        let tileSub = feedback.objectWillChange.sink { tilePublishes += 1 }
        feedback.setPressed(true)
        feedback.setPressed(true) // Same value must not re-publish
        feedback.setPressed(false)
        feedback.setPressed(false)
        XCTAssertEqual(tilePublishes, 2)
        XCTAssertEqual(modelPublishes, 0)
        // Ending an already-idle drag or navigating to the current page must not publish.
        model.endDrag()
        model.goToPage(0)
        XCTAssertEqual(modelPublishes, 0)
        withExtendedLifetime((modelSub, tileSub)) {}
    }

    func testSettingsAndLauncherViewsLayoutAcrossCategoriesAndTextScales() {
        let (model, _, cleanup) = fixture(); defer { cleanup() }
        _ = NSApplication.shared
        let cases: [(LauncherLanguage, ColorScheme, CGFloat, CGFloat, Double)] = [
            (.chinese, .light, 780, 560, 100),
            (.traditional, .light, 960, 720, 140),
            (.english, .dark, 780, 560, 140),
            (.english, .light, 1120, 780, 140)
        ]
        for (language, appearance, width, height, scale) in cases {
            model.updatePreferences {
                $0.language = language
                $0.textScalePercent = scale
                $0.backgroundTransparency = 0.75
            }
            for category in SettingsCategory.allCases {
                model.lastSettingsCategory = category.rawValue
                let view = SettingsView(model: model).environment(\.colorScheme, appearance)
                let hosting = NSHostingView(rootView: view)
                hosting.frame = NSRect(x: 0, y: 0, width: width, height: height)
                hosting.layoutSubtreeIfNeeded()
                XCTAssertEqual(hosting.bounds.size, NSSize(width: width, height: height))
            }
        }
        let launcherHosting = NSHostingView(rootView: LauncherView(model: model) { _ in })
        launcherHosting.frame = NSRect(x: 0, y: 0, width: 960, height: 660)
        launcherHosting.layoutSubtreeIfNeeded()
        XCTAssertEqual(launcherHosting.bounds.size, NSSize(width: 960, height: 660))

        let organizerHosting = NSHostingView(rootView: PageOrganizer(model: model))
        organizerHosting.frame = NSRect(x: 0, y: 0, width: 720, height: 540)
        organizerHosting.layoutSubtreeIfNeeded()
        XCTAssertEqual(organizerHosting.bounds.size, NSSize(width: 720, height: 540))

        let sampleApp = InstalledApp(id: "com.apple.Finder", name: "Finder", url: URL(fileURLWithPath: "/System/Library/CoreServices/Finder.app"), bundleIdentifier: "com.apple.Finder")
        let inspectorHosting = NSHostingView(rootView: ApplicationInspector(model: model, app: sampleApp))
        inspectorHosting.frame = NSRect(x: 0, y: 0, width: 520, height: 420)
        inspectorHosting.layoutSubtreeIfNeeded()
        XCTAssertEqual(inspectorHosting.bounds.width, 520)
    }

    func testSettingsArrangementFontAndShortcutRecordingFixes() throws {
        let (model, defaults, cleanup) = fixture(); defer { cleanup() }
        _ = NSApplication.shared
        model.openSettings()
        XCTAssertTrue(model.showingSettings)
        model.chooseArrangement(.free)
        XCTAssertEqual(model.activeArrangement, .free)
        XCTAssertFalse(model.preferences.automaticCategories)
        // Choosing arrangement inside Settings must not leave icons jiggling in edit mode.
        XCTAssertFalse(model.editing)
        XCTAssertFalse(model.organizesExplicitly)

        model.closeSettings()
        model.chooseArrangement(.grid)
        XCTAssertTrue(model.editing)
        model.editing = false

        // Resigning key on SettingsWindowController must cancel active shortcut recording.
        let controller = SettingsWindowController(model: model, defaults: defaults)
        let window = try XCTUnwrap(controller.window)
        model.openSettings()
        model.beginRecording()
        XCTAssertTrue(model.recordingShortcut)
        controller.windowDidResignKey(Notification(name: NSWindow.didResignKeyNotification, object: window))
        XCTAssertFalse(model.recordingShortcut)

        // Clearing recent launches inside Settings posts confirmation notice.
        model.recordRecentLaunch("com.apple.Finder")
        model.clearRecentLaunches()
        XCTAssertEqual(model.message?.template, "最近使用记录已清空。")

        // Custom font resolution across all weights must resolve cleanly without crashing.
        let sampleFamilies = Array(NSFontManager.shared.availableFontFamilies.prefix(8)) + ["Menlo", "Helvetica Neue", "NonexistentFontFamilyXYZ"]
        for family in sampleFamilies {
            for weight in LauncherLabelWeight.allCases {
                var prefs = model.preferences
                prefs.labelFontFamily = family
                prefs.labelWeight = weight
                _ = LauncherModel.applicationLabelFont(prefs)
            }
        }
    }

}
#endif
