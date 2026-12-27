#if SWIFT_PACKAGE
import XCTest
import Carbon
@testable import Aplo

final class LocalizationTests: XCTestCase {
    func testInterpolatedMessagesUseEnglishTemplatesAndKeepPayloads() {
        let detail = "系统错误 %@；文件夹名称不能为空。"
        let app = "无法打开 中文 App %@"
        let cases: [(LocalizedMessage, String)] = [
            ("已导入 \(12) 个应用，跳过 \(3) 个未安装项目；原布局已备份。", "Imported 12 apps; skipped 3 missing items. The previous layout was backed up."),
            ("无法保存布局：\(detail)", "Unable to save layout: " + detail),
            ("操作未完成：\(detail)", "Operation not completed: " + detail),
            ("导出失败：\(detail)", "Export failed: " + detail),
            ("“\(app)”已被移动或卸载，列表已刷新。", "“" + app + "” was moved or removed. The app list was refreshed."),
            ("无法打开“\(app)”，请检查应用是否完整或有权限运行。", "Unable to open “" + app + "”. Check the app is complete and permitted to run.")
        ]
        XCTAssertEqual(LocalizedMessage.verbatim(detail).localized(language: .english), detail)
        for (message, expected) in cases { XCTAssertEqual(message.localized(language: .english), expected) }
    }
    func testExistingNotificationFollowsLanguageChangesWithoutTranslatingAppName() {
        let app = "应用 軟體 %@"
        let message: LocalizedMessage = "无法打开“\(app)”，请检查应用是否完整或有权限运行。"
        XCTAssertEqual(message.localized(language: .chinese), "无法打开“" + app + "”，请检查应用是否完整或有权限运行。")
        XCTAssertEqual(message.localized(language: .traditional), "無法打開“" + app + "”，請檢查應用是否完整或有權限運行。")
        XCTAssertTrue(message.localized(language: .english).contains(app))
        let empty: LocalizedMessage = "文件夹名称不能为空。"
        XCTAssertEqual(empty.localized(language: .english), "Folder name cannot be empty.")
    }
    func testRecordedAndLegacyShortcutsRenderUsingCurrentLanguage() throws {
        let encoder = JSONEncoder(); encoder.outputFormatting = .sortedKeys
        for name in ["空格", "Space"] {
            let shortcut = ShortcutBinding(keyCode: UInt32(kVK_Space), modifiers: UInt32(controlKey | optionKey), keyName: name)
            let original = try encoder.encode(shortcut)
            XCTAssertEqual(shortcut.localizedDisplayName(language: .english), "⌃⌥Space")
            XCTAssertEqual(shortcut.localizedDisplayName(language: .chinese), "⌃⌥空格")
            XCTAssertEqual(try encoder.encode(shortcut), original)
            let message: LocalizedMessage = "快捷键已设为 \(shortcut)。"
            XCTAssertEqual(message.localized(language: .english), "Shortcut set to ⌃⌥Space.")
            XCTAssertEqual(message.localized(language: .chinese), "快捷键已设为 ⌃⌥空格。")
        }
        let enter = ShortcutBinding(keyCode: UInt32(kVK_Return), modifiers: UInt32(cmdKey), keyName: "回车")
        XCTAssertEqual(enter.localizedDisplayName(language: .english), "⌘Return")
    }
    func testNewInterfaceStringsHaveEnglishEntries() {
        for key in [
            "小窗口", "全屏", "网格密度", "行数", "不启用", "多选应用", "批量移动或合并",
            "反向滑动", "需先选择“分页切换”", "需先打开“启用滑动翻页”", "需先选择“分页切换”或“3D 球体”",
            "自动沿用原布局密度。自定义列数只改变显示，不改写原布局。", "已切回网格排列，自由放置的位置仍会保留。",
            "当前窗口正在使用“自由放置”，只能连续滚动。选择“分页切换”或“3D 球体”会切回网格排列，图标位置会保留。",
            "重置 F4、热角、滚动、放大、动画、触控板震动、数字快捷键和音效。保留自定义呼出快捷键。",
            "方向键转到对应方向的应用，Tab / Shift＋Tab 向右或向左多转一些，回车打开正中的应用，⌘1–⌘9 直接打开，⌃⌘F 切换显示方式，Esc 逐层返回或收起。",
            "锁定当前登录会话。", "屏幕热角", "F4 备选呼出键", "显示最近使用", "清空最近使用",
            "从最近使用中移除", "隐藏最近使用栏", "将自动分类转为手动文件夹", "⌘1–⌘9 快速打开前九项",
            "已转为手动文件夹布局，可直接拖动微调；按 ⌘Z 可撤销。",
            "已隐藏", "返回", "手动微调", "当前页", "已拷贝",
            "⌃⌘F 随时切换。小窗口可拖动顶部移动、拖动右下角缩放，按屏幕记住位置。",
            "窗口模式、程序坞入口与界面语言", "毛玻璃背景、主题配色与应用名称字体",
            "图标文字比例、排列方式与网格密度", "全局呼出键、滚动手势、动效与界面音效",
            "卸载工具、自动分类与隐藏应用管理", "自动备份历史、布局快照导出与旧版导入",
            "版本检查、开源许可与更新记录", "当前窗口模式",
            "已切换为全屏启动台。", "已切换为居中小面板。", "小面板位置与大小已重置。",
            "最近使用记录已清空。", "已恢复本页默认设置。", "备份列表已刷新。", "触控板震动反馈",
            "布局已恢复；备份快捷键不可用，保留当前快捷键。原布局已自动备份。",
            "支持 db、.db、.lmy 和含旧数据库的 .zip。单独选择 db 时，请保留同目录的 db-wal / db-shm。",
            "备份格式无效或版本不受支持，现有布局未改变。",
            "文件过大，无法作为布局文件导入。",
            "不是支持的旧版 Launchpad 数据库，现有布局未改变。",
            "旧布局里没有匹配到本机已安装的软件，现有布局未改变。",
            "额外扫描目录", "添加目录…", "移除目录", "选择额外扫描目录", "版本"
        ] {
            XCTAssertNotEqual(AppStrings.text(key, language: .english), key)
        }
        let refreshed: LocalizedMessage = "应用列表已刷新，共发现 \(42) 个应用。"
        XCTAssertEqual(refreshed.localized(language: .english), "App list refreshed. Found 42 apps.")
        let page: LocalizedMessage = "第 \(3) 页"
        XCTAssertEqual(page.localized(language: .english), "Page 3")
    }

}
#endif
