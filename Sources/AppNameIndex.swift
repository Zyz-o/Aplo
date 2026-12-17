import Foundation

struct AppNameIndex: Sendable {
    private let name: String
    private let initials: String
    private let reading: AppReading?

    init(_ name: String) {
        self.name = Self.normalize(name)

        // Collect word starts before folding case so both "Google Chrome" and "QuickTime" work.
        var starts = ""
        var previous: Character?
        for character in name {
            guard character.isLetter || character.isNumber else {
                previous = nil
                continue
            }
            if previous == nil || (character.isUppercase && previous?.isLowercase == true) {
                starts.append(character)
            }
            previous = character
        }
        initials = Self.normalize(starts)

        reading = AppReading(name)
    }

    static func normalize(_ text: String) -> String {
        text.folding(options: [.caseInsensitive, .diacriticInsensitive, .widthInsensitive], locale: nil)
            .filter { !$0.isWhitespace && $0 != "." && $0 != "-" && $0 != "_" }
    }

    func rank(for query: String, pinyinOverride: String?) -> Int? {
        guard let first = query.utf8.first else { return nil }
        let canMatchName = name.utf8.contains(first)
        if canMatchName {
            if name == query { return 7 }
            if name.hasPrefix(query) { return 6 }
            if initials == query { return 5 }
            if initials.hasPrefix(query) || name.contains(query) { return 4 }
        }

        // An exact reading like "wx" for 微信 beats scattered letters in "Weixin Tools".
        if let reading, first < 128 {
            let phoneticKey = pinyinOverride ?? query
            if reading.full == phoneticKey || reading.initials == phoneticKey { return 3 }
            if reading.full.hasPrefix(phoneticKey) || reading.initials.hasPrefix(phoneticKey) { return 2 }
            if reading.matches(phoneticKey) { return 1 }
        }

        // Don't turn an explicit lü into scattered l and u in an English title.
        guard canMatchName, pinyinOverride == nil else { return nil }
        // Shorter skips rank higher. For "gdr", Google Drive finishes before Google Calendar.
        var next = query.startIndex
        var rank = 0
        for character in name {
            if character == query[next] {
                query.formIndex(after: &next)
                if next == query.endIndex { return rank }
            } else {
                rank -= 1
            }
        }
        return nil
    }
}
