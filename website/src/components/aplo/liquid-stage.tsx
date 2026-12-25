import { useMemo, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import {
  ArrowLeft,
  ChevronDown,
  Grid3x3,
  LayoutGrid,
  Search,
  Settings,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { useI18n } from "@/i18n/context";
import { useTheme } from "@/theme/context";
import { cn } from "@/lib/utils";
import {
  Button,
  Menu,
  MenuContent,
  MenuItem,
  MenuTrigger,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Slider,
  Surface,
  Tooltip,
} from "@/components/ui";
import { VectorAppIcon, type VectorIconId } from "./mini-icons";

type LightingMood = "auto" | "sky" | "rose" | "obsidian" | "alabaster";

interface MiniTile {
  id: string;
  zh: string;
  en: string;
  initials: string;
  image?: string;
  icon?: VectorIconId;
  bg?: string;
}

interface GlassFolder {
  id: string;
  zh: string;
  en: string;
  count: number;
  tint: string;
  tiles: MiniTile[];
}

/* Harmonious curated tonal palettes — zero raw emoji, zero flat single letters */
const GLASS_FOLDERS: GlassFolder[] = [
  {
    id: "productivity",
    zh: "效率与办公",
    en: "Productivity",
    count: 17,
    tint: "rgba(255, 224, 160, 0.08)",
    tiles: [
      { id: "notes", zh: "备忘录", en: "Notes", initials: "bwl", image: "assets/cube-notes.webp" },
      { id: "cal", zh: "日历", en: "Calendar", initials: "rl", icon: "cal", bg: "linear-gradient(155deg,#FB7185,#BE123C)" },
      { id: "remind", zh: "提醒", en: "Reminders", initials: "tx", icon: "remind", bg: "linear-gradient(155deg,#34D399,#047857)" },
      { id: "mail", zh: "邮件", en: "Mail", initials: "yj", icon: "mail", bg: "linear-gradient(155deg,#60A5FA,#1D4ED8)" },
      { id: "docs", zh: "文稿", en: "Pages", initials: "wg", icon: "docs", bg: "linear-gradient(155deg,#FBBF24,#B45309)" },
      { id: "sheet", zh: "表格", en: "Numbers", initials: "bg", icon: "sheet", bg: "linear-gradient(155deg,#4ADE80,#15803D)" },
      { id: "key", zh: "演示", en: "Keynote", initials: "ys", icon: "key", bg: "linear-gradient(155deg,#38BDF8,#0369A1)" },
      { id: "free", zh: "无边记", en: "Freeform", initials: "wbj", icon: "free", bg: "linear-gradient(155deg,#A78BFA,#6D28D9)" },
      { id: "dict", zh: "词典", en: "Dictionary", initials: "cd", icon: "dict", bg: "linear-gradient(155deg,#F43F5E,#881337)" },
    ],
  },
  {
    id: "social",
    zh: "社交与通讯",
    en: "Social",
    count: 7,
    tint: "rgba(134, 239, 172, 0.08)",
    tiles: [
      { id: "msg", zh: "信息", en: "Messages", initials: "xx", image: "assets/cube-messages.webp" },
      { id: "wx", zh: "微信", en: "WeChat", initials: "wx", icon: "wechat", bg: "linear-gradient(155deg,#4ADE80,#166534)" },
      { id: "spark", zh: "邮箱", en: "Spark", initials: "yx", icon: "spark", bg: "linear-gradient(155deg,#60A5FA,#1E40AF)" },
      { id: "meet", zh: "会议", en: "FaceTime", initials: "hy", icon: "meet", bg: "linear-gradient(155deg,#34D399,#065F46)" },
      { id: "tg", zh: "电报", en: "Telegram", initials: "db", icon: "paperplane", bg: "linear-gradient(155deg,#38BDF8,#075985)" },
      { id: "slack", zh: "协作", en: "Slack", initials: "xz", icon: "hash", bg: "linear-gradient(155deg,#818CF8,#4C1D95)" },
      { id: "voice", zh: "语音", en: "Talk", initials: "yy", icon: "voice", bg: "linear-gradient(155deg,#64748B,#1E293B)" },
    ],
  },
  {
    id: "media",
    zh: "音乐与视频",
    en: "Media",
    count: 11,
    tint: "rgba(244, 114, 182, 0.09)",
    tiles: [
      { id: "music", zh: "音乐", en: "Music", initials: "yy", image: "assets/cube-music.webp" },
      { id: "pod", zh: "播客", en: "Podcasts", initials: "bk", icon: "podcast", bg: "linear-gradient(155deg,#C084FC,#6B21A8)" },
      { id: "tv", zh: "影院", en: "TV", initials: "yy", icon: "play", bg: "linear-gradient(155deg,#334155,#090D16)" },
      { id: "cut", zh: "剪辑", en: "Cut", initials: "jj", icon: "scissors", bg: "linear-gradient(155deg,#F472B6,#9D174D)" },
      { id: "film", zh: "影片", en: "Cinema", initials: "yp", icon: "film", bg: "linear-gradient(155deg,#FB7185,#BE123C)" },
      { id: "radio", zh: "电台", en: "Radio", initials: "dt", icon: "radio", bg: "linear-gradient(155deg,#FB923C,#9A3412)" },
      { id: "wave", zh: "音频", en: "Audio", initials: "yp", icon: "wave", bg: "linear-gradient(155deg,#2DD4BF,#115E59)" },
      { id: "rec", zh: "录屏", en: "Studio", initials: "lp", icon: "rec", bg: "linear-gradient(155deg,#1E293B,#090D16)" },
    ],
  },
  {
    id: "dev",
    zh: "开发工具",
    en: "Developer",
    count: 6,
    tint: "rgba(125, 211, 252, 0.09)",
    tiles: [
      { id: "term", zh: "终端", en: "Terminal", initials: "zd", image: "assets/cube-terminal.webp" },
      { id: "code", zh: "编辑器", en: "Code", initials: "bjq", icon: "code", bg: "linear-gradient(155deg,#38BDF8,#1E40AF)" },
      { id: "xcode", zh: "Xcode", en: "Xcode", initials: "xc", icon: "xcode", bg: "linear-gradient(155deg,#60A5FA,#1D4ED8)" },
      { id: "git", zh: "仓库", en: "Git", initials: "ck", icon: "git", bg: "linear-gradient(155deg,#FB923C,#C2410C)" },
      { id: "docker", zh: "容器", en: "Docker", initials: "rq", icon: "container", bg: "linear-gradient(155deg,#22D3EE,#075985)" },
      { id: "api", zh: "调试", en: "API", initials: "ts", icon: "braces", bg: "linear-gradient(155deg,#818CF8,#3730A3)" },
    ],
  },
  {
    id: "web",
    zh: "网络与浏览",
    en: "Browsers",
    count: 2,
    tint: "rgba(147, 197, 253, 0.09)",
    tiles: [
      { id: "safari", zh: "浏览器", en: "Safari", initials: "llq", image: "assets/cube-safari.webp" },
      { id: "arc", zh: "Arc", en: "Arc", initials: "arc", icon: "arc", bg: "linear-gradient(155deg,#FB7185,#4F46E5)" },
    ],
  },
  {
    id: "utils",
    zh: "实用工具",
    en: "Utilities",
    count: 32,
    tint: "rgba(203, 213, 225, 0.08)",
    tiles: [
      { id: "finder", zh: "访达", en: "Finder", initials: "fd", image: "assets/cube-finder.webp" },
      { id: "mon", zh: "监视器", en: "Monitor", initials: "jsq", icon: "pulse", bg: "linear-gradient(155deg,#1E293B,#090D16)" },
      { id: "calc", zh: "计算器", en: "Calc", initials: "jsq", icon: "calc", bg: "linear-gradient(155deg,#475569,#0F172A)" },
      { id: "shot", zh: "截图", en: "Shot", initials: "jt", icon: "shot", bg: "linear-gradient(155deg,#34D399,#065F46)" },
      { id: "zip", zh: "归档", en: "Archive", initials: "gd", icon: "archive", bg: "linear-gradient(155deg,#D97706,#78350F)" },
      { id: "cloud", zh: "云盘", en: "Cloud", initials: "yp", icon: "cloud", bg: "linear-gradient(155deg,#38BDF8,#0369A1)" },
      { id: "keychain", zh: "钥匙串", en: "Keys", initials: "ysc", icon: "keychain", bg: "linear-gradient(155deg,#64748B,#1E293B)" },
      { id: "backup", zh: "备份", en: "Backup", initials: "bf", icon: "clock", bg: "linear-gradient(155deg,#2DD4BF,#115E59)" },
      { id: "pref", zh: "设置", en: "Settings", initials: "sz", icon: "settings", bg: "linear-gradient(155deg,#64748B,#334155)" },
    ],
  },
  {
    id: "other",
    zh: "其他",
    en: "More",
    count: 26,
    tint: "rgba(196, 181, 253, 0.08)",
    tiles: [
      { id: "maps", zh: "地图", en: "Maps", initials: "dt", icon: "map", bg: "linear-gradient(155deg,#34D399,#0369A1)" },
      { id: "weather", zh: "天气", en: "Weather", initials: "tq", icon: "weather", bg: "linear-gradient(155deg,#38BDF8,#1D4ED8)" },
      { id: "watch", zh: "时钟", en: "Clock", initials: "sz", icon: "watch", bg: "linear-gradient(155deg,#334155,#090D16)" },
      { id: "book", zh: "图书", en: "Books", initials: "ts", icon: "book", bg: "linear-gradient(155deg,#F59E0B,#9A3412)" },
      { id: "home", zh: "家庭", en: "Home", initials: "jt", icon: "home", bg: "linear-gradient(155deg,#FB923C,#B45309)" },
      { id: "mic", zh: "录音", en: "Voice", initials: "ly", icon: "mic", bg: "linear-gradient(155deg,#FB7185,#881337)" },
    ],
  },
  {
    id: "design",
    zh: "图像与设计",
    en: "Design",
    count: 1,
    tint: "rgba(253, 186, 116, 0.08)",
    tiles: [
      { id: "photos", zh: "图库", en: "Photos", initials: "tk", icon: "photos", bg: "linear-gradient(155deg,#FFFFFF,#E2E8F0)" },
    ],
  },
  {
    id: "games",
    zh: "游戏",
    en: "Games",
    count: 2,
    tint: "rgba(251, 113, 133, 0.08)",
    tiles: [
      { id: "chess", zh: "国际象棋", en: "Chess", initials: "xq", icon: "chess", bg: "linear-gradient(155deg,#475569,#0F172A)" },
      { id: "star", zh: "街机", en: "Arcade", initials: "jj", icon: "star", bg: "linear-gradient(155deg,#FB7185,#BE123C)" },
    ],
  },
];

function MiniAppIcon({ tile, large = false }: { tile: MiniTile; large?: boolean }) {
  if (tile.image) {
    return (
      <img
        src={tile.image}
        width={256}
        height={256}
        alt=""
        draggable={false}
        className={cn(
          "object-contain select-none drop-shadow-[0_4px_9px_rgba(0,0,0,0.30)]",
          large ? "h-12 w-12 sm:h-14 sm:w-14" : "h-full w-full"
        )}
      />
    );
  }
  return (
    <VectorAppIcon
      icon={tile.icon ?? "settings"}
      bg={tile.bg ?? "linear-gradient(155deg,#475569,#1E293B)"}
      large={large}
    />
  );
}

export function LiquidStage() {
  const { locale, t } = useI18n();
  const { theme } = useTheme();
  const [mood, setMood] = useState<LightingMood>("auto");
  const [view, setView] = useState<"folders" | "apps">("folders");
  const [openFolderId, setOpenFolderId] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  // Live optical refraction parameters
  const [blurPx, setBlurPx] = useState(30);
  const [satPct, setSatPct] = useState(185);
  const [tintPct, setTintPct] = useState(32);

  const stageRef = useRef<HTMLDivElement>(null);
  const paneRef = useRef<HTMLDivElement>(null);

  const activeMood =
    mood === "auto" ? (theme === "dark" ? "obsidian" : "alabaster") : mood;

  const isLightBackdrop = activeMood === "sky" || activeMood === "alabaster";

  const openFolder = useMemo(
    () => GLASS_FOLDERS.find((f) => f.id === openFolderId) ?? null,
    [openFolderId]
  );

  const allFlatTiles = useMemo(
    () => GLASS_FOLDERS.flatMap((f) => f.tiles),
    []
  );

  const trimmed = query.trim().toLowerCase();

  const filteredTiles = useMemo(() => {
    if (!trimmed) return allFlatTiles.slice(0, 18);
    return allFlatTiles.filter(
      (a) =>
        a.zh.toLowerCase().includes(trimmed) ||
        a.en.toLowerCase().includes(trimmed) ||
        a.initials.includes(trimmed)
    );
  }, [allFlatTiles, trimmed]);

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const el = stageRef.current;
    const pane = paneRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    el.style.setProperty("--lx", `${px}px`);
    el.style.setProperty("--ly", `${py}px`);
    if (pane) {
      const nx = px / rect.width - 0.5;
      const ny = py / rect.height - 0.5;
      pane.style.setProperty("--tilt-x", `${(-ny * 1.4).toFixed(2)}deg`);
      pane.style.setProperty("--tilt-y", `${(nx * 1.6).toFixed(2)}deg`);
    }
  };

  const handlePointerLeave = () => {
    const pane = paneRef.current;
    if (pane) {
      pane.style.setProperty("--tilt-x", "0deg");
      pane.style.setProperty("--tilt-y", "0deg");
    }
  };

  const opticsStyle = {
    ["--lg-blur" as string]: `${blurPx}px`,
    ["--lg-sat" as string]: `${satPct}%`,
    ["--lg-tint" as string]: `${(tintPct / 100).toFixed(2)}`,
  } as CSSProperties;

  const moodChoices: Array<{ id: LightingMood; label: string; dot: string }> = [
    { id: "obsidian", label: t.gallery.moodCobalt, dot: "linear-gradient(145deg,#334155,#0f172a,#3b82f6)" },
    { id: "rose", label: t.gallery.moodRose, dot: "linear-gradient(145deg,#1e3a8a,#9f1239)" },
    { id: "sky", label: t.gallery.moodAuto, dot: "linear-gradient(145deg,#0284c7,#dbeafe)" },
    { id: "alabaster", label: t.gallery.moodSolar, dot: "linear-gradient(145deg,#e7d8c9,#dce7f9,#ece6f2)" },
  ];

  return (
    <section id="gallery" className="scroll-mt-20 py-10 sm:py-16">
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
        {/* Outer Gallery Mat: R = 32px, p = 8px -> Stage R = 24px */}
        <Surface
          radius={32}
          paddingStep={2}
          variant="card"
          className="chamfer-rim-light dark:chamfer-rim shadow-[var(--shadow-stage)]"
        >
          {/* Interactive Lit Optical Stage */}
          <div
            ref={stageRef}
            onPointerMove={handlePointerMove}
            onPointerLeave={handlePointerLeave}
            data-continuous-corner="true"
            style={opticsStyle}
            className={cn(
              "relative overflow-hidden rounded-[24px] select-none transition-colors duration-[420ms]",
              activeMood === "obsidian" && "lg-mesh-obsidian",
              activeMood === "alabaster" && "lg-mesh-alabaster",
              activeMood === "sky" && "bg-[#1d7ef0]",
              activeMood === "rose" && "bg-[#0d1526]"
            )}
          >
            {/* Pre-mounted Wallpapers for 0ms Cross-Fade */}
            <img
              src="assets/sky.webp"
              alt=""
              aria-hidden="true"
              className={cn(
                "pointer-events-none absolute inset-0 h-full w-full scale-[1.06] object-cover saturate-[1.30] transition-opacity duration-[420ms] ease-[var(--ease-move)]",
                activeMood === "sky" ? "opacity-100" : "opacity-0"
              )}
            />
            <img
              src="assets/rose-wallpaper.webp"
              alt=""
              aria-hidden="true"
              className={cn(
                "pointer-events-none absolute inset-0 h-full w-full scale-[1.08] object-cover saturate-[1.28] brightness-[0.80] transition-opacity duration-[420ms] ease-[var(--ease-move)]",
                activeMood === "rose" ? "opacity-100" : "opacity-0"
              )}
            />

            {/* Fine Etched Optical Film Tooth */}
            <div aria-hidden="true" className="etched-grain pointer-events-none absolute inset-0 z-[5]" />

            {/* Dynamic Cursor Specular Sheen */}
            <div
              aria-hidden="true"
              className="lg-specular-cursor pointer-events-none absolute inset-0 z-10"
            />

            {/* Refined Geometric Menu Bar Strip (No raw OS glyph font variance) */}
            <div
              className={cn(
                "relative z-20 flex h-9 items-center justify-between px-4 text-[11px] font-medium backdrop-blur-md",
                isLightBackdrop
                  ? "bg-white/32 text-slate-900 border-b border-white/50"
                  : "bg-black/22 text-white/90 border-b border-white/10"
              )}
            >
              <div className="flex items-center gap-2.5">
                <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 opacity-90" fill="currentColor" aria-hidden="true">
                  <rect x="1.5" y="1.5" width="5.5" height="5.5" rx="1.6" />
                  <rect x="9" y="1.5" width="5.5" height="5.5" rx="1.6" opacity="0.65" />
                  <rect x="1.5" y="9" width="5.5" height="5.5" rx="1.6" opacity="0.65" />
                  <rect x="9" y="9" width="5.5" height="5.5" rx="1.6" />
                </svg>
                <span className="font-semibold tracking-tight">Aplo</span>
                <span className="hidden opacity-60 sm:inline">{t.gallery.organize}</span>
              </div>
              <div className="flex items-center gap-3 font-mono text-[10px] tracking-wide tabular-nums opacity-75">
                <span className="hidden sm:inline">⌃⌥Space</span>
                <span>104</span>
              </div>
            </div>

            {/* Inner Workspace with Subtle 3D Micro-Tilt Perspective */}
            <div className="relative z-20 flex min-h-[540px] flex-col items-center justify-between gap-6 px-4 pt-6 pb-5 sm:min-h-[620px] sm:px-8 sm:pt-9 sm:pb-6">
              <div
                ref={paneRef}
                data-continuous-corner="true"
                style={{
                  transform:
                    "perspective(1600px) rotateX(var(--tilt-x, 0deg)) rotateY(var(--tilt-y, 0deg))",
                  transition: "transform 280ms cubic-bezier(0.22, 1, 0.36, 1)",
                }}
                className={cn(
                  "flex w-full max-w-[920px] flex-1 flex-col justify-between gap-6 rounded-[26px] p-5 sm:p-8",
                  isLightBackdrop
                    ? "lg-stage-pane-light chamfer-rim-light text-slate-900"
                    : "lg-stage-pane chamfer-rim text-white"
                )}
              >
                {/* Top Search Capsule Row */}
                <div className="relative z-10 flex w-full items-center justify-between gap-2 sm:gap-3">
                  <div className={cn("shrink-0 sm:min-w-[76px]", !openFolder && "hidden sm:block")}>
                    {openFolder && (
                      <button
                        type="button"
                        onClick={() => setOpenFolderId(null)}
                        className={cn(
                          "inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition-transform active:scale-95",
                          isLightBackdrop
                            ? "bg-white/68 text-slate-900 border border-white/90 shadow-sm"
                            : "bg-white/12 text-white border border-white/24 hover:bg-white/20"
                        )}
                      >
                        <ArrowLeft className="h-3.5 w-3.5" />
                        <span>{t.gallery.back}</span>
                      </button>
                    )}
                  </div>

                  {/* Chamfered Floating Spotlight Capsule */}
                  <div
                    className={cn(
                      "flex h-10 sm:h-11 min-w-0 flex-1 max-w-[420px] items-center gap-2 rounded-full px-3.5 sm:px-4 transition-all",
                      isLightBackdrop
                        ? "bg-white/70 border border-white/95 shadow-[inset_0_1px_0_#fff,0_10px_24px_-10px_rgba(15,28,56,0.16)]"
                        : "bg-black/30 border border-white/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_12px_28px_-10px_rgba(0,0,0,0.48)]"
                    )}
                  >
                    <Search
                      className={cn(
                        "h-4 w-4 shrink-0",
                        isLightBackdrop ? "text-slate-600" : "text-white/70"
                      )}
                    />
                    <input
                      value={query}
                      onChange={(e) => {
                        setQuery(e.target.value);
                        if (e.target.value.trim()) setOpenFolderId(null);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Escape") {
                          if (query) setQuery("");
                          else if (openFolderId) setOpenFolderId(null);
                        }
                      }}
                      placeholder={t.gallery.searchPlaceholder}
                      className={cn(
                        "min-w-0 flex-1 bg-transparent text-xs font-medium outline-none sm:text-[13px]",
                        isLightBackdrop
                          ? "text-slate-900 placeholder:text-slate-500"
                          : "text-white placeholder:text-white/50"
                      )}
                    />
                    {query && (
                      <button
                        type="button"
                        onClick={() => setQuery("")}
                        aria-label="Clear"
                        className={cn(
                          "inline-flex h-5 w-5 items-center justify-center rounded-full",
                          isLightBackdrop ? "bg-slate-900/10" : "bg-white/15"
                        )}
                      >
                        <X className="h-3 w-3" />
                      </button>
                    )}
                  </div>

                  {/* Right View Switch */}
                  <div className="hidden min-w-[76px] shrink-0 justify-end sm:flex">
                    <button
                      type="button"
                      onClick={() => {
                        setOpenFolderId(null);
                        setView((v) => (v === "folders" ? "apps" : "folders"));
                      }}
                      aria-label={view === "folders" ? t.gallery.viewApps : t.gallery.viewFolders}
                      className={cn(
                        "inline-flex h-9 w-9 items-center justify-center rounded-full transition-colors",
                        isLightBackdrop
                          ? "bg-white/62 border border-white/85 hover:bg-white/85"
                          : "bg-white/10 border border-white/20 hover:bg-white/20"
                      )}
                    >
                      {view === "folders" ? (
                        <LayoutGrid className="h-4 w-4" />
                      ) : (
                        <Grid3x3 className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                {/* CENTER: Bespoke Icon Folders OR Expanded Drawer */}
                <div className="relative z-10 flex flex-1 items-center justify-center py-2">
                  {openFolder ? (
                    <div
                      data-continuous-corner="true"
                      className={cn(
                        "relative flex w-full max-w-[690px] flex-col gap-5 rounded-[24px] p-6 animate-pop-in",
                        isLightBackdrop ? "chamfer-rim-light" : "chamfer-rim"
                      )}
                      style={{
                        background: isLightBackdrop
                          ? "rgba(255,255,255,0.52)"
                          : "rgba(10,13,22,0.46)",
                        boxShadow: isLightBackdrop
                          ? "inset 0 1px 0 rgba(255,255,255,0.9), 0 18px 40px -18px rgba(15,28,56,0.18)"
                          : "inset 0 1px 0 rgba(255,255,255,0.28), 0 24px 48px -18px rgba(0,0,0,0.55)",
                      }}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-base font-bold tracking-tight">
                          {locale === "zh" ? openFolder.zh : openFolder.en}
                        </span>
                        <span
                          className={cn(
                            "rounded-full px-2.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums",
                            isLightBackdrop
                              ? "bg-slate-900/8 text-slate-700"
                              : "bg-white/14 text-white/90"
                          )}
                        >
                          {openFolder.count}
                        </span>
                      </div>

                      <div className="grid grid-cols-3 gap-5 sm:grid-cols-5">
                        {openFolder.tiles.map((tile) => (
                          <div
                            key={tile.id}
                            className="group flex flex-col items-center gap-2 transition-transform duration-[180ms] hover:-translate-y-1"
                          >
                            <MiniAppIcon tile={tile} large />
                            <span className="max-w-full truncate text-xs font-medium opacity-90">
                              {locale === "zh" ? tile.zh : tile.en}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : trimmed || view === "apps" ? (
                    <div className="grid w-full max-w-[720px] grid-cols-3 gap-5 sm:grid-cols-6 animate-pop-in">
                      {filteredTiles.map((tile) => (
                        <div
                          key={tile.id}
                          className="group flex flex-col items-center gap-2 transition-transform duration-[180ms] hover:-translate-y-1"
                        >
                          <MiniAppIcon tile={tile} large />
                          <span className="max-w-full truncate text-xs font-medium opacity-95">
                            {locale === "zh" ? tile.zh : tile.en}
                          </span>
                        </div>
                      ))}
                      {filteredTiles.length === 0 && (
                        <div className="col-span-full py-12 text-center font-mono text-xs opacity-65">
                          {t.instrument.emptyQuery}
                        </div>
                      )}
                    </div>
                  ) : (
                    /* 3×3 Chamfered Sapphire Liquid Glass Squircle Folders */
                    <div className="grid w-full max-w-[690px] grid-cols-3 gap-x-4 gap-y-6 sm:gap-x-10 sm:gap-y-8">
                      {GLASS_FOLDERS.map((folder) => (
                        <button
                          key={folder.id}
                          type="button"
                          onClick={() => setOpenFolderId(folder.id)}
                          className="group flex flex-col items-center gap-2.5 focus-visible:outline-none"
                        >
                          <div
                            data-continuous-corner="squircle"
                            style={{ backgroundColor: folder.tint }}
                            className={cn(
                              "relative h-[88px] w-[88px] rounded-[24px] p-3 sm:h-[112px] sm:w-[112px] sm:rounded-[30px] sm:p-3.5",
                              isLightBackdrop
                                ? "lg-folder-pod lg-folder-pod-light chamfer-rim-light"
                                : "lg-folder-pod chamfer-rim"
                            )}
                          >
                            {/* 3×3 Bespoke Crisp Vector Mini Icons */}
                            <div className="relative z-10 grid h-full w-full grid-cols-3 grid-rows-3 gap-[3.5px] sm:gap-[5px] transition-transform duration-[220ms] ease-[var(--ease-spring)] group-hover:scale-[1.045]">
                              {folder.tiles.slice(0, 9).map((tile) => (
                                <MiniAppIcon key={tile.id} tile={tile} />
                              ))}
                            </div>

                            {/* Quiet Sculpted Micro-Glass Count Pill */}
                            <span
                              className={cn(
                                "absolute -top-2 -right-2 z-20 inline-flex h-[19px] min-w-[20px] items-center justify-center rounded-full px-1.5 font-mono text-[10px] font-semibold tabular-nums backdrop-blur-xl",
                                isLightBackdrop
                                  ? "bg-white/95 text-slate-900 border border-white shadow-[0_3px_10px_rgba(15,28,56,0.16)]"
                                  : "bg-[#1a1f2c]/82 text-white/95 border border-white/30 shadow-[0_4px_12px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.28)]"
                              )}
                            >
                              {folder.count}
                            </span>
                          </div>

                          <span
                            className={cn(
                              "text-xs font-semibold tracking-tight sm:text-[13px]",
                              isLightBackdrop
                                ? "text-slate-900/90"
                                : "text-white/95 drop-shadow-[0_1px_5px_rgba(0,0,0,0.5)]"
                            )}
                          >
                            {locale === "zh" ? folder.zh : folder.en}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Bottom Chrome inside Liquid Glass Window */}
                <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 pt-1">
                  <span className="font-mono text-[11px] font-medium tabular-nums opacity-75">
                    {t.gallery.appsCount}
                  </span>

                  <div className="hidden items-center gap-1.5 sm:flex" aria-hidden="true">
                    <span
                      className={cn(
                        "h-1.5 w-4 rounded-full",
                        isLightBackdrop ? "bg-slate-900/70" : "bg-white/88"
                      )}
                    />
                    <span
                      className={cn(
                        "h-1.5 w-1.5 rounded-full",
                        isLightBackdrop ? "bg-slate-900/20" : "bg-white/28"
                      )}
                    />
                  </div>

                  <div className="flex items-center gap-2">
                    <Menu>
                      <MenuTrigger
                        render={
                          <button
                            type="button"
                            className={cn(
                              "inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-semibold backdrop-blur-md transition-colors",
                              isLightBackdrop
                                ? "bg-white/68 text-slate-900 border border-white/90 hover:bg-white/90"
                                : "bg-white/12 text-white border border-white/24 hover:bg-white/22"
                            )}
                          >
                            <LayoutGrid className="h-3.5 w-3.5" />
                            <span>{t.gallery.organize}</span>
                            <ChevronDown className="h-3 w-3 opacity-70" />
                          </button>
                        }
                      />
                      <MenuContent align="end">
                        <MenuItem
                          onClick={() => {
                            setOpenFolderId(null);
                            setView("folders");
                          }}
                        >
                          {t.gallery.viewFolders}
                        </MenuItem>
                        <MenuItem
                          onClick={() => {
                            setOpenFolderId(null);
                            setView("apps");
                          }}
                        >
                          {t.gallery.viewApps}
                        </MenuItem>
                      </MenuContent>
                    </Menu>

                    <Popover>
                      <PopoverTrigger
                        render={
                          <button
                            type="button"
                            aria-label={t.gallery.optics}
                            className={cn(
                              "inline-flex h-8 w-8 items-center justify-center rounded-full backdrop-blur-md transition-colors",
                              isLightBackdrop
                                ? "bg-white/68 text-slate-900 border border-white/90 hover:bg-white/90"
                                : "bg-white/12 text-white border border-white/24 hover:bg-white/22"
                            )}
                          >
                            <Settings className="h-3.5 w-3.5" />
                          </button>
                        }
                      />
                      <PopoverContent align="end" side="top" className="w-72 space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold">
                            <SlidersHorizontal className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                            <span>{t.gallery.optics}</span>
                          </span>
                          <Button
                            variant="ghost"
                            size="xs"
                            radiusPx={6}
                            onClick={() => {
                              setBlurPx(30);
                              setSatPct(185);
                              setTintPct(32);
                            }}
                          >
                            {t.gallery.zoom}
                          </Button>
                        </div>

                        <div className="space-y-1">
                          <div className="flex justify-between text-[11px] font-mono">
                            <span>{t.gallery.blurLabel}</span>
                            <span className="tabular-nums">{blurPx}px</span>
                          </div>
                          <Slider
                            value={blurPx}
                            onValueChange={setBlurPx}
                            min={6}
                            max={44}
                            step={2}
                            ariaLabel={t.gallery.blurLabel}
                          />
                        </div>

                        <div className="space-y-1">
                          <div className="flex justify-between text-[11px] font-mono">
                            <span>{t.gallery.satLabel}</span>
                            <span className="tabular-nums">{satPct}%</span>
                          </div>
                          <Slider
                            value={satPct}
                            onValueChange={setSatPct}
                            min={100}
                            max={260}
                            step={10}
                            ariaLabel={t.gallery.satLabel}
                          />
                        </div>

                        <div className="space-y-1">
                          <div className="flex justify-between text-[11px] font-mono">
                            <span>{t.gallery.tintLabel}</span>
                            <span className="tabular-nums">{tintPct}%</span>
                          </div>
                          <Slider
                            value={tintPct}
                            onValueChange={setTintPct}
                            min={10}
                            max={68}
                            step={2}
                            ariaLabel={t.gallery.tintLabel}
                          />
                        </div>
                      </PopoverContent>
                    </Popover>
                  </div>
                </div>
              </div>

              {/* Peeking Chamfered Liquid Glass Dock + Soft Floor Shadow */}
              <div className="relative hidden flex-col items-center sm:flex" aria-hidden="true">
                <div
                  className={cn(
                    "relative inline-flex items-center gap-2 rounded-[18px] px-2.5 py-2",
                    isLightBackdrop
                      ? "lg-dock-rail chamfer-rim-light"
                      : "lg-dock-rail-dark chamfer-rim"
                  )}
                >
                  <img src="assets/cube-finder.webp" alt="" className="h-9 w-9 object-contain" />
                  <img
                    src="assets/icon-256.webp"
                    alt=""
                    className="aplo-squircle-clip h-9 w-9 object-cover shadow-md"
                  />
                  <img src="assets/cube-safari.webp" alt="" className="h-9 w-9 object-contain" />
                  <img src="assets/cube-notes.webp" alt="" className="h-9 w-9 object-contain" />
                  <img src="assets/cube-terminal.webp" alt="" className="h-9 w-9 object-contain" />
                  <img src="assets/cube-music.webp" alt="" className="h-9 w-9 object-contain" />
                </div>
                <div
                  className={cn(
                    "mt-1 h-2 w-[78%] rounded-full blur-md",
                    isLightBackdrop ? "bg-slate-900/18" : "bg-black/55"
                  )}
                />
              </div>
            </div>
          </div>

          {/* Minimal Bottom Caption + 4 Architectural Lighting Dots */}
          <div className="flex flex-wrap items-center justify-between gap-3 px-3 pt-3 pb-1">
            <span className="font-mono text-xs text-[var(--fg-secondary)]">
              {t.gallery.caption}
            </span>

            <div className="flex items-center gap-2">
              {moodChoices.map((choice) => {
                const active = activeMood === choice.id;
                return (
                  <Tooltip key={choice.id} side="top" content={choice.label}>
                    <button
                      type="button"
                      aria-label={choice.label}
                      aria-pressed={active}
                      onClick={() => setMood(choice.id)}
                      className={cn(
                        "h-5 w-5 rounded-full border transition-transform duration-[140ms]",
                        active
                          ? "scale-110 border-white ring-2 ring-[var(--accent-primary)]"
                          : "border-black/15 opacity-75 hover:opacity-100 hover:scale-105"
                      )}
                      style={{ background: choice.dot }}
                    />
                  </Tooltip>
                );
              })}
            </div>
          </div>
        </Surface>
      </div>
    </section>
  );
}
