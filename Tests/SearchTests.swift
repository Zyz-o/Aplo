#if SWIFT_PACKAGE
@testable import Aplo
#endif
import Foundation

#if !SWIFT_PACKAGE
@main
#endif
 struct SearchTests {
    @MainActor static func main() {
        let apps = ["微信", "Google Chrome", "Weixin Tools", "WPS Office", "百度网盘"].enumerated().map {
            InstalledApp(id: "test.\($0.offset)", name: $0.element,
                         url: URL(fileURLWithPath: "/tmp/\($0.offset).app"), bundleIdentifier: nil)
        }
        let search = IntegratedSearch()
        search.update(apps)
        func expect(_ condition: Bool, _ message: String) {
            precondition(condition, message)
            print("PASS: \(message)")
        }
        func names(_ query: String) -> [String] { search.matching(apps, query: query).map(\.name) }
        expect(names("微信").first == "微信", "Chinese original name matches")
        expect(names("weixin").contains("微信"), "full pinyin finds WeChat")
        expect(names("wx").contains("微信"), "pinyin initials find WeChat")
        expect(names("bdwp").contains("百度网盘"), "four-character pinyin initials match")
        expect(names("gc").first == "Google Chrome", "English initials find Chrome")
        expect(names("gchr").first == "Google Chrome", "non-contiguous letters find Chrome")
        expect(names("CHROME").first == "Google Chrome", "English matches ignore case")
        expect(names("Weixin").first == "Weixin Tools", "original names rank above transliterations")
        expect(names(" ") == apps.map(\.name), "empty search retains inventory order")
        expect(names("zzzzzz").isEmpty, "unmatched query returns no application")
        search.update(Array(apps.dropFirst()))
        expect(!search.matching(apps, query: "wx").contains(where: { $0.name == "微信" }), "removed names leave the search index")
        expect(names("百度網盤").contains("百度网盘"), "Traditional query finds a Simplified application name")
        let traditionalApp = InstalledApp(id: "traditional", name: "備忘錄", url: URL(fileURLWithPath: "/tmp/Traditional.app"), bundleIdentifier: nil)
        search.update([traditionalApp])
        expect(search.matching([traditionalApp], query: "备忘录").first?.id == "traditional", "Simplified query finds a Traditional application name")
        expect(search.matching([traditionalApp], query: "备录").first?.id == "traditional", "script conversion preserves in-order matching")
        let nativeApp = InstalledApp(id: "activity", name: "活动监视器", url: URL(fileURLWithPath: "/tmp/Activity Monitor.app"), bundleIdentifier: "com.apple.ActivityMonitor", searchAliases: ["Activity Monitor"])
        search.update([nativeApp])
        expect(search.matching([nativeApp], query: "Activity Monitor").first?.id == "activity", "English original names find translated system applications")
        expect(search.matching([nativeApp], query: "huodong").first?.id == "activity", "translated system application names support pinyin search")
        expect(search.matching([nativeApp], query: "活动").count == 1, "localized-name and alias matches do not duplicate an application")

        let more = ["Weixin Tools", "微信", "QQ音乐", "カメラ", "한글", "Google Chrome",
                    "Google Calendar", "Google Drive", "Visual Studio Code", "Café", "C++", "C#",
                    "绿色", "行程", "照片", "语音备忘录", "投屏", "录屏"].map { name in
            InstalledApp(id: name, name: name, url: URL(fileURLWithPath: "/tmp/\(name).app"), bundleIdentifier: nil)
        }
        search.update(more)
        func results(_ query: String) -> [String] { search.matching(more, query: query).map(\.name) }
        expect(results("wx").first == "微信", "exact initials beat scattered letters")
        expect(results("qqyy").first == "QQ音乐", "Latin letters combine with pinyin initials")
        expect(results("qqyinyue").first == "QQ音乐", "Latin letters combine with full pinyin")
        expect(results("kamera").contains("カメラ"), "kana can be found by its Latin reading")
        expect(results("hangeul").contains("한글"), "Hangul can be found by its Latin reading")
        expect(results("Ｇ.Ｃ.") == ["Google Chrome", "Google Calendar"], "equal word initials retain input order")
        expect(results("gdr").first == "Google Drive", "fewer skipped letters rank higher")
        expect(results("lǜsè").contains("绿色") && results("lvse").contains("绿色"), "pinyin accepts ü and v")
        expect(results("lü") == ["绿色"], "pinyin keeps lü distinct from lu")
        expect(results("tp").contains("投屏") && results("luping").contains("录屏"), "screen tools use píng")
        expect(!results("ap").contains("照片"), "search cannot start inside a pinyin syllable")
        expect(results("beiwang").contains("语音备忘录"), "later pinyin syllables remain searchable")
        expect(results("vs-code").first == "Visual Studio Code", "a separated abbreviation matches in order")
        expect(results("cafe").first == "Café", "accents are optional")
        expect(results("C++") == ["C++"], "significant symbols distinguish application names")
        expect(results("._-").isEmpty, "separators alone do not match every app")
        print("All Aplo search checks passed.")
    }
}
