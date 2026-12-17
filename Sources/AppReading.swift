import Foundation

struct AppReading: Sendable {
    let full: String
    let initials: String
    private let syllables: [String]

    init?(_ name: String) {
        guard name.utf8.contains(where: { $0 >= 0x80 }) else { return nil }
        let text = name.precomposedStringWithCompatibilityMapping
        let japanese = text.unicodeScalars.contains {
            (0x3041...0x3096).contains($0.value) || (0x30A1...0x30FA).contains($0.value)
        }
        guard japanese || text.unicodeScalars.contains(where: {
            $0.properties.isIdeographic || (0xAC00...0xD7A3).contains($0.value)
        }) else { return nil }

        // Give the tokenizer a consistent Chinese dictionary for both scripts.
        let source = japanese ? text :
            text.applyingTransform(StringTransform("Traditional-Simplified"), reverse: false) ?? text
        let locale = Locale(identifier: japanese ? "ja" : "zh-Hans")
        let range = CFRange(location: 0, length: source.utf16.count)
        guard let tokenizer = CFStringTokenizerCreate(nil, source as CFString, range,
                                                      kCFStringTokenizerUnitWord, locale as CFLocale) else { return nil }

        var parts: [String] = []
        var abbreviation = ""
        var hasPinyin = false
        while !CFStringTokenizerAdvanceToNextToken(tokenizer).isEmpty {
            let span = CFStringTokenizerGetCurrentTokenRange(tokenizer)
            let word = (source as NSString).substring(with: NSRange(location: span.location, length: span.length))
            let latin = CFStringTokenizerCopyCurrentTokenAttribute(
                tokenizer, kCFStringTokenizerAttributeLatinTranscription
            ) as? String
            if !japanese && word.unicodeScalars.contains(where: { $0.properties.isIdeographic }) {
                let pinyin = Self.pinyin(word, reading: latin)
                parts += pinyin
                abbreviation += String(pinyin.compactMap(\.first))
                hasPinyin = hasPinyin || !pinyin.isEmpty
            } else {
                let reading = word.utf8.allSatisfy { $0 < 0x80 } ? word : latin ?? word
                let part = reading.folding(options: .diacriticInsensitive, locale: nil).lowercased()
                    .filter { $0.isASCII && ($0.isLetter || $0.isNumber) }
                if !part.isEmpty { parts.append(part) }
                abbreviation += part
            }
        }
        guard !parts.isEmpty else { return nil }
        syllables = parts
        full = parts.joined()
        initials = hasPinyin ? abbreviation : ""
    }

    // Only start inside a reading at a syllable boundary. "gc" in "xingcheng" is incidental.
    func matches(_ query: String) -> Bool {
        guard let first = query.utf8.first, first < 128, initials.utf8.contains(first) else { return false }
        if initials.contains(query) { return true }
        var rest = full.utf8[...]
        for syllable in syllables {
            if rest.starts(with: query.utf8) { return true }
            rest = rest.dropFirst(syllable.utf8.count)
        }
        return false
    }

    private static func pinyin(_ word: String, reading: String?) -> [String] {
        // The system may tokenize 投屏 and 录屏 with a standalone 屏 read as bǐng.
        if word == "屏" { return ["ping"] }
        // Word-level readings disambiguate 音乐 and 银行. Tone numbers mark syllable boundaries.
        let numbered = reading?.applyingTransform(StringTransform("Latin-NumericPinyin"), reverse: false) ?? ""
        let parts = numbered.lowercased().split { !$0.isASCII || !$0.isLetter }.map(String.init)
        if parts.count == word.count && !parts.dropFirst().contains(where: { "aeiouv".contains($0.prefix(1)) }) {
            return parts
        }
        // A consonant can attach to the preceding syllable (办公 becomes bang-ong).
        // Use the per-character boundaries only if they preserve the contextual reading.
        let plain = word.applyingTransform(.mandarinToLatin, reverse: false) ?? ""
        let separate = plain.folding(options: .diacriticInsensitive, locale: nil).lowercased()
            .split { !$0.isASCII || !$0.isLetter }.map(String.init)
        return parts.isEmpty || separate.joined() == parts.joined() ? separate : parts
    }
}
