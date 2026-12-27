#if SWIFT_PACKAGE
import XCTest
import AppKit
import QuartzCore
@testable import Aplo

@MainActor final class SphereTests: XCTestCase {
    func testSpherePreferencePersistsAndLocalizes() {
        let domain = "local.aplo.sphere-prefs." + UUID().uuidString
        let defaults = UserDefaults(suiteName: domain)!
        defer { defaults.removePersistentDomain(forName: domain) }
        let store = PreferencesStore(defaults: defaults)

        var prefs = LauncherPreferences()
        prefs.navigationStyle = .sphere
        store.save(prefs)
        XCTAssertEqual(store.load().navigationStyle, .sphere)

        XCTAssertEqual(AppStrings.text("3D 球体", language: .english), "3D Globe")
        XCTAssertNotEqual(AppStrings.text("3D 球体", language: .traditional), "3D 球体")
    }

    func testFibonacciDistributionAndCrosshairTargetAlignment() {
        for count in [0, 1, 2, 18, 100] {
            let points = SphereProjectionEngine.fibonacciPoints(count: count)
            XCTAssertEqual(points.count, count)
            for p in points {
                let norm = sqrt(p.x * p.x + p.y * p.y + p.z * p.z)
                XCTAssertEqual(norm, 1.0, accuracy: 1e-6)
            }
        }

        let points = SphereProjectionEngine.fibonacciPoints(count: 64)
        var buffer = ContiguousArray<SphereProjectedNode>()
        let center = CGPoint(x: 480, y: 330)

        // Default orientation locks index 0 directly inside the center crosshair.
        let initialLock = SphereProjectionEngine.project(
            points: points, yaw: 0, pitch: 0, center: center, radius: 220, into: &buffer
        )
        XCTAssertEqual(initialLock, 0)
        XCTAssertEqual(buffer[0].sx, center.x, accuracy: 0.5)
        XCTAssertEqual(buffer[0].sy, center.y, accuracy: 0.5)

        // Target angles for sample nodes rotate each node squarely into the crosshair.
        for sample in [5, 17, 31, 48] {
            let angles = SphereProjectionEngine.targetAngles(for: points[sample])
            let lock = SphereProjectionEngine.project(
                points: points, yaw: angles.yaw, pitch: angles.pitch,
                center: center, radius: 220, into: &buffer
            )
            XCTAssertEqual(lock, sample, "Sample \(sample) should lock into center crosshair")
            XCTAssertEqual(buffer[sample].sx, center.x, accuracy: 1.5)
            XCTAssertEqual(buffer[sample].sy, center.y, accuracy: 1.5)
        }
    }

    /// A 960×660 globe in an off-screen window, without animation so every input applies at once.
    private func globe(showNames: Bool = true, reversed: Bool = false,
                       _ body: (LauncherSphereNSView, NSWindow, LauncherModel) throws -> Void) throws {
        _ = NSApplication.shared
        let fm = FileManager.default
        let root = fm.temporaryDirectory.appendingPathComponent("aplo-sphere-input-" + UUID().uuidString)
        defer { try? fm.removeItem(at: root) }
        for i in 0..<40 {
            let contents = root.appendingPathComponent("Apps/App\(i).app/Contents")
            try fm.createDirectory(at: contents, withIntermediateDirectories: true)
            let plist: [String: Any] = ["CFBundlePackageType": "APPL", "CFBundleIdentifier": String(format: "input.app.%02d", i),
                                        "CFBundleName": String(format: "App %02d", i)]
            try PropertyListSerialization.data(fromPropertyList: plist, format: .binary, options: 0)
                .write(to: contents.appendingPathComponent("Info.plist"))
        }
        let domain = "local.aplo.sphere-input." + UUID().uuidString
        let defaults = UserDefaults(suiteName: domain)!
        defer { defaults.removePersistentDomain(forName: domain) }
        var prefs = LauncherPreferences()
        prefs.automaticCategories = false; prefs.navigationStyle = .sphere; prefs.reversePaging = reversed
        PreferencesStore(defaults: defaults).save(prefs)
        let model = LauncherModel(catalog: AppCatalog(roots: [root.appendingPathComponent("Apps")], excludedRoots: []),
                                  store: LayoutStore(url: root.appendingPathComponent("layout.json")), defaults: defaults)
        model.refresh(resetSearch: false)
        let frame = NSRect(x: 0, y: 0, width: 960, height: 660)
        let window = NSWindow(contentRect: frame, styleMask: .borderless, backing: .buffered, defer: false)
        window.isReleasedWhenClosed = false
        defer { window.close() }
        let view = LauncherSphereNSView(model: model)
        view.frame = frame; window.contentView = view
        view.configure(items: model.containerItems, isDark: true, reduceMotion: true, showNames: showNames, sensitivity: 1.6)
        view.layoutSubtreeIfNeeded()
        try body(view, window, model)
        model.flushPreferences()
    }
    /// Where the icon that starts in the center is drawn now. The view is flipped: larger y is lower.
    private func frontIcon(_ view: LauncherSphereNSView) -> CGPoint {
        var nodes = ContiguousArray<SphereProjectedNode>()
        SphereProjectionEngine.project(points: SphereProjectionEngine.fibonacciPoints(count: 40), yaw: view.yaw, pitch: view.pitch,
                                       center: .zero, radius: 200, into: &nodes)
        return CGPoint(x: nodes[0].sx, y: nodes[0].sy)
    }
    private func scroll(_ view: LauncherSphereNSView, dx: Int32, dy: Int32) throws -> NSEvent {
        let cg = try XCTUnwrap(CGEvent(scrollWheelEvent2Source: nil, units: .pixel, wheelCount: 2, wheel1: dy, wheel2: dx, wheel3: 0))
        let event = try XCTUnwrap(NSEvent(cgEvent: cg))
        view.scrollWheel(with: event)
        return event
    }
    private func mouse(_ type: NSEvent.EventType, _ x: CGFloat, _ y: CGFloat, _ window: NSWindow) throws -> NSEvent {
        // Window coordinates start at the bottom left.
        try XCTUnwrap(NSEvent.mouseEvent(with: type, location: NSPoint(x: x, y: y), modifierFlags: [], timestamp: 0,
                                         windowNumber: window.windowNumber, context: nil, eventNumber: 0, clickCount: 1, pressure: 0))
    }

    func testArrowKeysBringTheIconInThatDirectionToTheCenter() throws {
        // The icon that was in the center leaves toward the opposite side.
        for (dx, dy) in [(1.0, 0.0), (-1, 0), (0, 1), (0, -1)] {
            try globe { view, _, _ in
                view.nudge(dx: dx, dy: dy)
                let old = self.frontIcon(view)
                if dx != 0 { XCTAssertLessThan(old.x * dx, -20, "horizontal \(dx)") }
                if dy != 0 { XCTAssertLessThan(old.y * dy, -20, "vertical \(dy)") }
            }
        }
    }
    func testScrollingAndDraggingMoveTheSurfaceWithTheFingers() throws {
        try globe { view, _, _ in
            let event = try self.scroll(view, dx: 60, dy: 0)
            XCTAssertGreaterThan(self.frontIcon(view).x * event.scrollingDeltaX, 0)
        }
        try globe { view, _, _ in
            let event = try self.scroll(view, dx: 0, dy: 60)
            XCTAssertNotEqual(event.scrollingDeltaY, 0)
            XCTAssertGreaterThan(self.frontIcon(view).y * event.scrollingDeltaY, 0, "a positive delta moves content down")
        }
        try globe { view, window, _ in
            view.mouseDown(with: try self.mouse(.leftMouseDown, 480, 330, window))
            view.mouseDragged(with: try self.mouse(.leftMouseDragged, 540, 270, window))
            XCTAssertGreaterThan(self.frontIcon(view).x, 0); XCTAssertGreaterThan(self.frontIcon(view).y, 0)
        }
    }
    func testReverseSwipeTurnsTheGlobeTheOtherWay() throws {
        try globe(reversed: true) { view, _, _ in
            let event = try self.scroll(view, dx: 60, dy: 60)
            XCTAssertLessThan(self.frontIcon(view).x * event.scrollingDeltaX, 0)
            XCTAssertLessThan(self.frontIcon(view).y * event.scrollingDeltaY, 0)
        }
    }
    func testHoveringNamesTheAppOnlyWhenNamesAreHidden() throws {
        try globe(showNames: false) { view, window, model in
            view.mouseMoved(with: try self.mouse(.mouseMoved, 480, 330, window))
            XCTAssertEqual(view.toolTip, model.name(for: model.containerItems[0]))
            view.mouseMoved(with: try self.mouse(.mouseMoved, 5, 5, window))
            XCTAssertNil(view.toolTip)
        }
        try globe { view, window, _ in
            view.mouseMoved(with: try self.mouse(.mouseMoved, 480, 330, window))
            XCTAssertNil(view.toolTip)
        }
    }

    func testSphereRenderFluencyBenchmark() throws {
        _ = NSApplication.shared
        let fm = FileManager.default
        let root = fm.temporaryDirectory.appendingPathComponent("aplo-sphere-bench-" + UUID().uuidString)
        let appsDir = root.appendingPathComponent("Apps")
        try fm.createDirectory(at: appsDir, withIntermediateDirectories: true)
        defer { try? fm.removeItem(at: root) }

        let totalApps = 150
        for i in 0..<totalApps {
            let contents = appsDir.appendingPathComponent("BenchApp\(i).app/Contents")
            try fm.createDirectory(at: contents, withIntermediateDirectories: true)
            let plist: [String: Any] = [
                "CFBundlePackageType": "APPL",
                "CFBundleIdentifier": String(format: "bench.app.%03d", i),
                "CFBundleName": String(format: "App %03d", i)
            ]
            let data = try PropertyListSerialization.data(fromPropertyList: plist, format: .binary, options: 0)
            try data.write(to: contents.appendingPathComponent("Info.plist"))
        }

        let domain = "local.aplo.sphere-bench." + UUID().uuidString
        let defaults = UserDefaults(suiteName: domain)!
        defer { defaults.removePersistentDomain(forName: domain) }
        var prefs = LauncherPreferences()
        prefs.automaticCategories = false
        prefs.navigationStyle = .sphere
        prefs.appearance = .dark
        PreferencesStore(defaults: defaults).save(prefs)

        let model = LauncherModel(
            catalog: AppCatalog(roots: [appsDir], excludedRoots: []),
            store: LayoutStore(url: root.appendingPathComponent("layout.json")),
            defaults: defaults
        )
        model.refresh(resetSearch: false)
        XCTAssertTrue(model.isSphereBrowsing)
        XCTAssertEqual(model.containerItems.count, totalApps)

        let configs: [(label: String, count: Int, size: CGSize)] = [
            ("Compact 960x660 · 60 apps", 60, CGSize(width: 960, height: 660)),
            ("Compact 960x660 · 100 apps", 100, CGSize(width: 960, height: 660)),
            ("Fullscreen 1440x900 · 150 apps", 150, CGSize(width: 1440, height: 900))
        ]

        for cfg in configs {
            let frame = NSRect(origin: .zero, size: cfg.size)
            let window = NSWindow(contentRect: frame, styleMask: .borderless, backing: .buffered, defer: false)
            window.isReleasedWhenClosed = false
            window.appearance = NSAppearance(named: .darkAqua)
            defer { window.close() }

            let view = LauncherSphereNSView(model: model)
            view.frame = frame
            window.contentView = view
            view.configure(
                items: Array(model.containerItems.prefix(cfg.count)),
                isDark: true,
                reduceMotion: false,
                showNames: true,
                sensitivity: 1.6
            )
            window.layoutIfNeeded()
            view.layoutSubtreeIfNeeded()

            // Warm-up 15 frames before recording samples.
            for _ in 0..<15 { _ = view.benchmarkFrameStep() }

            let sampleCount = 300
            var timesMs: [Double] = []
            timesMs.reserveCapacity(sampleCount)
            for _ in 0..<sampleCount {
                timesMs.append(view.benchmarkFrameStep() * 1000.0)
            }
            let sorted = timesMs.sorted()
            let avg = timesMs.reduce(0, +) / Double(sampleCount)
            let p95 = sorted[Int(Double(sampleCount - 1) * 0.95)]
            let p99 = sorted[Int(Double(sampleCount - 1) * 0.99)]
            let worst = sorted.last ?? 0
            let under120Hz = Double(timesMs.filter { $0 <= 8.33 }.count) / Double(sampleCount) * 100.0
            let under60Hz = Double(timesMs.filter { $0 <= 16.67 }.count) / Double(sampleCount) * 100.0

            print(String(
                format: "[SPHERE BENCH] %@ -> avg: %.3f ms | P95: %.3f ms | P99: %.3f ms | max: %.3f ms | <=8.33ms(120Hz): %.1f%% | <=16.67ms(60Hz): %.1f%%",
                cfg.label, avg, p95, p99, worst, under120Hz, under60Hz
            ))

            // Even in Debug build with 150 app layers, P95 must stay well inside 120Hz budget (8.33ms).
            XCTAssertLessThan(p95, 8.33, "\(cfg.label) P95 exceeded 120Hz budget: \(p95) ms")
            XCTAssertLessThan(avg, 5.0, "\(cfg.label) average frame time too high: \(avg) ms")
        }
    }
}
#endif
