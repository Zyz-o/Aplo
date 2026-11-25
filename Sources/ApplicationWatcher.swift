import Foundation
import CoreServices

/// Main-queue FSEvents; one debounced rescan after an install burst, not one scan per file.
@MainActor final class ApplicationWatcher {
    /// Lower bound between two watcher-triggered rescans. Large installers and
    /// self-updaters write thousands of files; the trailing rescan still runs.
    static let minimumRescanInterval: TimeInterval = 4
    private static let quietPeriod: TimeInterval = 0.8
    private var stream: FSEventStreamRef?
    private var pending: DispatchWorkItem?
    private var lastFired: TimeInterval = -.infinity
    private let changed: () -> Void
    private let watchedPaths: [String]
    init(paths: [String], changed: @escaping () -> Void) {
        self.changed = changed
        self.watchedPaths = paths.map { URL(fileURLWithPath: $0).resolvingSymlinksInPath().standardizedFileURL.path }
        // The stream retains the watcher through its context, so a callback can never
        // reach a deallocated object; `stop()` invalidates the stream and drops the retain.
        var context = FSEventStreamContext(
            version: 0, info: Unmanaged.passUnretained(self).toOpaque(),
            retain: { info in
                guard let info else { return nil }
                _ = Unmanaged<ApplicationWatcher>.fromOpaque(info).retain()
                return info
            },
            release: { info in
                guard let info else { return }
                Unmanaged<ApplicationWatcher>.fromOpaque(info).release()
            },
            copyDescription: nil)
        // Watch an existing parent if ~/Applications has not been created yet.
        let roots = Set(watchedPaths.map { path in
            var url = URL(fileURLWithPath: path)
            while !FileManager.default.fileExists(atPath: url.path), url.path != "/" { url.deleteLastPathComponent() }
            return url.path
        })
        stream = FSEventStreamCreate(nil, { _, info, _, eventPaths, _, _ in
            guard let info else { return }
            let paths = (unsafeBitCast(eventPaths, to: NSArray.self) as? [String] ?? []).map { URL(fileURLWithPath: $0).standardizedFileURL.path }
            MainActor.assumeIsolated {
                let watcher = Unmanaged<ApplicationWatcher>.fromOpaque(info).takeUnretainedValue()
                if paths.contains(where: { event in watcher.watchedPaths.contains { ApplicationWatcher.isRelevant(event, root: $0) } }) {
                    watcher.schedule()
                }
            }
        }, &context, Array(roots) as CFArray, FSEventStreamEventId(kFSEventStreamEventIdSinceNow), 0.6,
        FSEventStreamCreateFlags(kFSEventStreamCreateFlagNoDefer | kFSEventStreamCreateFlagWatchRoot | kFSEventStreamCreateFlagUseCFTypes | kFSEventStreamCreateFlagFileEvents))
        if let stream {
            FSEventStreamSetDispatchQueue(stream, .main)
            if !FSEventStreamStart(stream) { stop() }
        }
    }

    /// Only bundle-level changes affect the catalog: an `.app` appearing, disappearing
    /// or being renamed, its `Contents/Info.plist` being replaced, or a non-hidden
    /// folder near the root changing. Writes deep inside a bundle (installers and
    /// self-updaters) and Finder's `.DS_Store` churn are ignored.
    nonisolated static func isRelevant(_ event: String, root: String) -> Bool {
        if event == root { return true }
        guard event.hasPrefix(root + "/") else { return false }
        let components = event.dropFirst(root.count + 1).split(separator: "/").map(String.init)
        guard let last = components.last else { return true }
        if let bundle = components.firstIndex(where: { $0.lowercased().hasSuffix(".app") }) {
            let inside = components[(bundle + 1)...]
            return inside.isEmpty || Array(inside) == ["Contents", "Info.plist"]
        }
        return components.count <= 2 && !last.hasPrefix(".")
    }

    private func schedule() {
        pending?.cancel()
        let now = ProcessInfo.processInfo.systemUptime
        let delay = max(Self.quietPeriod, lastFired + Self.minimumRescanInterval - now)
        let work = DispatchWorkItem { [weak self] in
            MainActor.assumeIsolated {
                guard let self else { return }
                self.lastFired = ProcessInfo.processInfo.systemUptime
                self.changed()
            }
        }
        pending = work; DispatchQueue.main.asyncAfter(deadline: .now() + delay, execute: work)
    }
    func stop() {
        pending?.cancel(); pending = nil
        if let stream { FSEventStreamStop(stream); FSEventStreamInvalidate(stream); FSEventStreamRelease(stream) }
        stream = nil
    }
}
