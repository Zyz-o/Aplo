#if SWIFT_PACKAGE
import XCTest
@testable import Aplo

@MainActor final class OrganizationTests: XCTestCase {
    private func fixture(count: Int = 40) throws -> (LauncherModel, UserDefaults, () -> Void) {
        let fm = FileManager.default
        let root = fm.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        let apps = root.appendingPathComponent("Apps")
        try fm.createDirectory(at: apps, withIntermediateDirectories: true)
        for i in 0..<count {
            let contents = apps.appendingPathComponent("App\(i).app/Contents")
            try fm.createDirectory(at: contents, withIntermediateDirectories: true)
            try PropertyListSerialization.data(fromPropertyList: ["CFBundlePackageType": "APPL", "CFBundleIdentifier": String(format: "test.%02d", i), "CFBundleName": String(format: "App %02d", i)], format: .binary, options: 0).write(to: contents.appendingPathComponent("Info.plist"))
        }
        let domain = "local.aplo.organization-tests." + UUID().uuidString
        let defaults = UserDefaults(suiteName: domain)!
        var p = LauncherPreferences(); p.automaticCategories = false; p.systemAppsLast = false
        PreferencesStore(defaults: defaults).save(p)
        let model = LauncherModel(catalog: AppCatalog(roots: [apps], excludedRoots: []), store: LayoutStore(url: root.appendingPathComponent("Data/layout.json")), defaults: defaults)
        model.refresh(resetSearch: false)
        return (model, defaults, {
            model.flushPreferences(); defaults.removePersistentDomain(forName: domain)
            try? fm.removeItem(at: root)
        })
    }
    func testFolderReplacesOriginalSlotWithoutRepagination() throws {
        let (model, _, cleanup) = try fixture(); defer { cleanup() }
        model.setFreePosition("app:test.39", x: 0.7, y: 0.4)
        let before = model.layout
        model.goToPage(0)
        model.createFolder(containing: "test.39")
        let folder = try XCTUnwrap(model.layout.folders.first)
        XCTAssertEqual(model.layout.pages.map(\.count), [18, 18, 4])
        XCTAssertEqual(model.layout.pages[2][3], folder)
        XCTAssertEqual(folder.children, ["test.39"])
        XCTAssertEqual(model.layout.otherDisplayLayout, before.otherDisplayLayout)
        XCTAssertEqual(model.layout.freePositions?["root:horizontal:" + folder.id], FreeIconPosition(x: 0.7, y: 0.4))
        XCTAssertNil(model.layout.freePositions?["root:horizontal:app:test.39"])
        model.finishRename(cancel: true); model.closeFolder()
        model.undoOrganization()
        XCTAssertEqual(model.layout, before)
        model.redoOrganization()
        XCTAssertEqual(model.layout.pages[2][3].id, folder.id)
        model.dissolve(folder.id)
        XCTAssertEqual(model.layout.pages[2][3], .app("test.39"))
        model.undoOrganization()
        XCTAssertEqual(model.layout.pages[2][3].id, folder.id)
    }
    func testFreeDirectionUsesCoordinatesRatherThanColumnOrder() throws {
        let (model, _, cleanup) = try fixture(count: 3); defer { cleanup() }
        model.chooseArrangement(.free)
        model.updateFreeFrames([
            "app:test.00": CGRect(x: 0, y: 0, width: 80, height: 100),
            "app:test.01": CGRect(x: 0, y: 150, width: 80, height: 100),
            "app:test.02": CGRect(x: 180, y: 0, width: 80, height: 100)])
        model.select(0)
        XCTAssertFalse(model.keyboardSelectionActive)
        let generation = model.keyboardNavigationGeneration
        model.moveSelection(by: 1)
        XCTAssertEqual(model.selectedItem?.appID, "test.02")
        XCTAssertTrue(model.keyboardSelectionActive)
        XCTAssertGreaterThan(model.keyboardNavigationGeneration, generation)
        model.moveSelection(by: -1)
        XCTAssertEqual(model.selectedItem?.appID, "test.00")
        model.moveSelection(by: model.columnCount)
        XCTAssertEqual(model.selectedItem?.appID, "test.01")
        model.moveSelection(by: -model.columnCount)
        XCTAssertEqual(model.selectedItem?.appID, "test.00")
        model.select(0)
        XCTAssertFalse(model.keyboardSelectionActive)
    }
    func testHiddenAppsKeepLayoutAndSearchExclusionAndUndo() throws {
        let (model, defaults, cleanup) = try fixture(); defer { cleanup() }
        model.createFolder(containing: "test.39"); model.finishRename(cancel: true)
        let original = model.layout
        model.setAppHidden("test.39", hidden: true)
        XCTAssertNil(model.openFolderID, "Hiding the final child must leave the now-invisible folder's coordinate space")
        XCTAssertEqual(model.layout, original)
        XCTAssertFalse(model.containerItems.contains { $0.children.contains("test.39") })
        model.query = "App 39"
        XCTAssertTrue(model.results.isEmpty)
        model.query = ""
        XCTAssertTrue(PreferencesStore(defaults: defaults).load().hiddenAppIDs.contains("test.39"))
        XCTAssertEqual(try LayoutStore.decode(model.backupData()).backupPresentation?.hiddenAppIDs, ["test.39"])
        model.undoOrganization()
        XCTAssertTrue(model.preferences.hiddenAppIDs.isEmpty)
        XCTAssertEqual(model.layout, original)
        model.redoOrganization()
        XCTAssertTrue(model.preferences.hiddenAppIDs.contains("test.39"))
        model.setAppHidden("test.39", hidden: false)
        XCTAssertEqual(model.layout, original)
        XCTAssertTrue(model.containerItems.contains { $0.children.contains("test.39") })
    }
    func testNewEditInvalidatesRedoAndModeSwitchDoesNotBecomeUndoStep() throws {
        let (model, _, cleanup) = try fixture(); defer { cleanup() }
        XCTAssertFalse(model.canUndoOrganization)
        model.createFolder(containing: "test.39"); model.finishRename(cancel: true); model.closeFolder()
        model.isFullscreen = true
        model.undoOrganization()
        var compact = model.layout; compact.prepareDisplayMode(fullscreen: false)
        XCTAssertTrue(compact.folders.isEmpty)
        model.setAppHidden("test.00", hidden: true)
        XCTAssertFalse(model.canRedoOrganization)
    }
    func testMergeRenameAndRestoreAreReversibleTransactions() throws {
        let (model, _, cleanup) = try fixture(count: 3); defer { cleanup() }
        let original = model.layout
        model.editing = true
        model.drop("app:test.00", onto: "app:test.01", position: .center)
        let folder = try XCTUnwrap(model.layout.folders.first)
        XCTAssertEqual(folder.children, ["test.01", "test.00"])
        model.undoOrganization(); XCTAssertEqual(model.layout, original)
        model.redoOrganization(); XCTAssertEqual(model.layout.folders.first?.id, folder.id)
        model.beginRename(folder); model.folderNameDraft = "Tools"; model.finishRename()
        XCTAssertEqual(model.layout.folders.first?.title, "Tools")
        model.undoOrganization(); XCTAssertEqual(model.layout.folders.first?.title, folder.title)
        let beforeRestore = model.layout
        let beforeArrangement = model.activeArrangement
        var backup = original
        backup.backupPresentation = BackupPresentation(hiddenAppIDs: ["test.02"], fullscreen: .free, compact: .free)
        try model.restore(backup)
        XCTAssertEqual(model.activeArrangement, .free)
        XCTAssertTrue(model.preferences.hiddenAppIDs.contains("test.02"))
        model.undoOrganization()
        XCTAssertEqual(model.layout, beforeRestore)
        XCTAssertEqual(model.activeArrangement, beforeArrangement)
        XCTAssertTrue(model.preferences.hiddenAppIDs.isEmpty)
        model.redoOrganization()
        XCTAssertEqual(model.activeArrangement, .free)
        XCTAssertTrue(model.preferences.hiddenAppIDs.contains("test.02"))
    }

    func testHistoryPreservesManualBackupsAndParsesCurrentChangelog() throws {
        let (model, _, cleanup) = try fixture(); defer { cleanup() }
        let fm = FileManager.default
        for _ in 0..<25 { _ = try model.store.archiveCurrent() }
        try model.store.saveManualBackup(model.backupData())
        let history = try model.store.history()
        XCTAssertEqual(history.count, 26)
        XCTAssertEqual(history.filter(\.automatic).count, 25)
        let cleanupCandidates = try model.store.automaticHistoryToClean()
        XCTAssertEqual(cleanupCandidates.count, 5)
        XCTAssertTrue(cleanupCandidates.allSatisfy(\.automatic))
        let manual = try XCTUnwrap(history.first { !$0.automatic })
        XCTAssertFalse(cleanupCandidates.contains(manual))
        XCTAssertEqual(try LayoutStore.read(manual.url).pages, model.layout.pages)
        let symlink = manual.url.deletingLastPathComponent().appendingPathComponent("external.json")
        try fm.createSymbolicLink(at: symlink, withDestinationURL: manual.url)
        XCTAssertEqual(try model.store.history().count, 26)
        let notes = ReleaseNote.parse("# 3.13.0 — 2026-11-02\n\n- Current fixes\n\n# 3.12.2 — 2026-11-01\n\n- Previous fixes\n")
        XCTAssertEqual(notes.first?.title, "3.13.0 — 2026-11-02")
        XCTAssertEqual(notes.count, 2)
        XCTAssertTrue(notes.first?.body.contains("Current fixes") == true)
    }
    func testCustomGridReflowsWithoutRewritingStoredLayouts() throws {
        let (model, _, cleanup) = try fixture(); defer { cleanup() }
        let original = model.layout
        model.updatePreferences { $0.compactGridColumns = 4; $0.compactGridRows = 2; $0.navigationStyle = .paged }
        XCTAssertEqual(model.rootDisplayPages.map(\.count), [8,8,8,8,8])
        XCTAssertEqual(model.layout, original)
        model.goToPage(4); model.updatePreferences { $0.compactGridColumns = 12 }
        XCTAssertLessThan(model.pageIndex, model.pageCount)
        model.updatePreferences { $0.compactGridColumns = 0; $0.compactGridRows = 0 }
        XCTAssertEqual(model.rootDisplayPages, original.pages)
        XCTAssertEqual(model.layout, original)
    }
    func testBatchFolderPreservesAnchorAndUndoBothLayouts() throws {
        let (model, _, cleanup) = try fixture(); defer { cleanup() }
        let original = model.layout
        model.toggleMultiSelection()
        model.toggleItemSelection(.app("test.37")); model.toggleItemSelection(.app("test.39"))
        model.createFolderFromSelection()
        let folder = try XCTUnwrap(model.layout.folders.first)
        XCTAssertEqual(model.layout.pages[2][1].id, folder.id)
        XCTAssertEqual(folder.children, ["test.37", "test.39"])
        XCTAssertEqual(model.layout.otherDisplayLayout, original.otherDisplayLayout)
        XCTAssertEqual(model.layout.appIDs.sorted(), original.appIDs.sorted())
        model.finishRename(cancel: true); model.closeFolder(); model.undoOrganization()
        XCTAssertEqual(model.layout, original)
        model.redoOrganization(); XCTAssertEqual(model.layout.pages[2][1].id, folder.id)
    }
    func testBatchDropAndPageMoveAreSingleUndoTransactions() throws {
        let (model, _, cleanup) = try fixture(); defer { cleanup() }
        model.toggleMultiSelection()
        model.toggleItemSelection(.app("test.36")); model.toggleItemSelection(.app("test.39"))
        let before = model.layout
        model.beginInteractiveDrag("app:test.39")
        XCTAssertEqual(model.dragItems(startingAt: "app:test.39").count, 2)
        model.drop("app:test.39", onto: "app:test.37", position: .center)
        XCTAssertEqual(model.layout.folders.first?.children, ["test.37", "test.36", "test.39"])
        model.undoOrganization(); XCTAssertEqual(model.layout, before)
        model.editing = true
        let ids = model.layout.pages[2].map(\.id)
        model.movePage(identifiedBy: ids, to: 0)
        XCTAssertEqual(model.layout.pages[0].map(\.id), ids)
        XCTAssertEqual(model.layout.otherDisplayLayout, before.otherDisplayLayout)
        model.undoOrganization(); XCTAssertEqual(model.layout, before)
        model.movePage(identifiedBy: ["invalid"], to: 0)
        XCTAssertEqual(model.layout, before)
    }
    func testFoldersFollowTheMainBrowsingStyle() throws {
        let (model, _, cleanup) = try fixture(); defer { cleanup() }
        model.createFolder(containing: "test.39"); model.finishRename(cancel: true)
        let original = model.layout
        model.updatePreferences { $0.navigationStyle = .paged; $0.pagingDirection = .horizontal }
        XCTAssertNotNil(model.openFolderID)
        XCTAssertFalse(model.isContinuousScrolling); XCTAssertEqual(model.navigationDirection, .horizontal)
        // The globe has no folder view, so folders scroll vertically there.
        model.updatePreferences { $0.navigationStyle = .sphere }
        XCTAssertTrue(model.isContinuousScrolling); XCTAssertEqual(model.navigationDirection, .vertical)
        model.closeFolder()
        if model.editing { model.toggleEditing() } // Creating the folder started organizing.
        XCTAssertTrue(model.isSphereBrowsing)
        XCTAssertEqual(model.layout, original)
    }
    func testFoldersAndSearchKeepScrollingContinuouslyUnderFreePlacement() throws {
        let (model, _, cleanup) = try fixture(); defer { cleanup() }
        model.isFullscreen = false
        model.createFolder(containing: "test.39"); model.finishRename(cancel: true)
        for style in [LauncherNavigationStyle.paged, .sphere] {
            model.updatePreferences { $0.compactArrangement = .free; $0.navigationStyle = style; $0.pagingDirection = .horizontal }
            XCTAssertNotNil(model.openFolderID)
            XCTAssertTrue(model.isContinuousScrolling, style.rawValue)
            XCTAssertEqual(model.navigationDirection, .horizontal, style.rawValue)
        }
        model.closeFolder()
        XCTAssertTrue(model.usesFreePlacement); XCTAssertTrue(model.isContinuousScrolling)
        model.query = "App"
        XCTAssertTrue(model.isContinuousScrolling)
        model.query = ""
        // Without free placement the saved style applies again.
        model.updatePreferences { $0.compactArrangement = .grid; $0.navigationStyle = .paged }
        XCTAssertFalse(model.isContinuousScrolling)
    }
    func testChoosingTheGlobeLeavesFreePlacementAndKeepsPositions() throws {
        let (model, _, cleanup) = try fixture(); defer { cleanup() }
        model.isFullscreen = false
        model.chooseArrangement(.free)
        model.setFreePosition("app:test.00", x: 0.25, y: 0.75)
        let positions = model.layout.freePositions
        XCTAssertNotNil(positions)
        model.updatePreferences { $0.arrangement = .free; $0.navigationStyle = .sphere }
        XCTAssertEqual(model.effectiveNavigationStyle, .continuous, "settings must show what free placement really does")

        model.chooseNavigationStyle(.continuous)
        XCTAssertEqual(model.activeArrangement, .free, "continuous scrolling works with free placement")

        model.chooseNavigationStyle(.sphere)
        if model.editing { model.toggleEditing() }
        XCTAssertTrue(model.isSphereBrowsing)
        XCTAssertEqual(model.preferences.compactArrangement, .grid)
        XCTAssertEqual(model.preferences.arrangement, .free, "the other window mode keeps its own arrangement")
        XCTAssertEqual(model.layout.freePositions, positions)
    }
    func testRowLimitOnlyAppliesWhereTheSettingIsShown() throws {
        let (model, _, cleanup) = try fixture(); defer { cleanup() }
        model.isFullscreen = false
        model.updatePreferences { $0.compactGridRows = 5; $0.navigationStyle = .paged }
        XCTAssertEqual(model.requestedRows, 5)
        model.updatePreferences { $0.navigationStyle = .continuous; $0.pagingDirection = .horizontal }
        XCTAssertEqual(model.requestedRows, 5)
        model.updatePreferences { $0.pagingDirection = .vertical }
        XCTAssertEqual(model.requestedRows, 0); XCTAssertFalse(model.customGridEnabled)
        model.updatePreferences { $0.navigationStyle = .sphere }
        XCTAssertEqual(model.requestedRows, 0)
        XCTAssertEqual(model.preferences.compactGridRows, 5, "the saved value returns with paging")
    }
    func testSettingsPreviewsNeverRevealHiddenApps() throws {
        let (model, _, cleanup) = try fixture(); defer { cleanup() }
        XCTAssertTrue(model.previewApplications.contains { $0.id == "test.00" })
        model.setAppHidden("test.00", hidden: true)
        XCTAssertFalse(model.previewApplications.contains { $0.id == "test.00" })
        XCTAssertEqual(model.previewApplications.count, 39)
        XCTAssertEqual(model.visibleApplicationCount, 39)
    }
    func testSearchCategoryAndHiddenCacheInvalidation() throws {
        let (model, _, cleanup) = try fixture(); defer { cleanup() }
        _ = model.browsingLayout
        model.setAppHidden("test.00", hidden: true)
        XCTAssertFalse(model.browsingLayout.appIDs.contains("test.00"))
        model.query = "App"
        let category = try XCTUnwrap(model.availableSearchCategories.first)
        model.selectSearchCategory(category)
        XCTAssertEqual(model.results.count, model.count(for: category))
        XCTAssertFalse(model.results.contains { $0.id == "test.00" })
        model.query = ""; XCTAssertNil(model.searchCategory)
        model.setAppHidden("test.00", hidden: false)
        XCTAssertTrue(model.browsingLayout.appIDs.contains("test.00"))
    }

    func testBatchMoveIntoFolderAndPageKeepsAllAppsAndIsUndoable() throws {
        let (model, _, cleanup) = try fixture(); defer { cleanup() }
        model.createFolder(containing: "test.00"); model.finishRename(cancel: true); model.closeFolder()
        let folderID = try XCTUnwrap(model.layout.folders.first?.id)
        let before = model.layout
        model.toggleMultiSelection()
        model.toggleItemSelection(.app("test.37")); model.toggleItemSelection(.app("test.39"))
        model.moveSelection(toFolder: folderID)
        XCTAssertEqual(model.layout.folders.first?.children, ["test.00", "test.37", "test.39"])
        XCTAssertEqual(model.layout.appIDs.sorted(), before.appIDs.sorted())
        model.undoOrganization(); XCTAssertEqual(model.layout, before)
        if !model.multiSelectionActive { model.toggleMultiSelection() }
        model.toggleItemSelection(.app("test.37")); model.toggleItemSelection(.app("test.39"))
        model.moveSelection(toPage: 0)
        XCTAssertEqual(model.layout.appIDs.sorted(), before.appIDs.sorted())
        XCTAssertTrue(model.layout.pages[0].contains(.app("test.37")))
        model.undoOrganization(); XCTAssertEqual(model.layout, before)
    }

    func testDraggingEntersEditingWithoutStartingTheOrganizeJiggle() throws {
        let (model, _, cleanup) = try fixture(); defer { cleanup() }
        // A plain drag must enable drop targets without making every icon wobble.
        model.beginInteractiveDrag("app:test.00")
        XCTAssertTrue(model.editing)
        XCTAssertFalse(model.organizesExplicitly, "an implicit drag must not start the edit jiggle")
        model.endDrag()
        XCTAssertTrue(model.editing)
        XCTAssertFalse(model.organizesExplicitly)
        // Choosing organize mode deliberately does start it.
        model.toggleEditing()
        XCTAssertFalse(model.editing)
        XCTAssertFalse(model.organizesExplicitly)
        model.toggleEditing()
        XCTAssertTrue(model.editing)
        XCTAssertTrue(model.organizesExplicitly, "the Arrange menu toggle must start the edit jiggle")
        model.toggleEditing()
        XCTAssertFalse(model.editing)
        XCTAssertFalse(model.organizesExplicitly, "leaving organize mode must clear the jiggle state")
    }

    func testOrganizeDownloadedFirstAndSortByNameAreUndoable() throws {
        let (model, _, cleanup) = try fixture(); defer { cleanup() }
        let before = model.layout
        model.shuffleLayout()
        XCTAssertNotEqual(model.layout.allItems, before.allItems)
        model.sortByName()
        XCTAssertEqual(model.layout.appIDs, before.appIDs)
        model.organizeDownloadedFirst()
        XCTAssertEqual(model.layout.appIDs, before.appIDs)
        model.undoOrganization()
        model.undoOrganization()
        model.undoOrganization()
        XCTAssertEqual(model.layout, before)
    }

    func testSystemLastAppliesToPagedDisplayWithoutRewritingLayout() throws {
        let (model, _, cleanup) = try fixture(); defer { cleanup() }
        let systemApps = ["com.apple.finder", "com.apple.calculator"]
        let custom = model.layout
        // No system apps are installed in the fixture; verify the switch is a display-only no-op there.
        model.updatePreferences { $0.systemAppsLast = true }
        XCTAssertEqual(model.browsingLayout.allItems.map(\.id), custom.allItems.map(\.id))
        XCTAssertEqual(model.layout, custom, "the display partition never rewrites the saved layout")
        _ = systemApps
    }

    func testConvertCategoriesToManualLayoutIsValidAndUndoable() throws {
        let (model, _, cleanup) = try fixture(count: 12); defer { cleanup() }
        let originalManual = model.layout
        model.updatePreferences { $0.automaticCategories = true }
        XCTAssertTrue(model.preferences.automaticCategories)
        model.convertCategoriesToManualLayout()
        XCTAssertFalse(model.preferences.automaticCategories)
        XCTAssertFalse(model.layout.folders.isEmpty)
        XCTAssertTrue(model.layout.folders.allSatisfy { $0.id.hasPrefix("folder:") })
        XCTAssertNoThrow(try model.layout.validated())
        XCTAssertEqual(model.layout.appIDs.sorted(), originalManual.appIDs.sorted())
        XCTAssertEqual(model.layout.otherDisplayLayout, originalManual.otherDisplayLayout)
        model.undoOrganization()
        XCTAssertTrue(model.preferences.automaticCategories)
        XCTAssertEqual(model.layout, originalManual)
    }

    func testRecentLaunchesRemoveClearAndPreferencePersistence() throws {
        let (model, defaults, cleanup) = try fixture(count: 5); defer { cleanup() }
        model.recordRecentLaunch("test.00")
        model.recordRecentLaunch("test.02")
        XCTAssertEqual(model.recentApplications.map(\.id), ["test.02", "test.00"])
        model.removeRecentLaunch("test.02")
        XCTAssertEqual(model.recentApplications.map(\.id), ["test.00"])
        model.clearRecentLaunches()
        XCTAssertTrue(model.recentApplications.isEmpty)
        model.updatePreferences { $0.showRecentApps = false; $0.numberShortcutsEnabled = false }
        model.flushPreferences()
        let reloaded = PreferencesStore(defaults: defaults).load()
        XCTAssertFalse(reloaded.showRecentApps)
        XCTAssertFalse(reloaded.numberShortcutsEnabled)
    }

}
#endif
