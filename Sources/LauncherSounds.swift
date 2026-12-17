import AppKit

@MainActor
final class LauncherSounds {
    enum Event {
        case open, close, navigation, preview(String)
    }

    static let options: [(name: String, url: URL)] = {
        let directory = URL(fileURLWithPath: "/System/Library/Sounds", isDirectory: true)
        let files = (try? FileManager.default.contentsOfDirectory(
            at: directory, includingPropertiesForKeys: nil, options: .skipsHiddenFiles
        )) ?? []
        return files.filter { $0.pathExtension.lowercased() == "aiff" }.map { url in
            (name: url.deletingPathExtension().lastPathComponent, url: url)
        }.sorted { $0.name.localizedStandardCompare($1.name) == .orderedAscending }
    }()

    private let output: (URL, Float) -> Bool
    private var lastNavigation: ContinuousClock.Instant?

    init(output: @escaping (URL, Float) -> Bool) {
        self.output = output
    }

    convenience init() {
        var cache: [URL: NSSound] = [:]
        self.init { url, volume in
            guard let sound = cache[url] ?? NSSound(contentsOf: url, byReference: true) else { return false }
            cache[url] = sound
            if sound.isPlaying { sound.stop() }
            sound.currentTime = 0
            sound.volume = volume
            return sound.play()
        }
    }

    func play(_ event: Event, preferences: LauncherPreferences, at now: ContinuousClock.Instant = .now) {
        let name: String
        switch event {
        case let .preview(selection): name = selection
        case _ where !preferences.soundEffectsEnabled: return
        case .open: name = preferences.soundOpen
        case .close: name = preferences.soundClose
        case .navigation:
            if let lastNavigation, lastNavigation.duration(to: now) < .milliseconds(50) { return }
            name = preferences.soundNavigation
        }
        let volume = preferences.soundVolume
        guard volume.isFinite, volume > 0, let choice = Self.options.first(where: { $0.name == name }) else { return }
        if output(choice.url, Float(min(1, volume))), case .navigation = event {
            lastNavigation = now
        }
    }
}
