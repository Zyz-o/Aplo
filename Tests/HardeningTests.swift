import XCTest
@testable import Aplo

final class HardeningTests: XCTestCase {
    func testWatcherIgnoresDeepBundleWritesAndFinderChurn() {
        let root = "/Applications"
        XCTAssertTrue(ApplicationWatcher.isRelevant("/Applications", root: root))
        XCTAssertTrue(ApplicationWatcher.isRelevant("/Applications/Foo.app", root: root))
        XCTAssertTrue(ApplicationWatcher.isRelevant("/Applications/Foo.app/Contents/Info.plist", root: root))
        XCTAssertTrue(ApplicationWatcher.isRelevant("/Applications/Utilities/Bar.app", root: root))
        XCTAssertTrue(ApplicationWatcher.isRelevant("/Applications/Utilities", root: root))
        XCTAssertFalse(ApplicationWatcher.isRelevant("/Applications/Foo.app/Contents/Frameworks/X.framework/X", root: root))
        XCTAssertFalse(ApplicationWatcher.isRelevant("/Applications/.DS_Store", root: root))
        XCTAssertFalse(ApplicationWatcher.isRelevant("/Applications/Adobe/Shared/Deep/resource.dat", root: root))
        XCTAssertFalse(ApplicationWatcher.isRelevant("/ApplicationsOther/Foo.app", root: root))
    }

    func testMachOArchitecturesReadsThinAndUniversalHeaders() {
        // Thin 64-bit arm64 (little-endian header).
        let thin = Data([0xCF, 0xFA, 0xED, 0xFE, 0x0C, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x00])
        XCTAssertEqual(MachOArchitectures.parse(thin), ["arm64"])
        // Universal: x86_64 + arm64e (big-endian fat header, 20-byte entries).
        var fat = Data([0xCA, 0xFE, 0xBA, 0xBE, 0, 0, 0, 2])
        fat += Data([0x01, 0, 0, 0x07, 0, 0, 0, 0x03]) + Data(count: 12)
        fat += Data([0x01, 0, 0, 0x0C, 0, 0, 0, 0x02]) + Data(count: 12)
        XCTAssertEqual(MachOArchitectures.parse(fat), ["x86_64", "arm64e"])
        XCTAssertNil(MachOArchitectures.parse(Data("#!/bin/sh\n".utf8)))
    }

    func testIconCacheGrowsWithInventoryWithinBounds() {
        XCTAssertEqual(IconProvider.cacheLimits(applicationCount: 0).count, 160)
        XCTAssertEqual(IconProvider.cacheLimits(applicationCount: 0).bytes, 48 * 1024 * 1024)
        XCTAssertEqual(IconProvider.cacheLimits(applicationCount: 400).count, 464)
        XCTAssertEqual(IconProvider.cacheLimits(applicationCount: 100_000).bytes, 256 * 1024 * 1024)
    }

    func testLayoutWriterCoalescesAndFlushes() throws {
        let root = FileManager.default.temporaryDirectory.appendingPathComponent("AploWriter-" + UUID().uuidString)
        defer { try? FileManager.default.removeItem(at: root) }
        let store = LayoutStore(url: root.appendingPathComponent("layout.json"))
        let writer = LayoutWriter(store: store) { error in XCTFail("unexpected write failure: \(error)") }
        let first = LauncherLayout(pages: [[.app("a")]])
        let last = LauncherLayout(pages: [[.app("b"), .app("a")]])
        writer.enqueue(first); writer.enqueue(last)
        XCTAssertTrue(writer.hasPendingWrite)
        writer.flush()
        XCTAssertFalse(writer.hasPendingWrite)
        XCTAssertEqual(try store.load(), last)
    }

    @MainActor func testHotCornerIncludesOuterEdges() {
        let screen = NSRect(x: 0, y: 0, width: 1440, height: 900)
        XCTAssertTrue(HotCornerController.contains(NSPoint(x: 1440, y: 900), screen: screen, corner: "topRight"))
        XCTAssertTrue(HotCornerController.contains(NSPoint(x: 1436, y: 896), screen: screen, corner: "topRight"))
        XCTAssertFalse(HotCornerController.contains(NSPoint(x: 1430, y: 890), screen: screen, corner: "topRight"))
        XCTAssertTrue(HotCornerController.contains(NSPoint(x: 0, y: 0), screen: screen, corner: "bottomLeft"))
        XCTAssertTrue(HotCornerController.contains(NSPoint(x: 1440, y: 0), screen: screen, corner: "bottomRight"))
    }

    @MainActor func testIconProviderTrimForBackgroundDropsCacheWithoutBreakingReload() {
        let provider = IconProvider()
        let path = "/System/Library/CoreServices/Finder.app"
        _ = provider.icon(path: path, pixelSize: 128, notifying: nil, prewarm: false)
        provider.trimForBackground()
        XCTAssertEqual(provider.cachedIdentity(path: path), ObjectIdentifier(IconProvider.pendingIcon))
    }
}
