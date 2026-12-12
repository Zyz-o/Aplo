import Foundation
import os

struct PreparedSearchIndex: Sendable {
    let entries: [String: SearchIndexEntry]
    let appEntries: [String: [SearchIndexEntry]]
}

// Adapter for the LaunchNext search sources. See THIRD_PARTY_NOTICES.md.
@MainActor final class IntegratedSearch {
    private(set) var entries: [String: SearchIndexEntry] = [:]
    private var appEntries: [String: [SearchIndexEntry]] = [:]
    private let matcher = FuzzyMatcher()

    func update(_ apps: [InstalledApp]) { install(Self.prepare(apps, reusing: entries)) }

    func install(_ prepared: PreparedSearchIndex) {
        entries = prepared.entries; appEntries = prepared.appEntries
    }

    nonisolated static func prepare(_ apps: [InstalledApp], reusing entries: [String: SearchIndexEntry]) -> PreparedSearchIndex {
        var next: [String: SearchIndexEntry] = [:]
        var missing = Set<String>()
        for app in apps {
            for name in [app.name] + app.searchAliases {
                if let cached = entries[name] { next[name] = cached }
                else { missing.insert(name) }
            }
        }
        // Tokenization is independent per name. Keep warm refreshes and small batches serial.
        if missing.count < 32 {
            for name in missing {
                next[name] = SearchIndexEntry(displayName: name, prepareTransliteration: true)
            }
        } else {
            let names = Array(missing)
            let batches = OSAllocatedUnfairLock(initialState: [String: SearchIndexEntry]())
            let workers = min(4, ProcessInfo.processInfo.activeProcessorCount)
            DispatchQueue.concurrentPerform(iterations: workers) { worker in
                var batch = [String: SearchIndexEntry]()
                for index in stride(from: worker, to: names.count, by: workers) {
                    let name = names[index]
                    batch[name] = SearchIndexEntry(displayName: name, prepareTransliteration: true)
                }
                batches.withLock { [batch] in $0.merge(batch) { current, _ in current } }
            }
            next.merge(batches.withLock { $0 }) { current, _ in current }
        }
        let appEntries = Dictionary(apps.map { app in
            (app.id, ([app.name] + app.searchAliases).compactMap { next[$0] })
        }, uniquingKeysWith: { first, _ in first })
        return PreparedSearchIndex(entries: next, appEntries: appEntries)
    }

    func matching(_ apps: [InstalledApp], query: String) -> [InstalledApp] {
        guard !query.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty else { return apps }
        let variants = Set([query,
            query.applyingTransform(StringTransform("Traditional-Simplified"), reverse: false) ?? query,
            query.applyingTransform(StringTransform("Simplified-Traditional"), reverse: false) ?? query].map(SearchIndexEntry.normalize))
        return apps.enumerated().compactMap { index, app -> (Int, InstalledApp, SearchMatch)? in
            var best: SearchMatch?
            for entry in appEntries[app.id] ?? [] {
                for variant in variants {
                    guard let score = matcher.score(normalizedQuery: variant, entry: entry) else { continue }
                    if let previous = best {
                        if score.source.rawValue > previous.source.rawValue ||
                            (score.source.rawValue == previous.source.rawValue && score.score > previous.score) { best = score }
                    } else { best = score }
                }
            }
            guard let match = best else { return nil }
            return (index, app, match)
        }.sorted {
            if $0.2.source.rawValue != $1.2.source.rawValue { return $0.2.source.rawValue > $1.2.source.rawValue }
            if $0.2.score != $1.2.score { return $0.2.score > $1.2.score }
            return $0.0 < $1.0
        }.map { $0.1 }
    }
}
