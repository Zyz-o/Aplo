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

type LightingMood = "auto" | "sky" | "rose" | "cobalt" | "solar";

interface MiniTile {
  id: string;
  zh: string;
  en: string;
  initials: string;
  image?: string;
  bg?: string;
  symbol?: string;
}

interface GlassFolder {
  id: string;
  zh: string;
  en: string;
  count: number;
  tint: string;
  tiles: MiniTile[];
}

const GLASS_FOLDERS: GlassFolder[] = [
  {
    id: "productivity",
    zh: "效率与办公",
    en: "Productivity",
    count: 17,
    tint: "rgba(255, 204, 77, 0.14)",
    tiles: [
      { id: "notes", zh: "备忘录", en: "Notes", initials: "bwl", image: "assets/cube-notes.webp" },
      { id: "cal", zh: "日历", en: "Calendar", initials: "rl", bg: "linear-gradient(145deg,#FB7185,#DC2626)", symbol: "25" },
      { id: "remind", zh: "提醒", en: "Reminders", initials: "tx", bg: "linear-gradient(145deg,#34D399,#059669)", symbol: "✓" },
      { id: "mail", zh: "邮件", en: "Mail", initials: "yj", bg: "linear-gradient(145deg,#60A5FA,#2563EB)", symbol: "✉" },
      { id: "docs", zh: "文稿", en: "Pages", initials: "wg", bg: "linear-gradient(145deg,#FBBF24,#D97706)", symbol: "P" },
      { id: "sheet", zh: "表格", en: "Numbers", initials: "bg", bg: "linear-gradient(145deg,#4ADE80,#16A34A)", symbol: "N" },
      { id: "key", zh: "演示", en: "Keynote", initials: "ys", bg: "linear-gradient(145deg,#38BDF8,#0284C7)", symbol: "K" },
      { id: "free", zh: "无边记", en: "Freeform", initials: "wbj", bg: "linear-gradient(145deg,#C084FC,#7C3AED)", symbol: "∞" },
      { id: "dict", zh: "词典", en: "Dict", initials: "cd", bg: "linear-gradient(145deg,#F43F5E,#9F1239)", symbol: "Aa" },
    ],
  },
  {
    id: "social",
    zh: "社交与通讯",
    en: "Social",
    count: 7,
    tint: "rgba(52, 211, 153, 0.14)",
    tiles: [
      { id: "msg", zh: "信息", en: "Messages", initials: "xx", image: "assets/cube-messages.webp" },
      { id: "wx", zh: "微信", en: "WeChat", initials: "wx", bg: "linear-gradient(145deg,#4ADE80,#15803D)", symbol: "💬" },
      { id: "mail2", zh: "邮箱", en: "Spark", initials: "yx", bg: "linear-gradient(145deg,#38BDF8,#1D4ED8)", symbol: "✦" },
      { id: "meet", zh: "会议", en: "FaceTime", initials: "hy", bg: "linear-gradient(145deg,#34D399,#047857)", symbol: "◉" },
      { id: "tg", zh: "电报", en: "Telegram", initials: "db", bg: "linear-gradient(145deg,#22D3EE,#0369A1)", symbol: "➤" },
      { id: "slack", zh: "协作", en: "Slack", initials: "xz", bg: "linear-gradient(145deg,#A78BFA,#6D28D9)", symbol: "#" },
      { id: "discord", zh: "频道", en: "Discord", initials: "pd", bg: "linear-gradient(145deg,#818CF8,#4338CA)", symbol: "◎" },
    ],
  },
  {
    id: "media",
    zh: "音乐与视频",
    en: "Media",
    count: 11,
    tint: "rgba(244, 114, 182, 0.16)",
    tiles: [
      { id: "music", zh: "音乐", en: "Music", initials: "yy", image: "assets/cube-music.webp" },
      { id: "pod", zh: "播客", en: "Podcasts", initials: "bk", bg: "linear-gradient(145deg,#C084FC,#7E22CE)", symbol: "◉" },
      { id: "tv", zh: "影院", en: "TV", initials: "yy", bg: "linear-gradient(145deg,#334155,#090D16)", symbol: "▶" },
      { id: "cut", zh: "剪辑", en: "Cut", initials: "jj", bg: "linear-gradient(145deg,#F472B6,#BE185D)", symbol: "✂" },
      { id: "bili", zh: "番剧", en: "Bili", initials: "fj", bg: "linear-gradient(145deg,#FB7185,#E11D48)", symbol: "⌹" },
      { id: "radio", zh: "电台", en: "Radio", initials: "dt", bg: "linear-gradient(145deg,#FB923C,#C2410C)", symbol: "◌" },
      { id: "wave", zh: "音频", en: "Audio", initials: "yp", bg: "linear-gradient(145deg,#2DD4BF,#0F766E)", symbol: "≈" },
      { id: "cam", zh: "录屏", en: "Studio", initials: "lp", bg: "linear-gradient(145deg,#818CF8,#312E81)", symbol: "●" },
    ],
  },
  {
    id: "dev",
    zh: "开发工具",
    en: "Developer",
    count: 6,
    tint: "rgba(56, 189, 248, 0.16)",
    tiles: [
      { id: "term", zh: "终端", en: "Terminal", initials: "zd", image: "assets/cube-terminal.webp" },
      { id: "code", zh: "编辑器", en: "Code", initials: "bjq", bg: "linear-gradient(145deg,#38BDF8,#1D4ED8)", symbol: "</>" },
      { id: "xcode", zh: "Xcode", en: "Xcode", initials: "xc", bg: "linear-gradient(145deg,#60A5FA,#1E40AF)", symbol: "⌘" },
      { id: "git", zh: "仓库", en: "Git", initials: "ck", bg: "linear-gradient(145deg,#FB923C,#EA580C)", symbol: "⑂" },
      { id: "docker", zh: "容器", en: "Docker", initials: "rq", bg: "linear-gradient(145deg,#22D3EE,#0369A1)", symbol: "▤" },
      { id: "api", zh: "调试", en: "API", initials: "ts", bg: "linear-gradient(145deg,#A78BFA,#5B21B6)", symbol: "{}" },
    ],
  },
  {
    id: "web",
    zh: "网络与浏览",
    en: "Browsers",
    count: 2,
    tint: "rgba(96, 165, 250, 0.16)",
    tiles: [
      { id: "safari", zh: "浏览器", en: "Safari", initials: "llq", image: "assets/cube-safari.webp" },
      { id: "arc", zh: "Arc", en: "Arc", initials: "arc", bg: "linear-gradient(145deg,#FB7185,#6366F1)", symbol: "A" },
    ],
  },
  {
    id: "utils",
    zh: "实用工具",
    en: "Utilities",
    count: 32,
    tint: "rgba(148, 163, 184, 0.14)",
    tiles: [
      { id: "finder", zh: "访达", en: "Finder", initials: "fd", image: "assets/cube-finder.webp" },
      { id: "mon", zh: "监视器", en: "Monitor", initials: "jsq", bg: "linear-gradient(145deg,#1E293B,#090D16)", symbol: "∿" },
      { id: "calc", zh: "计算器", en: "Calc", initials: "jsq", bg: "linear-gradient(145deg,#FB923C,#9A3412)", symbol: "=" },
      { id: "shot", zh: "截图", en: "Shot", initials: "jt", bg: "linear-gradient(145deg,#34D399,#047857)", symbol: "⌌" },
      { id: "zip", zh: "归档", en: "Archive", initials: "gd", bg: "linear-gradient(145deg,#FBBF24,#B45309)", symbol: "⊞" },
      { id: "cloud", zh: "云盘", en: "Cloud", initials: "yp", bg: "linear-gradient(145deg,#38BDF8,#0284C7)", symbol: "☁" },
      { id: "key", zh: "钥匙串", en: "Keys", initials: "ysc", bg: "linear-gradient(145deg,#94A3B8,#334155)", symbol: "⚿" },
      { id: "time", zh: "备份", en: "Backup", initials: "bf", bg: "linear-gradient(145deg,#2DD4BF,#0F766E)", symbol: "↺" },
      { id: "pref", zh: "设置", en: "Settings", initials: "sz", bg: "linear-gradient(145deg,#64748B,#1E293B)", symbol: "⚙" },
    ],
  },
  {
    id: "other",
    zh: "其他",
    en: "More",
    count: 26,
    tint: "rgba(167, 139, 250, 0.14)",
    tiles: [
      { id: "maps", zh: "地图", en: "Maps", initials: "dt", bg: "linear-gradient(145deg,#34D399,#0284C7)", symbol: "⌖" },
      { id: "weather", zh: "天气", en: "Weather", initials: "tq", bg: "linear-gradient(145deg,#38BDF8,#1D4ED8)", symbol: "☼" },
      { id: "clock", zh: "时钟", en: "Clock", initials: "sz", bg: "linear-gradient(145deg,#1E293B,#0F172A)", symbol: "◷" },
      { id: "books", zh: "图书", en: "Books", initials: "ts", bg: "linear-gradient(145deg,#FBBF24,#EA580C)", symbol: "⌷" },
      { id: "home", zh: "家庭", en: "Home", initials: "jt", bg: "linear-gradient(145deg,#FB923C,#B45309)", symbol: "⌂" },
      { id: "voice", zh: "语音", en: "Voice", initials: "yy", bg: "linear-gradient(145deg,#FB7185,#9F1239)", symbol: "◉" },
    ],
  },
  {
    id: "design",
    zh: "图像与设计",
    en: "Design",
    count: 1,
    tint: "rgba(251, 146, 60, 0.14)",
    tiles: [
      { id: "photos", zh: "图库", en: "Photos", initials: "tk", bg: "conic-gradient(from 0deg,#fb7185,#fbbf24,#34d399,#38bdf8,#a78bfa,#fb7185)", symbol: "" },
    ],
  },
  {
    id: "games",
    zh: "游戏",
    en: "Games",
    count: 2,
    tint: "rgba(244, 63, 94, 0.15)",
    tiles: [
      { id: "chess", zh: "国际象棋", en: "Chess", initials: "xq", bg: "linear-gradient(145deg,#475569,#0F172A)", symbol: "♞" },
      { id: "rocket", zh: "街机", en: "Arcade", initials: "jj", bg: "linear-gradient(145deg,#FB7185,#E11D48)", symbol: "★" },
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
          "object-contain select-none drop-shadow-[0_4px_8px_rgba(0,0,0,0.28)]",
          large ? "h-12 w-12 sm:h-14 sm:w-14" : "h-full w-full"
        )}
      />
    );
  }
  return (
    <div
      className={cn(
        "aplo-squircle-clip relative flex items-center justify-center overflow-hidden font-bold text-white shadow-[0_3px_8px_rgba(0,0,0,0.26),inset_0_1px_0_rgba(255,255,255,0.42)]",
        large ? "h-12 w-12 text-lg sm:h-14 sm:w-14 sm:text-xl" : "h-full w-full text-[9px] leading-none"
      )}
      style={{ background: tile.bg }}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background: "linear-gradient(180deg, rgba(255,255,255,0.28) 0%, rgba(255,255,255,0) 52%)",
        }}
      />
      <span className="relative z-10">{tile.symbol}</span>
    </div>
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
  const [blurPx, setBlurPx] = useState(26);
  const [satPct, setSatPct] = useState(195);
  const [tintPct, setTintPct] = useState(30);

  const stageRef = useRef<HTMLDivElement>(null);

  const activeMood =
    mood === "auto" ? (theme === "dark" ? "rose" : "cobalt") : mood;

  const isLightBackdrop = activeMood === "sky" || activeMood === "solar";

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
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty("--lx", `${e.clientX - rect.left}px`);
    el.style.setProperty("--ly", `${e.clientY - rect.top}px`);
  };

  const opticsStyle = {
    ["--lg-blur" as string]: `${blurPx}px`,
    ["--lg-sat" as string]: `${satPct}%`,
    ["--lg-tint" as string]: `${(tintPct / 100).toFixed(2)}`,
  } as CSSProperties;

  const moodChoices: Array<{ id: LightingMood; label: string; dot: string }> = [
    { id: "cobalt", label: t.gallery.moodCobalt, dot: "linear-gradient(135deg,#38bdf8,#a78bfa,#f43f5e)" },
    { id: "rose", label: t.gallery.moodRose, dot: "linear-gradient(135deg,#1e3a8a,#be123c)" },
    { id: "sky", label: t.gallery.moodAuto, dot: "linear-gradient(135deg,#0ea5e9,#e0f2fe)" },
    { id: "solar", label: t.gallery.moodSolar, dot: "linear-gradient(135deg,#fdba74,#93c5fd,#f9a8d4)" },
  ];

  return (
    <section id="gallery" className="scroll-mt-20 py-10 sm:py-16">
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
        {/* Outer Continuous Gallery Mat: R = 32px, p = 8px -> Stage R = 24px */}
        <Surface radius={32} paddingStep={2} variant="card" className="shadow-[var(--shadow-stage)]">
          {/* Interactive Lit Optical Stage */}
          <div
            ref={stageRef}
            onPointerMove={handlePointerMove}
            data-continuous-corner="true"
            style={opticsStyle}
            className={cn(
              "relative overflow-hidden rounded-[24px] select-none",
              activeMood === "cobalt" && "lg-mesh-cobalt",
              activeMood === "solar" && "lg-mesh-solar",
              activeMood === "sky" && "bg-[#1d7ef0]",
              activeMood === "rose" && "bg-[#0d1526]"
            )}
          >
            {/* Pre-mounted Photo Wallpapers for 0ms Cross-Fade (Zero dark flash!) */}
            <img
              src="assets/sky.webp"
              alt=""
              aria-hidden="true"
              className={cn(
                "pointer-events-none absolute inset-0 h-full w-full scale-[1.06] object-cover saturate-[1.35] transition-opacity duration-[420ms] ease-[var(--ease-move)]",
                activeMood === "sky" ? "opacity-100" : "opacity-0"
              )}
            />
            <img
              src="assets/rose-wallpaper.webp"
              alt=""
              aria-hidden="true"
              className={cn(
                "pointer-events-none absolute inset-0 h-full w-full scale-[1.08] object-cover saturate-[1.32] brightness-[0.82] transition-opacity duration-[420ms] ease-[var(--ease-move)]",
                activeMood === "rose" ? "opacity-100" : "opacity-0"
              )}
            />

            {/* Dynamic Cursor Specular Sheen */}
            <div
              aria-hidden="true"
              className="lg-specular-cursor pointer-events-none absolute inset-0 z-10"
            />

            {/* Subtle Top macOS Menu Bar Strip */}
            <div
              className={cn(
                "relative z-20 flex h-8 items-center justify-between px-4 text-[11px] font-medium backdrop-blur-md",
                isLightBackdrop
                  ? "bg-white/35 text-slate-900 border-b border-white/45"
                  : "bg-black/22 text-white/90 border-b border-white/10"
              )}
            >
              <div className="flex items-center gap-3">
                <span className="font-bold"></span>
                <span className="font-semibold">Aplo</span>
                <span className="hidden opacity-75 sm:inline">{t.gallery.organize}</span>
              </div>
              <div className="flex items-center gap-3 font-mono tabular-nums opacity-85">
                <span className="hidden sm:inline">⌃⌥Space</span>
                <span>104</span>
              </div>
            </div>

            {/* Inner Workspace holding the Liquid Glass Window */}
            <div className="relative z-20 flex min-h-[520px] flex-col items-center justify-between gap-5 px-4 pt-6 pb-4 sm:min-h-[600px] sm:px-8 sm:pt-8 sm:pb-5">
              {/* Main Liquid Glass Pane */}
              <div
                data-continuous-corner="true"
                className={cn(
                  "flex w-full max-w-[920px] flex-1 flex-col justify-between gap-6 rounded-[24px] p-5 sm:p-8",
                  isLightBackdrop ? "lg-stage-pane-light text-slate-900" : "lg-stage-pane text-white"
                )}
              >
                {/* Top Search Capsule Row */}
                <div className="flex w-full items-center justify-between gap-2 sm:gap-3">
                  <div className={cn("shrink-0 sm:min-w-[76px]", !openFolder && "hidden sm:block")}>
                    {openFolder && (
                      <button
                        type="button"
                        onClick={() => setOpenFolderId(null)}
                        data-continuous-corner="true"
                        className={cn(
                          "inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition-transform active:scale-95",
                          isLightBackdrop
                            ? "bg-white/60 text-slate-900 border border-white/80"
                            : "bg-white/12 text-white border border-white/25 hover:bg-white/20"
                        )}
                      >
                        <ArrowLeft className="h-3.5 w-3.5" />
                        <span>{t.gallery.back}</span>
                      </button>
                    )}
                  </div>

                  {/* Floating Spotlight Search Capsule */}
                  <div
                    data-continuous-corner="true"
                    className={cn(
                      "flex h-10 sm:h-11 min-w-0 flex-1 max-w-[420px] items-center gap-2 rounded-full px-3.5 sm:px-4 transition-all",
                      isLightBackdrop
                        ? "bg-white/65 border border-white/90 shadow-[inset_0_1px_0_#fff,0_8px_22px_-8px_rgba(15,32,68,0.18)]"
                        : "bg-black/28 border border-white/22 shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_10px_26px_-10px_rgba(0,0,0,0.45)]"
                    )}
                  >
                    <Search
                      className={cn(
                        "h-4 w-4 shrink-0",
                        isLightBackdrop ? "text-slate-700" : "text-white/75"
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
                          : "text-white placeholder:text-white/55"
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
                          ? "bg-white/55 border border-white/80 hover:bg-white/80"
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

                {/* CENTER: Luminous Liquid Glass Folders OR Expanded Drawer OR Flat Grid */}
                <div className="flex flex-1 items-center justify-center py-2">
                  {openFolder ? (
                    <div
                      data-continuous-corner="true"
                      className="flex w-full max-w-[680px] flex-col gap-5 rounded-[24px] p-6 animate-pop-in"
                      style={{
                        background: isLightBackdrop
                          ? "rgba(255,255,255,0.46)"
                          : "rgba(12,16,26,0.44)",
                        border: isLightBackdrop
                          ? "1px solid rgba(255,255,255,0.8)"
                          : "1px solid rgba(255,255,255,0.22)",
                        boxShadow: "inset 0 1px 0 rgba(255,255,255,0.38)",
                      }}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-base font-bold">
                          {locale === "zh" ? openFolder.zh : openFolder.en}
                        </span>
                        <span
                          className={cn(
                            "rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums",
                            isLightBackdrop
                              ? "bg-slate-900/10 text-slate-700"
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
                        <div className="col-span-full py-12 text-center font-mono text-xs opacity-70">
                          {t.instrument.emptyQuery}
                        </div>
                      )}
                    </div>
                  ) : (
                    /* 3×3 Jewel-Like Liquid Glass Squircle Folders */
                    <div className="grid w-full max-w-[680px] grid-cols-3 gap-x-4 gap-y-6 sm:gap-x-10 sm:gap-y-8">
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
                              "relative h-[86px] w-[86px] rounded-[24px] p-3 sm:h-[108px] sm:w-[108px] sm:rounded-[30px] sm:p-3.5",
                              isLightBackdrop ? "lg-folder-pod lg-folder-pod-light" : "lg-folder-pod"
                            )}
                          >
                            {/* 3×3 Crisp Mini Icons Inside the Glass Box */}
                            <div className="grid h-full w-full grid-cols-3 grid-rows-3 gap-[3px] sm:gap-1 transition-transform duration-[220ms] ease-[var(--ease-spring)] group-hover:scale-[1.04]">
                              {folder.tiles.slice(0, 9).map((tile) => (
                                <MiniAppIcon key={tile.id} tile={tile} />
                              ))}
                            </div>

                            {/* Refined Frosted Count Capsule (No harsh black sticker!) */}
                            <span
                              className={cn(
                                "absolute -top-2 -right-2 z-20 inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 font-mono text-[10px] font-bold tabular-nums backdrop-blur-md",
                                isLightBackdrop
                                  ? "bg-white/92 text-slate-900 border border-white shadow-[0_3px_10px_rgba(15,32,68,0.18)]"
                                  : "bg-white/24 text-white border border-white/45 shadow-[0_4px_12px_rgba(0,0,0,0.38)]"
                              )}
                            >
                              {folder.count}
                            </span>
                          </div>

                          <span
                            className={cn(
                              "text-xs font-semibold tracking-tight sm:text-[13px]",
                              isLightBackdrop
                                ? "text-slate-900"
                                : "text-white drop-shadow-[0_1px_4px_rgba(0,0,0,0.45)]"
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
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <span className="font-mono text-xs font-medium tabular-nums opacity-80">
                    {t.gallery.appsCount}
                  </span>

                  {/* Glass Pagination Dots */}
                  <div className="hidden items-center gap-1.5 sm:flex" aria-hidden="true">
                    <span
                      className={cn(
                        "h-1.5 w-4 rounded-full",
                        isLightBackdrop ? "bg-slate-900/75" : "bg-white/90"
                      )}
                    />
                    <span
                      className={cn(
                        "h-1.5 w-1.5 rounded-full",
                        isLightBackdrop ? "bg-slate-900/25" : "bg-white/30"
                      )}
                    />
                  </div>

                  {/* Organize Menu + Optics Gear */}
                  <div className="flex items-center gap-2">
                    <Menu>
                      <MenuTrigger
                        render={
                          <button
                            type="button"
                            className={cn(
                              "inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-semibold backdrop-blur-md transition-colors",
                              isLightBackdrop
                                ? "bg-white/60 text-slate-900 border border-white/85 hover:bg-white/80"
                                : "bg-white/14 text-white border border-white/28 hover:bg-white/24"
                            )}
                          >
                            <LayoutGrid className="h-3.5 w-3.5" />
                            <span>{t.gallery.organize}</span>
                            <ChevronDown className="h-3 w-3 opacity-75" />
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
                                ? "bg-white/60 text-slate-900 border border-white/85 hover:bg-white/80"
                                : "bg-white/14 text-white border border-white/28 hover:bg-white/24"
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
                              setBlurPx(26);
                              setSatPct(195);
                              setTintPct(30);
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
                            min={4}
                            max={42}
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
                            min={8}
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

              {/* Peeking Liquid Glass macOS Dock */}
              <div
                aria-hidden="true"
                className={cn(
                  "hidden items-center gap-2 rounded-[18px] px-2.5 py-2 sm:inline-flex",
                  isLightBackdrop ? "lg-dock-rail" : "lg-dock-rail-dark"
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
            </div>
          </div>

          {/* Clean Bottom Bar beneath the Showcase: Caption + 4 Lighting Mood Dots */}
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
