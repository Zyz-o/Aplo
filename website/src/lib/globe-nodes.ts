import type { AppCategory, MockApp } from "./apps-data";
import type { VectorIconId } from "@/components/aplo/mini-icons";

export interface GlobeAppNode {
  id: string;
  zh: string;
  en: string;
  pinyin: string;
  initials: string;
  category: AppCategory;
  version: string;
  arch: "arm64" | "universal";
  sizeMB: number;
  /** Render either a core AppGlyph or a bespoke VectorAppIcon */
  glyph?: MockApp["glyph"];
  gradient?: [string, string];
  vectorIcon?: VectorIconId;
  vectorBg?: string;
  /** Precomputed Fibonacci unit-sphere coordinates */
  x: number;
  y: number;
  z: number;
  latDeg: number;
  lonDeg: number;
}

type RawNode = Omit<GlobeAppNode, "x" | "y" | "z" | "latDeg" | "lonDeg">;

const RAW_NODES: RawNode[] = [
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
    glyph: "finder",
    gradient: ["#38BDF8", "#1D4ED8"],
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
    glyph: "notes",
    gradient: ["#FBBF24", "#D97706"],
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
    glyph: "terminal",
    gradient: ["#272B35", "#0E1015"],
  },
  {
    id: "safari",
    zh: "浏览器",
    en: "Safari",
    pinyin: "liulanqi",
    initials: "llq",
    category: "prod",
    version: "18.2",
    arch: "arm64",
    sizeMB: 62,
    glyph: "safari",
    gradient: ["#22D3EE", "#0284C7"],
  },
  {
    id: "xcode",
    zh: "Xcode",
    en: "Xcode",
    pinyin: "kaifagongzuotai",
    initials: "xc",
    category: "dev",
    version: "16.2",
    arch: "arm64",
    sizeMB: 890,
    glyph: "xcode",
    gradient: ["#3B82F6", "#1E40AF"],
  },
  {
    id: "wechat",
    zh: "微信",
    en: "WeChat",
    pinyin: "weixin",
    initials: "wx",
    category: "prod",
    version: "3.8.9",
    arch: "universal",
    sizeMB: 268,
    vectorIcon: "wechat",
    vectorBg: "linear-gradient(145deg, #22C55E, #15803D)",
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
    glyph: "music",
    gradient: ["#FB7185", "#E11D48"],
  },
  {
    id: "vscode",
    zh: "代码编辑器",
    en: "VS Code",
    pinyin: "daimabianjiqi",
    initials: "vs",
    category: "dev",
    version: "1.96",
    arch: "arm64",
    sizeMB: 342,
    vectorIcon: "code",
    vectorBg: "linear-gradient(145deg, #38BDF8, #1D4ED8)",
  },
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
    glyph: "calendar",
    gradient: ["#FB7185", "#DC2626"],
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
    glyph: "canvas",
    gradient: ["#F472B6", "#DB2777"],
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
    glyph: "git",
    gradient: ["#FB923C", "#EA580C"],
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
    glyph: "monitor",
    gradient: ["#1E293B", "#0F172A"],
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
    glyph: "mail",
    gradient: ["#60A5FA", "#2563EB"],
  },
  {
    id: "photos",
    zh: "图库",
    en: "Photos",
    pinyin: "tuku",
    initials: "tk",
    category: "design",
    version: "10.0",
    arch: "arm64",
    sizeMB: 72,
    glyph: "photos",
    gradient: ["#27272A", "#18181B"],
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
    glyph: "settings",
    gradient: ["#64748B", "#334155"],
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
    glyph: "messages",
    gradient: ["#4ADE80", "#16A34A"],
  },
  {
    id: "docker",
    zh: "容器引擎",
    en: "Containers",
    pinyin: "rongqiyinqing",
    initials: "rq",
    category: "dev",
    version: "4.36",
    arch: "arm64",
    sizeMB: 418,
    vectorIcon: "container",
    vectorBg: "linear-gradient(145deg, #0EA5E9, #0369A1)",
  },
  {
    id: "calc",
    zh: "计算器",
    en: "Calculator",
    pinyin: "jisuanqi",
    initials: "jsq",
    category: "sys",
    version: "11.0",
    arch: "arm64",
    sizeMB: 14,
    vectorIcon: "calc",
    vectorBg: "linear-gradient(145deg, #334155, #0F172A)",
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
    glyph: "reminders",
    gradient: ["#34D399", "#059669"],
  },
  {
    id: "film",
    zh: "剪辑台",
    en: "Final Cut",
    pinyin: "jianjitai",
    initials: "jjt",
    category: "design",
    version: "11.0",
    arch: "arm64",
    sizeMB: 620,
    vectorIcon: "film",
    vectorBg: "linear-gradient(145deg, #6366F1, #312E81)",
  },
  {
    id: "shot",
    zh: "截屏工具",
    en: "Screenshot",
    pinyin: "jiepinggongju",
    initials: "jp",
    category: "sys",
    version: "2.6",
    arch: "arm64",
    sizeMB: 16,
    vectorIcon: "shot",
    vectorBg: "linear-gradient(145deg, #475569, #1E293B)",
  },
  {
    id: "keynote",
    zh: "讲演",
    en: "Keynote",
    pinyin: "jiangyan",
    initials: "jy",
    category: "prod",
    version: "14.2",
    arch: "universal",
    sizeMB: 184,
    vectorIcon: "key",
    vectorBg: "linear-gradient(145deg, #0284C7, #1E3A8A)",
  },
  {
    id: "braces",
    zh: "接口调试",
    en: "API Studio",
    pinyin: "jiekoutiaoshi",
    initials: "jk",
    category: "dev",
    version: "5.4",
    arch: "arm64",
    sizeMB: 88,
    vectorIcon: "braces",
    vectorBg: "linear-gradient(145deg, #4B5563, #111827)",
  },
  {
    id: "podcast",
    zh: "播客",
    en: "Podcasts",
    pinyin: "boke",
    initials: "bk",
    category: "design",
    version: "1.1",
    arch: "arm64",
    sizeMB: 38,
    vectorIcon: "podcast",
    vectorBg: "linear-gradient(145deg, #A855F7, #6B21A8)",
  },
  {
    id: "dict",
    zh: "词典",
    en: "Dictionary",
    pinyin: "cidian",
    initials: "cd",
    category: "prod",
    version: "2.3",
    arch: "arm64",
    sizeMB: 29,
    vectorIcon: "dict",
    vectorBg: "linear-gradient(145deg, #E11D48, #881337)",
  },
  {
    id: "keychain",
    zh: "钥匙串",
    en: "Passwords",
    pinyin: "yaoshichuan",
    initials: "ysc",
    category: "sys",
    version: "1.0",
    arch: "arm64",
    sizeMB: 22,
    vectorIcon: "keychain",
    vectorBg: "linear-gradient(145deg, #52525B, #18181B)",
  },
  {
    id: "wave",
    zh: "音频母带",
    en: "Logic Audio",
    pinyin: "yinpinmudai",
    initials: "yp",
    category: "design",
    version: "11.1",
    arch: "arm64",
    sizeMB: 495,
    vectorIcon: "wave",
    vectorBg: "linear-gradient(145deg, #10B981, #065F46)",
  },
  {
    id: "cloud",
    zh: "云端同步",
    en: "Cloud Drive",
    pinyin: "yunduantongbu",
    initials: "yd",
    category: "sys",
    version: "4.2",
    arch: "universal",
    sizeMB: 52,
    vectorIcon: "cloud",
    vectorBg: "linear-gradient(145deg, #0EA5E9, #1D4ED8)",
  },
];

const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

export const GLOBE_NODES: GlobeAppNode[] = RAW_NODES.map((node, index) => {
  const n = RAW_NODES.length;
  // Spread latitude smoothly across [-0.82, +0.82] so icons never crowd the north/south poles
  const y = 0.82 - (index / (n - 1)) * 1.64;
  const ringR = Math.sqrt(Math.max(0, 1 - y * y));
  const theta = GOLDEN_ANGLE * index;
  const x = Math.cos(theta) * ringR;
  const z = Math.sin(theta) * ringR;

  const latDeg = Math.round((Math.asin(-y) * 180) / Math.PI * 10) / 10;
  const lonRaw = ((Math.atan2(x, z) * 180) / Math.PI + 360) % 360;
  const lonDeg = Math.round((lonRaw > 180 ? lonRaw - 360 : lonRaw) * 10) / 10;

  return {
    ...node,
    x,
    y,
    z,
    latDeg,
    lonDeg,
  };
});

export function matchGlobeNode(node: GlobeAppNode, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return (
    node.zh.toLowerCase().includes(q) ||
    node.en.toLowerCase().includes(q) ||
    node.pinyin.includes(q) ||
    node.initials.includes(q) ||
    node.id.includes(q)
  );
}

/**
 * Closed-form spherical targeting: returns the exact (rotY, rotX) that brings
 * unit vector (x, y, z) dead-center facing the viewer at (0, 0, +1).
 */
export function getTargetRotationForNode(node: Pick<GlobeAppNode, "x" | "y" | "z">) {
  const rotY = Math.atan2(-node.x, node.z);
  const rXZ = Math.hypot(node.x, node.z);
  const rotX = Math.atan2(node.y, rXZ);
  return { rotY, rotX };
}
