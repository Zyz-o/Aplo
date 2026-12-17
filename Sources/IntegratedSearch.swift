import Foundation
import os

struct PreparedSearchIndex: Sendable {
    let entries: [String: AppNameIndex]
    let appEntries: [String: [AppNameIndex]]
}

@MainActor final class IntegratedSearch {
    private(set) var entries: [String: AppNameIndex] = [:]
    private var appEntries: [String: [AppNameIndex]] = [:]

    func update(_ apps: [InstalledApp]) { install(Self.prepare(apps, reusing: entries)) }

    func install(_ prepared: PreparedSearchIndex) {
        entries = prepared.entries; appEntries = prepared.appEntries
    }

    nonisolated static func prepare(_ apps: [InstalledApp], reusing entries: [String: AppNameIndex]) -> PreparedSearchIndex {
        var next: [String: AppNameIndex] = [:]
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
                next[name] = AppNameIndex(name)
            }
        } else {
            let names = Array(missing)
            let batches = OSAllocatedUnfairLock(initialState: [String: AppNameIndex]())
            let workers = min(4, ProcessInfo.processInfo.activeProcessorCount)
            DispatchQueue.concurrentPerform(iterations: workers) { worker in
                var batch = [String: AppNameIndex]()
                for index in stride(from: worker, to: names.count, by: workers) {
                    let name = names[index]
                    batch[name] = AppNameIndex(name)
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
        let key = AppNameIndex.normalize(query)
        guard !key.isEmpty else { return [] }
        var variants: Set<String> = [key]
        var pinyinOverride: String?
        if query.unicodeScalars.contains(where: { $0.properties.isIdeographic }) {
            for transform in ["Traditional-Simplified", "Simplified-Traditional"] {
                if let variant = key.applyingTransform(StringTransform(transform), reverse: false) {
                    variants.insert(variant)
                }
            }
        } else if !query.utf8.allSatisfy({ $0 < 128 }) {
            // Keep München searchable as munchen, but keep lü and lu distinct in pinyin.
            let spelling = query.lowercased().precomposedStringWithCanonicalMapping
            let pinyin = spelling.replacingOccurrences(of: "([ln])[üǖǘǚǜ]", with: "$1v", options: .regularExpression)
            if pinyin != spelling { pinyinOverride = AppNameIndex.normalize(pinyin) }
        }
        return apps.enumerated().compactMap { index, app -> (index: Int, app: InstalledApp, rank: Int)? in
            var best: Int?
            for entry in appEntries[app.id] ?? [] {
                for variant in variants {
                    guard let rank = entry.rank(for: variant, pinyinOverride: pinyinOverride) else { continue }
                    best = max(best ?? rank, rank)
                }
            }
            return best.map { (index, app, $0) }
        }.sorted {
            $0.rank == $1.rank ? $0.index < $1.index : $0.rank > $1.rank
        }.map(\.app)
    }
}
