export type AppCategory = "dev" | "prod" | "design" | "sys";

export interface MockApp {
  id: string;
  zh: string;
  en: string;
  pinyin: string;
  initials: string;
  category: AppCategory;
  version: string;
  arch: "arm64" | "universal";
  sizeMB: number;
  gradient: [string, string];
  glyph:
    | "finder"
    | "notes"
    | "terminal"
    | "safari"
    | "xcode"
    | "music"
    | "calendar"
    | "mail"
    | "reminders"
    | "canvas"
    | "git"
    | "monitor"
    | "settings"
    | "messages"
    | "photos";
}

export interface MockFolder {
  id: string;
  isFolder: true;
  zh: string;
  en: string;
  pinyin: string;
  initials: string;
  category: AppCategory;
  children: MockApp[];
}

export type LauncherEntry = MockApp | MockFolder;

export function isFolder(entry: LauncherEntry): entry is MockFolder {
  return "isFolder" in entry && entry.isFolder === true;
}

export const LAUNCHER_ENTRIES: LauncherEntry[] = [
  {
    id: "finder",
    zh: "访达",
    en: "Finder",
    pinyin: "fangda",
    initials: "fd",
    category: "sys",
    version: "15.2",
    arch: "arm64",
    sizeMB: 28,
    gradient: ["#38BDF8", "#1D4ED8"],
    glyph: "finder",
  },
  {
    id: "notes",
    zh: "备忘录",
    en: "Notes",
    pinyin: "beiwanglu",
    initials: "bwl",
    category: "prod",
    version: "4.11",
    arch: "arm64",
    sizeMB: 34,
    gradient: ["#FBBF24", "#D97706"],
    glyph: "notes",
  },
  {
    id: "terminal",
    zh: "终端",
    en: "Terminal",
    pinyin: "zhongduan",
    initials: "zd",
    category: "dev",
    version: "2.14",
    arch: "arm64",
    sizeMB: 18,
    gradient: ["#272B35", "#0E1015"],
    glyph: "terminal",
  },
  {
    id: "safari",
    zh: "浏览器",
    en: "Browser",
    pinyin: "liulanqi",
    initials: "llq",
    category: "prod",
    version: "18.2",
    arch: "arm64",
    sizeMB: 62,
    gradient: ["#22D3EE", "#0284C7"],
    glyph: "safari",
  },
  {
    id: "folder-office",
    isFolder: true,
    zh: "效率与协同",
    en: "Productivity",
    pinyin: "xiaolvyuxietong",
    initials: "xlyxt",
    category: "prod",
    children: [
      {
        id: "calendar",
        zh: "日历",
        en: "Calendar",
        pinyin: "rili",
        initials: "rl",
        category: "prod",
        version: "14.0",
        arch: "arm64",
        sizeMB: 26,
        gradient: ["#FB7185", "#DC2626"],
        glyph: "calendar",
      },
      {
        id: "mail",
        zh: "邮件",
        en: "Mail",
        pinyin: "youjian",
        initials: "yj",
        category: "prod",
        version: "16.0",
        arch: "arm64",
        sizeMB: 48,
        gradient: ["#60A5FA", "#2563EB"],
        glyph: "mail",
      },
      {
        id: "reminders",
        zh: "提醒事项",
        en: "Reminders",
        pinyin: "tixingshixiang",
        initials: "txsx",
        category: "prod",
        version: "12.0",
        arch: "arm64",
        sizeMB: 21,
        gradient: ["#34D399", "#059669"],
        glyph: "reminders",
      },
      {
        id: "messages",
        zh: "信息",
        en: "Messages",
        pinyin: "xinxi",
        initials: "xx",
        category: "prod",
        version: "14.2",
        arch: "arm64",
        sizeMB: 41,
        gradient: ["#4ADE80", "#16A34A"],
        glyph: "messages",
      },
    ],
  },
  {
    id: "xcode",
    zh: "开发工作台",
    en: "Studio IDE",
    pinyin: "kaifagongzuotai",
    initials: "kfgzt",
    category: "dev",
    version: "16.2",
    arch: "arm64",
    sizeMB: 890,
    gradient: ["#3B82F6", "#1E40AF"],
    glyph: "xcode",
  },
  {
    id: "canvas",
    zh: "矢量画板",
    en: "Vector Lab",
    pinyin: "shilianghuaban",
    initials: "slhb",
    category: "design",
    version: "3.9",
    arch: "universal",
    sizeMB: 124,
    gradient: ["#F472B6", "#DB2777"],
    glyph: "canvas",
  },
  {
    id: "music",
    zh: "音乐",
    en: "Music",
    pinyin: "yinyue",
    initials: "yy",
    category: "design",
    version: "1.5",
    arch: "arm64",
    sizeMB: 55,
    gradient: ["#FB7185", "#E11D48"],
    glyph: "music",
  },
  {
    id: "git",
    zh: "版本仓库",
    en: "Git Client",
    pinyin: "banbencangku",
    initials: "bbck",
    category: "dev",
    version: "2.48",
    arch: "arm64",
    sizeMB: 46,
    gradient: ["#FB923C", "#EA580C"],
    glyph: "git",
  },
  {
    id: "monitor",
    zh: "活动监视器",
    en: "Activity Monitor",
    pinyin: "huodongjianshiqi",
    initials: "hdjsq",
    category: "sys",
    version: "10.14",
    arch: "arm64",
    sizeMB: 19,
    gradient: ["#1E293B", "#0F172A"],
    glyph: "monitor",
  },
  {
    id: "photos",
    zh: "图库",
    en: "Photos",
    pinyin: "tuku zhaopian",
    initials: "tk",
    category: "design",
    version: "10.0",
    arch: "arm64",
    sizeMB: 72,
    gradient: ["#1E293B", "#334155"],
    glyph: "photos",
  },
  {
    id: "settings",
    zh: "系统设置",
    en: "Settings",
    pinyin: "xitongshezhi",
    initials: "xtsz",
    category: "sys",
    version: "15.2",
    arch: "arm64",
    sizeMB: 31,
    gradient: ["#64748B", "#334155"],
    glyph: "settings",
  },
];

export interface SlashCommand {
  id: "lock" | "sleep" | "trash";
  aliases: string[];
  zhTitle: string;
  enTitle: string;
  zhDesc: string;
  enDesc: string;
  zhConfirm: string;
  enConfirm: string;
  destructive?: boolean;
}

export const SLASH_COMMANDS: SlashCommand[] = [
  {
    id: "lock",
    aliases: ["lock", "锁屏"],
    zhTitle: "锁屏",
    enTitle: "Lock Screen",
    zhDesc: "执行前弹窗二次确认，默认焦点落在“取消”防止误触。",
    enDesc: "Requires confirmation before running; Cancel is focused by default.",
    zhConfirm: "将立即锁定当前 macOS 会话。若系统缺少 CGSession 则安全提示使用 ⌃⌘Q。",
    enConfirm: "Locks this macOS session immediately. Safely guides to ⌃⌘Q if CGSession is unavailable.",
  },
  {
    id: "sleep",
    aliases: ["sleep", "休眠"],
    zhTitle: "休眠",
    enTitle: "Sleep Mac",
    zhDesc: "安全令当前 Mac 进入低功耗休眠，执行前强制确认。",
    enDesc: "Puts this Mac into low-power sleep after explicit confirmation.",
    zhConfirm: "确认让这台 Mac 进入休眠状态吗？当前窗口与未保存文档会被保留。",
    enConfirm: "Put this Mac to sleep now? Open windows and unsaved state remain intact.",
  },
  {
    id: "trash",
    aliases: ["trash", "清空废纸篓"],
    zhTitle: "清空本机废纸篓",
    enTitle: "Empty Local Trash",
    zhDesc: "仅清理当前用户 ~/.Trash，绝不触碰外置磁盘，不申请完全磁盘访问权限。",
    enDesc: "Empties only ~/.Trash. Never touches external drives or requests Full Disk Access.",
    zhConfirm: "将永久清空当前用户 ~/.Trash 中的项目且无法撤销。外置磁盘不受影响。",
    enConfirm: "Permanently deletes items in ~/.Trash (cannot be undone). External volumes stay untouched.",
    destructive: true,
  },
];

export function flattenApps(entries: LauncherEntry[]): MockApp[] {
  return entries.flatMap((entry) => (isFolder(entry) ? entry.children : [entry]));
}

export function matchApp(app: MockApp, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return (
    app.zh.toLowerCase().includes(q) ||
    app.en.toLowerCase().includes(q) ||
    app.pinyin.includes(q) ||
    app.initials.includes(q)
  );
}
