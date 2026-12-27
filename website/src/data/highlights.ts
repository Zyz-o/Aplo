export interface HighlightChapter {
  readonly id: string;
  readonly num: string;
  readonly seal: string;
  readonly title: string;
  readonly summary: string;
  readonly detail: string;
  readonly cues: readonly string[];
}

export const HIGHLIGHTS: readonly HighlightChapter[] = [
  {
    id: "speed",
    num: "01",
    seal: "速达",
    title: "敲首字母，一念直达",
    summary: "拼音首字母混搜、⌘1–⌘9 速开与搜索框算式指令",
    detail:
      "拼音、首字母与中英文混搜，⌘1–⌘9 键位直开前九项；搜索框直接计算中文全角算式，键入 / 即可唤出 /锁屏、/休眠 与 /清空废纸篓。",
    cues: ["拼音首字母", "⌘1–⌘9", "= 算式 · / 指令"],
  },
  {
    id: "forms",
    num: "02",
    seal: "形态",
    title: "全屏、小窗与 3D 球体",
    summary: "全屏与桌面小窗独立记忆排布，一键切入 3D 球体",
    detail:
      "全屏启动台与可拖拽缩放的桌面小窗双布局独立记忆；更可切入无边框 3D 球体视图，触控板与方向键顺滑旋览，支持屏幕热角呼出。",
    cues: ["双布局独立", "3D 球体", "屏幕热角"],
  },
  {
    id: "order",
    num: "03",
    seal: "秩序",
    title: "旧布局迁移，50 步可撤",
    summary: "直导旧版 Launchpad 数据库，多选批移且 50 步可撤",
    detail:
      "直接导入系统旧版 Launchpad SQLite 数据库与 .lmy/.zip 备份；支持多选批移、整页换序、50 步 ⌘Z 撤销及双布局快照预览恢复。",
    cues: ["旧版导入", "50 步 ⌘Z", "双布局快照"],
  },
  {
    id: "purity",
    num: "04",
    seal: "纯净",
    title: "Swift 原生，日常不联网",
    summary: "原生 Swift/AppKit 打造，无需系统权限，日常不联网",
    detail:
      "原生 Swift、AppKit 与 SwiftUI 打造，收起待机自动回收图标与 3D 缓存；不添开机自启、不索要辅助与完全磁盘权限、不记录搜索且日常不联网。",
    cues: ["Swift 原生", "0 项权限", "日常不联网"],
  },
];
