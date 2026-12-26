#if SWIFT_PACKAGE
import XCTest
@testable import Aplo

private func prepareSearchOffMain(_ apps: [InstalledApp]) -> (PreparedSearchIndex, Bool) {
    (IntegratedSearch.prepare(apps, reusing: [:]), Thread.isMainThread)
}

@MainActor final class InventorySafetyTests: XCTestCase {
    func testColdPartialScanThenOrganizePreservesBothProfiles() throws {
        let fm = FileManager.default
        let root = fm.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        let apps = root.appendingPathComponent("Apps")
        try fm.createDirectory(at: apps, withIntermediateDirectories: true)
        defer { try? fm.removeItem(at: root) }
        let domain = "local.aplo.inventory-safety." + UUID().uuidString
        let defaults = UserDefaults(suiteName: domain)!
        defer { defaults.removePersistentDomain(forName: domain) }
        var preferences = LauncherPreferences(); preferences.automaticCategories = false
        PreferencesStore(defaults: defaults).save(preferences)
        func metadata(_ id: String) throws -> URL {
            let contents = apps.appendingPathComponent(id + ".app/Contents")
            try fm.createDirectory(at: contents, withIntermediateDirectories: true)
            let info = contents.appendingPathComponent("Info.plist")
            try PropertyListSerialization.data(fromPropertyList: ["CFBundlePackageType": "APPL", "CFBundleIdentifier": id, "CFBundleName": id], format: .binary, options: 0).write(to: info)
            return info
        }
        _ = try metadata("a"); let missing = try metadata("b"); _ = try metadata("c")
        let folder = LayoutItem.folder("Keep my folder", children: ["b"])
        let positions = ["root:horizontal:app:b": FreeIconPosition(x: 0.7, y: 0.4)]
        let inactive = DisplayLayoutProfile(pages: [[.app("c"), folder, .app("a")]], freePositions: positions)
        let original = LauncherLayout(otherDisplayLayout: inactive, activeLayoutIsFullscreen: false, freePositions: positions, pages: [[folder, .app("a"), .app("c")]])
        let store = LayoutStore(url: root.appendingPathComponent("Data/layout.json"))
        try store.save(original)
        try fm.removeItem(at: missing)
        let catalog = AppCatalog(roots: [apps], excludedRoots: [])
        XCTAssertFalse(catalog.snapshot().isComplete)
        let model = LauncherModel(catalog: catalog, store: store, defaults: defaults)
        model.refresh(resetSearch: false)
        XCTAssertFalse(model.apps.contains { $0.id == "b" })
        model.createFolder(containing: "a")
        XCTAssertEqual(model.layout.folders.first { $0.id == folder.id }, folder)
        XCTAssertEqual(model.layout.otherDisplayLayout, inactive)
        XCTAssertEqual(model.layout.freePositions, positions)
        model.flushLayoutWrites()
        XCTAssertEqual(try store.load(), model.layout)
        let backups = try fm.contentsOfDirectory(at: root.appendingPathComponent("Data/Backups"), includingPropertiesForKeys: nil)
        XCTAssertTrue(try backups.contains { try LayoutStore.read($0) == original })
        _ = try metadata("b")
        let reopened = LauncherModel(catalog: catalog, store: store, defaults: defaults)
        reopened.refresh(resetSearch: false)
        XCTAssertEqual(reopened.layout.folders.first { $0.id == folder.id }, folder)
        XCTAssertEqual(reopened.layout.otherDisplayLayout, inactive)
    }
    func testBackupFailureBlocksPartialInventoryEdits() throws {
        let fm = FileManager.default
        let root = fm.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        defer { try? fm.removeItem(at: root) }
        let app = root.appendingPathComponent("Apps/a.app/Contents")
        try fm.createDirectory(at: app, withIntermediateDirectories: true)
        try fm.createDirectory(at: root.appendingPathComponent("Apps/b.app"), withIntermediateDirectories: true)
        try PropertyListSerialization.data(fromPropertyList: ["CFBundlePackageType": "APPL", "CFBundleIdentifier": "a"], format: .binary, options: 0).write(to: app.appendingPathComponent("Info.plist"))
        let domain = "local.aplo.backup-failure." + UUID().uuidString
        let defaults = UserDefaults(suiteName: domain)!
        defer { defaults.removePersistentDomain(forName: domain) }
        let profile = DisplayLayoutProfile(pages: [[.app("a"), .folder("Keep", children: ["b"])]], freePositions: nil)
        let original = LauncherLayout(otherDisplayLayout: profile, activeLayoutIsFullscreen: false, pages: profile.pages)
        let store = LayoutStore(url: root.appendingPathComponent("Data/layout.json"))
        try store.save(original)
        // A regular file where the backup directory should be forces a deterministic archive failure.
        try Data("blocked".utf8).write(to: root.appendingPathComponent("Data/Backups"))
        let before = try Data(contentsOf: store.url)
        let model = LauncherModel(catalog: AppCatalog(roots: [root.appendingPathComponent("Apps")], excludedRoots: []), store: store, defaults: defaults)
        model.refresh(resetSearch: false)
        model.createFolder(containing: "a")
        XCTAssertEqual(model.layout, original)
        XCTAssertEqual(try Data(contentsOf: store.url), before)
    }

    func testRemovalGuardChecksEachDisplayProfile() {
        let profile = DisplayLayoutProfile(pages: [[.app("a"), .app("b")]], freePositions: nil)
        let original = LauncherLayout(otherDisplayLayout: profile, activeLayoutIsFullscreen: false, pages: profile.pages)
        var candidate = original
        candidate.pages = [[.app("a")]]
        XCTAssertEqual(candidate.removedAppIDs(from: original), ["b"])
        candidate = original
        candidate.prepareDisplayMode(fullscreen: true)
        XCTAssertTrue(candidate.removedAppIDs(from: original).isEmpty)
    }

    func testBackgroundSearchPreparationPreservesRanking() async {
        let apps = [InstalledApp(id: "wx", name: "微信", url: URL(fileURLWithPath: "/wx.app"), bundleIdentifier: nil, searchAliases: ["WeChat"]),
                    InstalledApp(id: "memo", name: "備忘錄", url: URL(fileURLWithPath: "/memo.app"), bundleIdentifier: nil, searchAliases: ["Notes"])]
        let synchronous = IntegratedSearch(); synchronous.update(apps)
        let (prepared, ranOnMainThread) = await Task.detached { @Sendable [apps] in
            prepareSearchOffMain(apps)
        }.value
        XCTAssertFalse(ranOnMainThread)
        let background = IntegratedSearch(); background.install(prepared)
        for query in ["wx", "微信", "wechat", "备忘录", "備忘錄", "notes", "zzzzz", ""] {
            XCTAssertEqual(background.matching(apps, query: query).map(\.id), synchronous.matching(apps, query: query).map(\.id))
        }
    }

    func testMissingPackageTypeDoesNotPoisonCatalogCompleteness() throws {
        let fm = FileManager.default
        let root = fm.temporaryDirectory.appendingPathComponent("aplo-pkgtype-" + UUID().uuidString)
        let apps = root.appendingPathComponent("Apps")
        defer { try? fm.removeItem(at: root) }

        let validContents = apps.appendingPathComponent("Valid.app/Contents")
        try fm.createDirectory(at: validContents, withIntermediateDirectories: true)
        try PropertyListSerialization.data(fromPropertyList: [
            "CFBundlePackageType": "APPL", "CFBundleIdentifier": "test.valid", "CFBundleName": "Valid"
        ], format: .binary, options: 0).write(to: validContents.appendingPathComponent("Info.plist"))

        // Helper wrapper with valid Info.plist but omitting CFBundlePackageType.
        let helperContents = apps.appendingPathComponent("Helper.app/Contents")
        try fm.createDirectory(at: helperContents, withIntermediateDirectories: true)
        try PropertyListSerialization.data(fromPropertyList: [
            "CFBundleIdentifier": "test.helper", "CFBundleName": "Helper"
        ], format: .binary, options: 0).write(to: helperContents.appendingPathComponent("Info.plist"))

        let snapshot = AppCatalog(roots: [apps], excludedRoots: []).snapshot()
        XCTAssertTrue(snapshot.isComplete)
        XCTAssertEqual(snapshot.apps.map(\.id), ["test.valid"])
    }

    func testExtraScanRootsAndDepthCap() throws {
        let fm = FileManager.default
        let root = fm.temporaryDirectory.appendingPathComponent("aplo-extra-roots-" + UUID().uuidString)
        let mainDir = root.appendingPathComponent("Main")
        let extraDir = root.appendingPathComponent("Extra")
        defer { try? fm.removeItem(at: root) }

        let extraApp = extraDir.appendingPathComponent("ExtraApp.app/Contents")
        try fm.createDirectory(at: extraApp, withIntermediateDirectories: true)
        try PropertyListSerialization.data(fromPropertyList: [
            "CFBundlePackageType": "APPL", "CFBundleIdentifier": "test.extra", "CFBundleName": "ExtraApp"
        ], format: .binary, options: 0).write(to: extraApp.appendingPathComponent("Info.plist"))

        // Too-deep non-app nesting (> 3 directories deep) should be skipped cleanly.
        let deepApp = mainDir.appendingPathComponent("A/B/C/D/TooDeep.app/Contents")
        try fm.createDirectory(at: deepApp, withIntermediateDirectories: true)
        try PropertyListSerialization.data(fromPropertyList: [
            "CFBundlePackageType": "APPL", "CFBundleIdentifier": "test.deep", "CFBundleName": "TooDeep"
        ], format: .binary, options: 0).write(to: deepApp.appendingPathComponent("Info.plist"))

        let catalog = AppCatalog(roots: [mainDir], excludedRoots: []).addingRoots([extraDir.path])
        let snapshot = catalog.snapshot()
        XCTAssertTrue(snapshot.isComplete)
        XCTAssertEqual(snapshot.apps.map(\.id), ["test.extra"])
    }

}
#endif
