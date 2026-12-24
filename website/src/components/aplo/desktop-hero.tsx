import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { Command, Download, RotateCcw } from "lucide-react";
import { useI18n } from "@/i18n/context";
import { useTheme } from "@/theme/context";
import { cn } from "@/lib/utils";
import { Button, Kbd, Tooltip } from "@/components/ui";

type WallpaperChoice = "auto" | "sky" | "rose" | "paper";

interface FloatingCubeSpec {
  id: string;
  src: string;
  zh: string;
  en: string;
  pinyin: string;
  /** Initial anchor position in % relative to desktop stage */
  topPct: number;
  leftPct: number;
  mobilePosClass?: string;
  rotDeg: number;
  dur: string;
  delay: string;
  hideOnTiny?: boolean;
}

const FLOATING_CUBES: FloatingCubeSpec[] = [
  {
    id: "finder",
    src: "assets/cube-finder.webp",
    zh: "访达",
    en: "Finder",
    pinyin: "fd",
    topPct: 19,
    leftPct: 11,
    mobilePosClass: "max-sm:!top-[14%] max-sm:!left-[8%]",
    rotDeg: -9,
    dur: "6.4s",
    delay: "0s",
  },
  {
    id: "notes",
    src: "assets/cube-notes.webp",
    zh: "备忘录",
    en: "Notes",
    pinyin: "bwl",
    topPct: 58,
    leftPct: 9,
    mobilePosClass: "max-sm:!top-[74%] max-sm:!left-[11%]",
    rotDeg: 7,
    dur: "7.1s",
    delay: "-1.8s",
  },
  {
    id: "music",
    src: "assets/cube-music.webp",
    zh: "音乐",
    en: "Music",
    pinyin: "yy",
    topPct: 22,
    leftPct: 81,
    mobilePosClass: "max-sm:!top-[15%] max-sm:!left-[76%]",
    rotDeg: 10,
    dur: "6.8s",
    delay: "-2.9s",
  },
  {
    id: "terminal",
    src: "assets/cube-terminal.webp",
    zh: "终端",
    en: "Terminal",
    pinyin: "zd",
    topPct: 60,
    leftPct: 82,
    mobilePosClass: "max-sm:!top-[75%] max-sm:!left-[73%]",
    rotDeg: -8,
    dur: "7.4s",
    delay: "-0.7s",
  },
  {
    id: "safari",
    src: "assets/cube-safari.webp",
    zh: "浏览器",
    en: "Browser",
    pinyin: "llq",
    topPct: 75,
    leftPct: 23,
    rotDeg: -5,
    dur: "6.1s",
    delay: "-3.4s",
    hideOnTiny: true,
  },
  {
    id: "messages",
    src: "assets/cube-messages.webp",
    zh: "信息",
    en: "Messages",
    pinyin: "xx",
    topPct: 74,
    leftPct: 69,
    rotDeg: 6,
    dur: "6.9s",
    delay: "-1.3s",
    hideOnTiny: true,
  },
];

interface DragState {
  id: string;
  startX: number;
  startY: number;
  originX: number;
  originY: number;
  moved: boolean;
}

export function DesktopHero({
  onSummon,
}: {
  onSummon: (initialQuery?: string) => void;
}) {
  const { locale, t } = useI18n();
  const { theme } = useTheme();
  const [wallpaper, setWallpaper] = useState<WallpaperChoice>("auto");
  const [offsets, setOffsets] = useState<Record<string, { x: number; y: number }>>({});
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [chordPressed, setChordPressed] = useState(false);
  const dragRef = useRef<DragState | null>(null);

  const effectiveWall =
    wallpaper === "auto" ? (theme === "dark" ? "rose" : "sky") : wallpaper;

  const isDarkSurface = effectiveWall === "rose" || (effectiveWall === "paper" && theme === "dark");
  const hasMovedAny = Object.keys(offsets).length > 0;

  // Pulse the hero chord when user taps Space / Ctrl+Opt+Space / Cmd+K
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;
      if ((e.metaKey && e.key.toLowerCase() === "k") || (e.ctrlKey && e.altKey && e.code === "Space")) {
        setChordPressed(true);
        window.setTimeout(() => setChordPressed(false), 220);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const handlePointerDown = (cube: FloatingCubeSpec, e: ReactPointerEvent<HTMLButtonElement>) => {
    const cur = offsets[cube.id] ?? { x: 0, y: 0 };
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      id: cube.id,
      startX: e.clientX,
      startY: e.clientY,
      originX: cur.x,
      originY: cur.y,
      moved: false,
    };
    setDraggingId(cube.id);
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const st = dragRef.current;
    if (!st) return;
    const dx = e.clientX - st.startX;
    const dy = e.clientY - st.startY;
    if (Math.hypot(dx, dy) > 6) st.moved = true;
    if (st.moved) {
      setOffsets((prev) => ({
        ...prev,
        [st.id]: { x: st.originX + dx, y: st.originY + dy },
      }));
    }
  };

  const handlePointerUp = (cube: FloatingCubeSpec, e: ReactPointerEvent<HTMLButtonElement>) => {
    const st = dragRef.current;
    if (!st) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    const wasClick = !st.moved;
    dragRef.current = null;
    setDraggingId(null);
    if (wasClick) {
      onSummon(cube.pinyin);
    }
  };

  const wallOptions: Array<{ id: WallpaperChoice; label: string; dot: string }> = [
    {
      id: "sky",
      label: t.hero.wallSky,
      dot: "linear-gradient(135deg, #2584FF, #E6F2FF)",
    },
    {
      id: "rose",
      label: t.hero.wallRose,
      dot: "linear-gradient(135deg, #1E3A8A, #B91C1C)",
    },
    {
      id: "paper",
      label: t.hero.wallPaper,
      dot: theme === "dark" ? "#232834" : "#E5E9F0",
    },
  ];

  return (
    <section id="top" className="relative p-0 sm:p-3">
      {/* Full-viewport Atmospheric Mac Desktop Stage */}
      <div
        data-continuous-corner="true"
        data-concentric-meta="R28 · p12 → r16"
        className={cn(
          "relative mx-auto flex min-h-[calc(100dvh-16px)] sm:min-h-[calc(100dvh-24px)] max-w-[1440px] flex-col items-center justify-center overflow-hidden",
          "rounded-none sm:rounded-[28px]",
          "border-0 sm:border sm:border-[var(--border-subtle)] shadow-none sm:shadow-[var(--shadow-stage)]",
          "transition-colors duration-[360ms] ease-[var(--ease-move)]",
          effectiveWall === "paper" ? "bg-[var(--bg-surface)]" : "bg-[#0d1930]"
        )}
      >
        {/* Wallpaper Layers (Cross-faded, zero CLS) */}
        <img
          src="assets/sky.webp"
          alt=""
          aria-hidden="true"
          fetchPriority="high"
          className={cn(
            "pointer-events-none absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-[480ms] ease-[var(--ease-move)]",
            effectiveWall === "sky" ? "opacity-100" : "opacity-0"
          )}
        />
        <img
          src="assets/rose-wallpaper.webp"
          alt=""
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute inset-0 h-full w-full object-cover object-center scale-[1.03] transition-opacity duration-[480ms] ease-[var(--ease-move)]",
            effectiveWall === "rose" ? "opacity-100" : "opacity-0"
          )}
        />

        {/* Delicate Optical Scrim for contrast & depth */}
        {effectiveWall === "sky" && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "radial-gradient(ellipse 70% 60% at 50% 42%, rgba(255,255,255,0.10) 0%, rgba(12,48,118,0.16) 100%)",
            }}
          />
        )}
        {effectiveWall === "rose" && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "radial-gradient(ellipse 76% 64% at 50% 45%, rgba(8,10,16,0.22) 0%, rgba(6,8,14,0.62) 100%)",
            }}
          />
        )}

        {/* Draggable, Tactile 3D Glossy App Cubes (Playful Desktop Toys!) */}
        <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
          {FLOATING_CUBES.map((cube) => {
            const off = offsets[cube.id] ?? { x: 0, y: 0 };
            const isDragging = draggingId === cube.id;
            return (
              <div
                key={cube.id}
                style={{
                  top: `${cube.topPct}%`,
                  left: `${cube.leftPct}%`,
                  transform: `translate(${off.x}px, ${off.y}px)`,
                }}
                className={cn(
                  "pointer-events-auto absolute",
                  cube.mobilePosClass,
                  cube.hideOnTiny && "hidden sm:block"
                )}
              >
                <Tooltip
                  side="bottom"
                  content={`${locale === "zh" ? cube.zh : cube.en} · ${cube.pinyin}`}
                >
                  <button
                    type="button"
                    aria-label={`${locale === "zh" ? cube.zh : cube.en} (${cube.pinyin})`}
                    onPointerDown={(e) => handlePointerDown(cube, e)}
                    onPointerMove={handlePointerMove}
                    onPointerUp={(e) => handlePointerUp(cube, e)}
                    onPointerCancel={() => {
                      dragRef.current = null;
                      setDraggingId(null);
                    }}
                    style={
                      {
                        ["--cube-rot" as string]: `${cube.rotDeg}deg`,
                        ["--cube-dur" as string]: cube.dur,
                        ["--cube-delay" as string]: cube.delay,
                      } as React.CSSProperties
                    }
                    className={cn(
                      "cube-shadow touch-none select-none cursor-grab active:cursor-grabbing rounded-[20px] p-0 bg-transparent border-0",
                      "h-[60px] w-[60px] sm:h-[84px] sm:w-[84px] lg:h-[96px] lg:w-[96px]",
                      "transition-transform duration-[200ms] ease-[var(--ease-spring)]",
                      !isDragging && !offsets[cube.id] && "cube-float",
                      isDragging ? "scale-110 z-30" : "hover:scale-108"
                    )}
                  >
                    <img
                      src={cube.src}
                      width={256}
                      height={256}
                      alt=""
                      draggable={false}
                      className="pointer-events-none h-full w-full select-none object-contain"
                    />
                  </button>
                </Tooltip>
              </div>
            );
          })}
        </div>

        {/* Centerpiece: ZERO-SLOGAN Sculptural 3D Wordmark + Physical Trigger Chord */}
        <div className="relative z-20 flex w-full max-w-2xl flex-col items-center px-6 pt-20 pb-24 text-center sm:pt-24 sm:pb-20">
          <h1 className="sr-only">Aplo</h1>
          <img
            src="assets/aplo-wordmark.webp"
            width={2172}
            height={724}
            alt="Aplo"
            draggable={false}
            fetchPriority="high"
            className="wordmark-sculpture h-auto w-[260px] select-none sm:w-[400px] lg:w-[460px]"
          />

          <p
            className={cn(
              "mt-4 font-mono text-xs font-medium tracking-wide sm:text-[13px]",
              effectiveWall === "sky"
                ? "text-white drop-shadow-[0_1px_6px_rgba(12,48,118,0.45)]"
                : isDarkSurface
                  ? "text-white/80 drop-shadow-[0_1px_8px_rgba(0,0,0,0.6)]"
                  : "text-[var(--fg-secondary)]"
            )}
          >
            {t.hero.whisper}
          </p>

          {/* Signature Physical Summon Chord Button */}
          <button
            type="button"
            onClick={() => onSummon("")}
            data-continuous-corner="true"
            className={cn(
              "group desktop-menubar-glass mt-8 inline-flex items-center gap-2 rounded-[16px] p-2 pr-3",
              "transition-transform duration-[160ms] ease-[var(--ease-snap)] hover:-translate-y-0.5 active:translate-y-[1px]"
            )}
          >
            <span className="flex items-center gap-1">
              <Kbd active={chordPressed}>⌃</Kbd>
              <Kbd active={chordPressed}>⌥</Kbd>
              <Kbd active={chordPressed} className="px-3">
                Space
              </Kbd>
            </span>
            <span
              className={cn(
                "pl-1 text-xs font-semibold",
                effectiveWall === "rose"
                  ? "text-white/90"
                  : "text-[var(--fg-primary)]"
              )}
            >
              {t.hero.chordHint}
            </span>
          </button>

          {/* Quiet Tactile Dual Action Pills */}
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <a
              href="https://github.com/Zyz-o/Aplo/releases"
              target="_blank"
              rel="noopener noreferrer"
            >
              <Button variant="accent" size="lg" radiusPx={12}>
                <Download className="h-4 w-4" />
                <span>{t.hero.download}</span>
              </Button>
            </a>

            <Button
              variant="tactile"
              size="lg"
              radiusPx={12}
              onClick={() => onSummon("")}
            >
              <Command className="h-4 w-4 text-[var(--accent-primary)]" />
              <span>{t.hero.openLauncher}</span>
            </Button>
          </div>
        </div>

        {/* Bottom-Left: Appears gracefully only after dragging a 3D cube */}
        {hasMovedAny && (
          <div className="absolute bottom-4 left-4 z-20 hidden sm:block">
            <Button
              variant="glass"
              size="xs"
              radiusPx={8}
              onClick={() => setOffsets({})}
              className="animate-pop-in"
            >
              <RotateCcw className="h-3 w-3" />
              <span>{t.hero.resetCubes}</span>
            </Button>
          </div>
        )}

        {/* Bottom-Right: Playful macOS-Style Wallpaper Dot Switcher */}
        <div
          data-continuous-corner="true"
          className="desktop-menubar-glass absolute right-4 bottom-4 z-20 hidden items-center gap-1.5 rounded-full p-1.5 sm:inline-flex"
          role="group"
          aria-label={t.hero.wallpaperLabel}
        >
          {wallOptions.map((opt) => {
            const active = effectiveWall === opt.id;
            return (
              <Tooltip key={opt.id} side="top" content={opt.label}>
                <button
                  type="button"
                  onClick={() => setWallpaper(opt.id)}
                  aria-label={opt.label}
                  aria-pressed={active}
                  className={cn(
                    "h-5 w-5 rounded-full border transition-transform duration-[140ms]",
                    active
                      ? "scale-110 border-white ring-2 ring-[var(--accent-primary)]"
                      : "border-black/15 opacity-80 hover:opacity-100 hover:scale-105"
                  )}
                  style={{ background: opt.dot }}
                />
              </Tooltip>
            );
          })}
        </div>
      </div>
    </section>
  );
}
