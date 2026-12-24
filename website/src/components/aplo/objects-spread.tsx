import { useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Calculator,
  RotateCcw,
  Search,
  ShieldAlert,
  Terminal,
  Undo2,
  X,
} from "lucide-react";
import { useI18n } from "@/i18n/context";
import {
  flattenApps,
  LAUNCHER_ENTRIES,
  matchApp,
  SLASH_COMMANDS,
  type SlashCommand,
} from "@/lib/apps-data";
import { calculate } from "@/lib/calculator";
import { computeDragRipplePx } from "@/tokens";
import { cn } from "@/lib/utils";
import {
  Accordion,
  Badge,
  Button,
  CopyButton,
  ResponsiveOverlay,
  Select,
  Slider,
  Surface,
  Switch,
} from "@/components/ui";
import { AppGlyph } from "./app-glyph";

interface CubeItem {
  id: string;
  src: string;
  zh: string;
  en: string;
  pinyin: string;
}

const INITIAL_CUBES: CubeItem[] = [
  { id: "finder", src: "assets/cube-finder.webp", zh: "访达", en: "Finder", pinyin: "fd" },
  { id: "music", src: "assets/cube-music.webp", zh: "音乐", en: "Music", pinyin: "yy" },
  { id: "notes", src: "assets/cube-notes.webp", zh: "备忘录", en: "Notes", pinyin: "bwl" },
  { id: "safari", src: "assets/cube-safari.webp", zh: "浏览器", en: "Browser", pinyin: "llq" },
  { id: "terminal", src: "assets/cube-terminal.webp", zh: "终端", en: "Terminal", pinyin: "zd" },
  { id: "messages", src: "assets/cube-messages.webp", zh: "信息", en: "Messages", pinyin: "xx" },
];

export function ObjectsSpread() {
  const { locale, t } = useI18n();

  // Object 1: Search Toy
  const [query, setQuery] = useState("bwl");
  const [pendingCmd, setPendingCmd] = useState<SlashCommand | null>(null);
  const [cmdToast, setCmdToast] = useState("");
  const allApps = useMemo(() => flattenApps(LAUNCHER_ENTRIES), []);
  const trimmed = query.trim();
  const mathVal = useMemo(() => calculate(trimmed), [trimmed]);
  const slashCmd = useMemo(() => {
    if (!trimmed.startsWith("/")) return null;
    const tok = trimmed.slice(1).toLowerCase();
    if (!tok) return SLASH_COMMANDS[0];
    return (
      SLASH_COMMANDS.find(
        (c) => c.id.startsWith(tok) || c.aliases.some((a) => a.toLowerCase().includes(tok))
      ) ?? null
    );
  }, [trimmed]);
  const matchedApps = useMemo(() => {
    if (!trimmed || mathVal !== null || slashCmd !== null) return [];
    return allApps.filter((a) => matchApp(a, trimmed)).slice(0, 4);
  }, [allApps, trimmed, mathVal, slashCmd]);

  // Object 2: Dual Layout Morph Toy
  const [isFull, setIsFull] = useState(false);
  const [profiles, setProfiles] = useState({
    compact: { cols: 4, scale: 96, blur: 18, scroll: "continuous" as "continuous" | "paged" },
    full: { cols: 6, scale: 108, blur: 24, scroll: "paged" as "continuous" | "paged" },
  });
  const modeKey = isFull ? "full" : "compact";
  const prof = profiles[modeKey];
  const patchProf = (patch: Partial<(typeof profiles)["compact"]>) => {
    setProfiles((p) => ({ ...p, [modeKey]: { ...p[modeKey], ...patch } }));
  };

  // Object 3: 3D Cube Drag-Ripple + 50-Step Undo
  const [cubes, setCubes] = useState<CubeItem[]>(INITIAL_CUBES);
  const [history, setHistory] = useState<CubeItem[][]>([]);
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [overIdx, setOverIdx] = useState<number | null>(null);

  const moveCube = (from: number, to: number) => {
    if (to < 0 || to >= cubes.length || from === to) return;
    const next = [...cubes];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    setHistory((h) => [...h.slice(-49), cubes]);
    setCubes(next);
  };

  return (
    <section id="play" className="scroll-mt-20 py-14 sm:py-20">
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
        <div className="grid gap-4 lg:grid-cols-12">
          {/* OBJECT 1 (Span 7): Floating Search Toy */}
          <Surface
            radius={28}
            paddingStep={4}
            variant="card"
            className="flex flex-col justify-between gap-4 lg:col-span-7"
          >
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="text-lg font-bold text-[var(--fg-primary)]">
                {t.objects.searchTitle}
              </h2>
              <span className="text-xs text-[var(--fg-muted)]">{t.objects.searchSub}</span>
            </div>

            {/* Atmospheric mini backdrop holding the live spotlight bar */}
            <Surface
              paddingStep={4}
              variant="recessed"
              className="flex flex-1 min-h-[224px] flex-col justify-center gap-3 overflow-hidden"
              style={{
                background:
                  "radial-gradient(circle at 18% 22%, color-mix(in oklch, var(--accent-primary) 18%, transparent), transparent 58%), radial-gradient(circle at 86% 80%, color-mix(in oklch, var(--accent-rose) 12%, transparent), transparent 58%), var(--bg-recessed)",
              }}
            >
              {/* Search Bar */}
              <div
                data-continuous-corner="true"
                className={cn(
                  "liquid-glass-strong flex h-12 items-center gap-2.5 rounded-[12px] px-3.5",
                  "focus-within:border-[var(--accent-primary)] focus-within:shadow-[0_0_0_3px_var(--accent-soft)]"
                )}
              >
                <Search className="h-4 w-4 shrink-0 text-[var(--accent-primary)]" />
                <input
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setCmdToast("");
                  }}
                  placeholder={t.instrument.searchPlaceholder}
                  className="min-w-0 flex-1 bg-transparent text-sm font-medium text-[var(--fg-primary)] placeholder:text-[var(--fg-muted)] outline-none"
                />
                {query && (
                  <button
                    type="button"
                    aria-label={t.instrument.clear}
                    onClick={() => setQuery("")}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-[6px] bg-[var(--bg-recessed)] text-[var(--fg-secondary)]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {/* Dynamic Result Area (Fixed min-height -> Zero CLS) */}
              <div className="min-h-[76px] flex items-center">
                {mathVal !== null ? (
                  <div
                    data-continuous-corner="true"
                    className="liquid-glass-strong flex w-full items-center justify-between gap-3 rounded-[12px] p-3 animate-pop-in"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[8px] bg-[var(--accent-soft)] text-[var(--accent-primary)]">
                        <Calculator className="h-5 w-5" />
                      </span>
                      <div className="min-w-0">
                        <div className="font-mono text-lg font-bold tabular-nums text-[var(--fg-primary)]">
                          = {mathVal}
                        </div>
                        <div className="truncate text-[11px] text-[var(--fg-secondary)]">
                          {t.instrument.mathSub}
                        </div>
                      </div>
                    </div>
                    <CopyButton
                      value={mathVal}
                      label={t.instrument.copyResult}
                      copiedLabel={t.instrument.copiedResult}
                      variant="accent"
                      size="sm"
                      radiusPx={8}
                    />
                  </div>
                ) : slashCmd ? (
                  <div
                    data-continuous-corner="true"
                    className="liquid-glass-strong flex w-full items-center justify-between gap-3 rounded-[12px] p-3 animate-pop-in"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[8px] bg-[var(--accent-soft)] text-[var(--accent-primary)]">
                        <Terminal className="h-5 w-5" />
                      </span>
                      <div className="min-w-0">
                        <div className="font-mono text-sm font-bold text-[var(--fg-primary)]">
                          /{slashCmd.id} · {locale === "zh" ? slashCmd.zhTitle : slashCmd.enTitle}
                        </div>
                        <div className="truncate text-[11px] text-[var(--fg-secondary)]">
                          {cmdToast || (locale === "zh" ? slashCmd.zhDesc : slashCmd.enDesc)}
                        </div>
                      </div>
                    </div>
                    <Button
                      variant={slashCmd.destructive ? "destructive" : "accent"}
                      size="sm"
                      radiusPx={8}
                      onClick={() => setPendingCmd(slashCmd)}
                    >
                      {t.instrument.cmdPreview}
                    </Button>
                  </div>
                ) : matchedApps.length > 0 ? (
                  <div className="grid w-full grid-cols-2 gap-2 sm:grid-cols-4 animate-pop-in">
                    {matchedApps.map((app) => (
                      <div
                        key={app.id}
                        data-continuous-corner="true"
                        className="liquid-glass-strong flex items-center gap-2.5 rounded-[12px] p-2.5"
                      >
                        <AppGlyph app={app} size="sm" />
                        <div className="min-w-0">
                          <div className="truncate text-xs font-semibold text-[var(--fg-primary)]">
                            {locale === "zh" ? app.zh : app.en}
                          </div>
                          <div className="font-mono text-[10px] text-[var(--accent-primary)]">
                            {app.initials}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="w-full text-center font-mono text-xs text-[var(--fg-muted)]">
                    {t.instrument.emptyQuery}
                  </div>
                )}
              </div>

              {/* Query Chips */}
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { q: "bwl", label: t.instrument.presetPinyin },
                  { q: "=(128+64)*3", label: t.instrument.presetMath },
                  { q: "＝０．５×４", label: t.instrument.presetPower },
                  { q: "/sleep", label: t.instrument.presetSlash },
                ].map((chip) => (
                  <Button
                    key={chip.q}
                    variant={query === chip.q ? "accent" : "tactile"}
                    size="xs"
                    radiusPx={8}
                    className="font-mono"
                    onClick={() => {
                      setQuery(chip.q);
                      setCmdToast("");
                    }}
                  >
                    {chip.label}
                  </Button>
                ))}
              </div>
            </Surface>
          </Surface>

          {/* OBJECT 2 (Span 5): Two Independent Layouts Switch */}
          <Surface
            radius={28}
            paddingStep={4}
            variant="card"
            className="flex flex-col justify-between gap-4 lg:col-span-5"
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-bold text-[var(--fg-primary)]">
                  {t.objects.layoutsTitle}
                </h2>
                <p className="text-xs text-[var(--fg-muted)]">{t.objects.layoutsSub}</p>
              </div>

              <div className="inline-flex items-center gap-2">
                <span className="text-[11px] font-semibold text-[var(--fg-secondary)]">
                  {isFull ? t.morph.full : t.morph.compact}
                </span>
                <Switch
                  checked={isFull}
                  onCheckedChange={setIsFull}
                  ariaLabel={t.objects.layoutsTitle}
                />
              </div>
            </div>

            {/* Live Morphing Window */}
            <div
              data-continuous-corner="true"
              className="flex h-[148px] items-center justify-center rounded-[12px] p-3"
              style={{
                background:
                  "linear-gradient(135deg, color-mix(in oklch, var(--accent-primary) 16%, transparent), color-mix(in oklch, var(--accent-rose) 12%, transparent)), var(--bg-recessed)",
              }}
            >
              <div
                data-continuous-corner="true"
                style={{
                  backdropFilter: `blur(${prof.blur}px) saturate(170%)`,
                  WebkitBackdropFilter: `blur(${prof.blur}px) saturate(170%)`,
                }}
                className={cn(
                  "flex flex-col justify-between border border-[var(--border-strong)] bg-[var(--bg-glass-strong)] shadow-[var(--shadow-card)] transition-all duration-[280ms] ease-[var(--ease-move)]",
                  isFull ? "h-full w-full rounded-[8px] p-2.5" : "h-[112px] w-[72%] rounded-[16px] p-2.5"
                )}
              >
                <div
                  className="grid gap-1.5"
                  style={{ gridTemplateColumns: `repeat(${prof.cols}, minmax(0, 1fr))` }}
                >
                  {INITIAL_CUBES.slice(0, Math.min(6, prof.cols)).map((c) => (
                    <img
                      key={c.id}
                      src={c.src}
                      width={256}
                      height={256}
                      alt=""
                      className="mx-auto h-7 w-7 object-contain transition-transform duration-[180ms]"
                      style={{ transform: `scale(${prof.scale / 100})` }}
                    />
                  ))}
                </div>
                <div className="flex items-center justify-between font-mono text-[10px] text-[var(--fg-muted)] tabular-nums">
                  <span>{isFull ? "FULL" : "PANEL"}</span>
                  <span>
                    {prof.cols}× · {prof.scale}% · {prof.blur}px
                  </span>
                </div>
              </div>
            </div>

            {/* Compact Independent Profile Sliders */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <div className="flex justify-between text-[11px] font-medium text-[var(--fg-secondary)] tabular-nums">
                  <span>{t.morph.columns}</span>
                  <span className="font-mono font-bold text-[var(--fg-primary)]">
                    {prof.cols} {t.morph.colsUnit}
                  </span>
                </div>
                <Slider
                  value={prof.cols}
                  onValueChange={(cols) => patchProf({ cols })}
                  min={3}
                  max={6}
                  step={1}
                  ariaLabel={t.morph.columns}
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-[11px] font-medium text-[var(--fg-secondary)] tabular-nums">
                  <span>{t.morph.blur}</span>
                  <span className="font-mono font-bold text-[var(--fg-primary)]">{prof.blur}px</span>
                </div>
                <Slider
                  value={prof.blur}
                  onValueChange={(blur) => patchProf({ blur })}
                  min={6}
                  max={30}
                  step={2}
                  ariaLabel={t.morph.blur}
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-medium text-[var(--fg-secondary)]">
                {t.morph.scroll}
              </span>
              <Select
                value={prof.scroll}
                onValueChange={(scroll) => patchProf({ scroll })}
                ariaLabel={t.morph.scroll}
                options={[
                  { value: "continuous", label: t.morph.continuous },
                  { value: "paged", label: t.morph.paged },
                ]}
              />
            </div>
          </Surface>

          {/* OBJECT 3 (Span 5): 3D Cube Drag-Ripple & 50-Step Undo */}
          <Surface
            radius={28}
            paddingStep={4}
            variant="card"
            className="flex flex-col justify-between gap-4 lg:col-span-5"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-lg font-bold text-[var(--fg-primary)]">
                  {t.objects.dragTitle}
                </h2>
                <p className="text-xs text-[var(--fg-muted)]">{t.objects.dragSub}</p>
              </div>
              <div className="flex items-center gap-1.5">
                <Badge variant="neutral" size="sm">
                  {history.length}/50
                </Badge>
                <Button
                  variant="tactile"
                  size="xs"
                  radiusPx={8}
                  disabled={history.length === 0}
                  aria-label={t.drag.history}
                  onClick={() => {
                    if (history.length === 0) return;
                    setCubes(history[history.length - 1]);
                    setHistory((h) => h.slice(0, -1));
                  }}
                >
                  <Undo2 className="h-3 w-3" />
                </Button>
                <Button
                  variant="ghost"
                  size="xs"
                  radiusPx={8}
                  aria-label={t.drag.reset}
                  onClick={() => {
                    setCubes(INITIAL_CUBES);
                    setHistory([]);
                  }}
                >
                  <RotateCcw className="h-3 w-3" />
                </Button>
              </div>
            </div>

            <Surface paddingStep={3} variant="recessed">
              <div className="grid grid-cols-3 gap-2">
                {cubes.map((cube, idx) => {
                  let ripple = 0;
                  if (dragIdx !== null && overIdx !== null && idx !== dragIdx) {
                    const dist = Math.abs(idx - overIdx);
                    const dir = idx >= overIdx ? 1 : -1;
                    ripple = dir * computeDragRipplePx(dist === 0 ? 1 : dist + 1);
                  }
                  return (
                    <div
                      key={cube.id}
                      draggable
                      onDragStart={() => setDragIdx(idx)}
                      onDragOver={(e) => {
                        e.preventDefault();
                        if (overIdx !== idx) setOverIdx(idx);
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        if (dragIdx !== null) moveCube(dragIdx, idx);
                        setDragIdx(null);
                        setOverIdx(null);
                      }}
                      onDragEnd={() => {
                        setDragIdx(null);
                        setOverIdx(null);
                      }}
                      data-continuous-corner="true"
                      style={{
                        transform: ripple
                          ? `translateX(${ripple}px)`
                          : dragIdx === idx
                            ? "scale(0.92)"
                            : undefined,
                      }}
                      className={cn(
                        "flex flex-col items-center gap-1.5 rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5 cursor-grab active:cursor-grabbing",
                        "transition-[transform,opacity,border-color] duration-[220ms] ease-[var(--ease-spring)]",
                        dragIdx === idx && "opacity-40 border-dashed border-[var(--accent-primary)]",
                        overIdx === idx &&
                          dragIdx !== null &&
                          dragIdx !== idx &&
                          "ring-2 ring-[var(--accent-primary)]/60"
                      )}
                    >
                      <img
                        src={cube.src}
                        width={256}
                        height={256}
                        alt=""
                        draggable={false}
                        className="h-11 w-11 object-contain"
                      />
                      <span className="truncate text-[11px] font-semibold text-[var(--fg-primary)]">
                        {locale === "zh" ? cube.zh : cube.en}
                      </span>
                      <div className="flex items-center gap-1">
                        <Button
                          variant="subtle"
                          size="xs"
                          radiusPx={6}
                          disabled={idx === 0}
                          onClick={() => moveCube(idx, idx - 1)}
                          aria-label={t.drag.left}
                          className="h-6 w-6 p-0"
                        >
                          <ArrowLeft className="h-3 w-3" />
                        </Button>
                        <Button
                          variant="subtle"
                          size="xs"
                          radiusPx={6}
                          disabled={idx === cubes.length - 1}
                          onClick={() => moveCube(idx, idx + 1)}
                          aria-label={t.drag.right}
                          className="h-6 w-6 p-0"
                        >
                          <ArrowRight className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </Surface>
          </Surface>

          {/* OBJECT 4 (Span 7): Monospaced Thermal Privacy Receipt */}
          <Surface
            radius={28}
            paddingStep={4}
            variant="card"
            className="flex flex-col justify-between gap-4 bg-[var(--bg-receipt)] lg:col-span-7"
          >
            <div className="flex items-center justify-between gap-2 pb-2 receipt-divider border-t-0 border-b border-dashed border-[var(--border-strong)]">
              <div className="font-mono text-xs font-bold tracking-widest text-[var(--fg-primary)]">
                {t.objects.receiptTitle}
              </div>
              <Badge variant="emerald" size="sm">
                {t.objects.receiptSub}
              </Badge>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {t.objects.receiptRows.map((row) => (
                <div
                  key={row.k}
                  className="flex items-center justify-between border-b border-dashed border-[var(--border-subtle)] py-1.5 text-xs font-mono"
                >
                  <span className="text-[var(--fg-secondary)]">{row.k}</span>
                  <span className="font-bold tabular-nums text-[var(--fg-primary)]">{row.v}</span>
                </div>
              ))}
            </div>

            <Accordion
              items={[
                { value: "data", title: t.objects.receiptAcc1Q, content: t.objects.receiptAcc1A },
                { value: "import", title: t.objects.receiptAcc2Q, content: t.objects.receiptAcc2A },
                { value: "safe", title: t.objects.receiptAcc3Q, content: t.objects.receiptAcc3A },
              ]}
            />

            <p className="font-mono text-[11px] text-[var(--fg-muted)]">
              {t.objects.receiptFooter}
            </p>
          </Surface>
        </div>
      </div>

      {/* Safe-Cancel Slash Command Overlay */}
      <ResponsiveOverlay
        open={pendingCmd !== null}
        onOpenChange={(open) => {
          if (!open) setPendingCmd(null);
        }}
        title={
          pendingCmd ? (
            <span className="inline-flex items-center gap-2">
              <ShieldAlert className="h-5 w-5 text-[var(--accent-primary)]" />
              <span>
                /{pendingCmd.id} · {locale === "zh" ? pendingCmd.zhTitle : pendingCmd.enTitle}
              </span>
            </span>
          ) : null
        }
        closeLabel={t.nav.close}
        footer={
          <div className="flex w-full flex-col-reverse gap-2 sm:w-auto sm:flex-row">
            <Button
              variant="tactile"
              size="md"
              className="w-full sm:w-auto"
              onClick={() => {
                setPendingCmd(null);
                setCmdToast(t.instrument.simulatedDone);
              }}
            >
              {t.instrument.cancel}
            </Button>
            <Button
              variant={pendingCmd?.destructive ? "destructive" : "accent"}
              size="md"
              className="w-full sm:w-auto"
              onClick={() => {
                setPendingCmd(null);
                setCmdToast(t.instrument.simulatedDone);
              }}
            >
              {t.instrument.confirmSimulated}
            </Button>
          </div>
        }
      >
        {pendingCmd && (
          <p className="text-sm text-[var(--fg-secondary)]">
            {locale === "zh" ? pendingCmd.zhConfirm : pendingCmd.enConfirm}
          </p>
        )}
      </ResponsiveOverlay>
    </section>
  );
}
