import { useCallback, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  Calculator,
  ChevronRight,
  Command,
  GripVertical,
  Info,
  Maximize2,
  Minimize2,
  Redo2,
  Search,
  ShieldAlert,
  Terminal,
  Undo2,
  X,
} from "lucide-react";
import { useI18n } from "@/i18n/context";
import {
  flattenApps,
  isFolder,
  LAUNCHER_ENTRIES,
  matchApp,
  SLASH_COMMANDS,
  type AppCategory,
  type LauncherEntry,
  type MockApp,
  type SlashCommand,
} from "@/lib/apps-data";
import { calculate } from "@/lib/calculator";
import { computeDragRipplePx } from "@/tokens";
import { cn } from "@/lib/utils";
import { Badge, Button, CopyButton, Kbd, ResponsiveOverlay, Surface } from "@/components/ui";
import { AppGlyph } from "./app-glyph";

export interface LauncherInstrumentProps {
  initialQuery?: string;
  compactHeader?: boolean;
  className?: string;
}

export function LauncherInstrument({
  initialQuery = "",
  compactHeader = false,
  className,
}: LauncherInstrumentProps) {
  const { locale, t } = useI18n();
  const [entries, setEntries] = useState<LauncherEntry[]>(LAUNCHER_ENTRIES);
  const [historyPast, setHistoryPast] = useState<LauncherEntry[][]>([]);
  const [historyFuture, setHistoryFuture] = useState<LauncherEntry[][]>([]);
  const [query, setQuery] = useState(initialQuery);
  const [selectedCat, setSelectedCat] = useState<"all" | AppCategory>("all");
  const [openFolderId, setOpenFolderId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<"compact" | "fullscreen">("compact");
  const [showCmdBadges, setShowCmdBadges] = useState(false);

  // Drag-Ripple state (Vibe Design Tips #005)
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);

  // Overlays: Quick Look & Safe-Cancel Slash Command Confirmation
  const [inspectApp, setInspectApp] = useState<MockApp | null>(null);
  const [pendingCmd, setPendingCmd] = useState<SlashCommand | null>(null);
  const [statusMessage, setStatusMessage] = useState<string>("");
  const inputRef = useRef<HTMLInputElement>(null);

  const allApps = useMemo(() => flattenApps(entries), [entries]);
  const trimmed = query.trim();

  const mathResult = useMemo(() => calculate(trimmed), [trimmed]);

  const matchedCommand = useMemo(() => {
    if (!trimmed.startsWith("/")) return null;
    const token = trimmed.slice(1).toLowerCase();
    if (!token) return SLASH_COMMANDS[0];
    return (
      SLASH_COMMANDS.find(
        (c) =>
          c.id.startsWith(token) ||
          c.aliases.some((alias) => alias.toLowerCase().includes(token))
      ) ?? null
    );
  }, [trimmed]);

  const activeFolder = useMemo(() => {
    if (trimmed || !openFolderId) return null;
    const found = entries.find((e) => e.id === openFolderId);
    return found && isFolder(found) ? found : null;
  }, [entries, openFolderId, trimmed]);

  const searchMatches = useMemo(() => {
    if (!trimmed || mathResult !== null || matchedCommand !== null) return [];
    return allApps.filter((app) => matchApp(app, trimmed));
  }, [allApps, trimmed, mathResult, matchedCommand]);

  const visibleEntries: LauncherEntry[] = useMemo(() => {
    if (trimmed) {
      if (mathResult !== null || matchedCommand !== null) return [];
      return selectedCat === "all"
        ? searchMatches
        : searchMatches.filter((a) => a.category === selectedCat);
    }
    if (activeFolder) return activeFolder.children;
    return entries;
  }, [trimmed, mathResult, matchedCommand, selectedCat, searchMatches, activeFolder, entries]);

  const canDragReorder = !trimmed && !activeFolder;

  const commitOrder = useCallback(
    (next: LauncherEntry[]) => {
      setHistoryPast((prev) => [...prev.slice(-49), entries]);
      setHistoryFuture([]);
      setEntries(next);
      setStatusMessage(t.instrument.reorderToast);
    },
    [entries, t.instrument.reorderToast]
  );

  const handleUndo = useCallback(() => {
    if (historyPast.length === 0) return;
    const previous = historyPast[historyPast.length - 1];
    setHistoryPast((p) => p.slice(0, -1));
    setHistoryFuture((f) => [entries, ...f.slice(0, 49)]);
    setEntries(previous);
  }, [historyPast, entries]);

  const handleRedo = useCallback(() => {
    if (historyFuture.length === 0) return;
    const next = historyFuture[0];
    setHistoryFuture((f) => f.slice(1));
    setHistoryPast((p) => [...p.slice(-49), entries]);
    setEntries(next);
  }, [historyFuture, entries]);

  const handleDrop = useCallback(
    (targetIdx: number) => {
      if (dragIndex === null || dragIndex === targetIdx || !canDragReorder) {
        setDragIndex(null);
        setHoverIndex(null);
        return;
      }
      const next = [...entries];
      const [moved] = next.splice(dragIndex, 1);
      next.splice(targetIdx, 0, moved);
      commitOrder(next);
      setDragIndex(null);
      setHoverIndex(null);
    },
    [dragIndex, canDragReorder, entries, commitOrder]
  );

  const categories: Array<{ key: "all" | AppCategory; label: string }> = [
    { key: "all", label: t.instrument.catAll },
    { key: "dev", label: t.instrument.catDev },
    { key: "prod", label: t.instrument.catProd },
    { key: "design", label: t.instrument.catDesign },
    { key: "sys", label: t.instrument.catSys },
  ];

  return (
    <div className={cn("flex flex-col gap-3", className)}>
      {/* Outer Machined Chassis: R = 32px, equidistant p = 8px -> Inner Stage R = 24px */}
      <Surface
        radius={32}
        paddingStep={2}
        variant="elevated"
        className="shadow-[var(--shadow-stage)]"
      >
        {/* Inner Instrument Stage: auto R = 24px, equidistant p = 12px -> Inner Search/Grid R = 12px */}
        <Surface
          paddingStep={3}
          variant="recessed"
          className="flex flex-col gap-3"
        >
          {/* Instrument Top Telemetry Bar */}
          {!compactHeader && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                {activeFolder ? (
                  <Button
                    variant="tactile"
                    size="xs"
                    onClick={() => setOpenFolderId(null)}
                    radiusPx={8}
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>{t.instrument.backToGrid}</span>
                  </Button>
                ) : (
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="h-2 w-2 shrink-0 rounded-full bg-[var(--accent-primary)]" />
                    <span className="truncate font-mono text-xs font-semibold text-[var(--fg-primary)]">
                      {t.instrument.title}
                    </span>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <Button
                  variant={showCmdBadges ? "accent" : "tactile"}
                  size="xs"
                  radiusPx={8}
                  onClick={() => setShowCmdBadges((v) => !v)}
                  title={t.instrument.holdCmd}
                >
                  <Command className="h-3 w-3" />
                  <span className="hidden font-mono sm:inline">1–9</span>
                </Button>

                <Button
                  variant="tactile"
                  size="xs"
                  radiusPx={8}
                  onClick={() =>
                    setViewMode((m) => (m === "compact" ? "fullscreen" : "compact"))
                  }
                >
                  {viewMode === "compact" ? (
                    <Maximize2 className="h-3 w-3" />
                  ) : (
                    <Minimize2 className="h-3 w-3" />
                  )}
                  <span>
                    {viewMode === "compact"
                      ? t.instrument.modeCompact
                      : t.instrument.modeFullscreen}
                  </span>
                </Button>

                <div className="inline-flex items-center gap-1">
                  <Button
                    variant="tactile"
                    size="xs"
                    radiusPx={8}
                    disabled={historyPast.length === 0}
                    onClick={handleUndo}
                    aria-label={t.instrument.undo}
                  >
                    <Undo2 className="h-3 w-3" />
                  </Button>
                  <Button
                    variant="tactile"
                    size="xs"
                    radiusPx={8}
                    disabled={historyFuture.length === 0}
                    onClick={handleRedo}
                    aria-label={t.instrument.redo}
                  >
                    <Redo2 className="h-3 w-3" />
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* Concentric Search Bar (r = 12px, p = 8px) */}
          <div
            data-continuous-corner="true"
            className={cn(
              "flex h-11 items-center gap-2 rounded-[12px] px-3",
              "bg-[var(--bg-surface)] border border-[var(--border-strong)]",
              "focus-within:border-[var(--accent-primary)] focus-within:shadow-[0_0_0_3px_var(--accent-soft)]",
              "transition-[border-color,box-shadow] duration-[160ms]"
            )}
          >
            <Search className="h-4 w-4 shrink-0 text-[var(--accent-primary)]" />
            <input
              ref={inputRef}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setSelectedCat("all");
              }}
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  if (query) setQuery("");
                  else if (openFolderId) setOpenFolderId(null);
                } else if (e.key === "Enter" && matchedCommand) {
                  setPendingCmd(matchedCommand);
                }
              }}
              placeholder={t.instrument.searchPlaceholder}
              aria-label={t.instrument.searchPlaceholder}
              className="min-w-0 flex-1 bg-transparent text-sm text-[var(--fg-primary)] placeholder:text-[var(--fg-muted)] outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setSelectedCat("all");
                  inputRef.current?.focus();
                }}
                aria-label={t.instrument.clear}
                className="inline-flex h-9 w-9 items-center justify-center rounded-[8px] bg-[var(--bg-recessed)] text-[var(--fg-secondary)] hover:text-[var(--fg-primary)]"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Inline Math Result Card */}
          {mathResult !== null && (
            <Surface
              radius={12}
              paddingStep={3}
              variant="card"
              inspectable={false}
              className="flex flex-wrap items-center justify-between gap-3 border-[var(--accent-border)] animate-pop-in"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[8px] bg-[var(--accent-soft)] text-[var(--accent-primary)]">
                  <Calculator className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <div className="font-mono text-lg font-bold tabular-nums text-[var(--fg-primary)]">
                    = {mathResult}
                  </div>
                  <div className="truncate text-xs text-[var(--fg-secondary)]">
                    {t.instrument.mathSub}
                  </div>
                </div>
              </div>
              <CopyButton
                value={mathResult}
                label={t.instrument.copyResult}
                copiedLabel={t.instrument.copiedResult}
                variant="accent"
                size="sm"
                radiusPx={8}
              />
            </Surface>
          )}

          {/* Inline Slash System Command Card */}
          {matchedCommand && (
            <Surface
              radius={12}
              paddingStep={3}
              variant="card"
              inspectable={false}
              className="flex flex-wrap items-center justify-between gap-3 border-[var(--accent-border)] animate-pop-in"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[8px] bg-[var(--accent-soft)] text-[var(--accent-primary)]">
                  <Terminal className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 font-mono text-sm font-bold text-[var(--fg-primary)]">
                    <span>/{matchedCommand.id}</span>
                    <span className="font-sans">
                      {locale === "zh" ? matchedCommand.zhTitle : matchedCommand.enTitle}
                    </span>
                  </div>
                  <div className="text-xs text-[var(--fg-secondary)]">
                    {locale === "zh" ? matchedCommand.zhDesc : matchedCommand.enDesc}
                  </div>
                </div>
              </div>
              <Button
                variant={matchedCommand.destructive ? "destructive" : "accent"}
                size="sm"
                radiusPx={8}
                onClick={() => setPendingCmd(matchedCommand)}
              >
                {t.instrument.cmdPreview}
              </Button>
            </Surface>
          )}

          {/* Category Filter Chips during active search */}
          {trimmed && searchMatches.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              {categories.map((cat) => {
                const count =
                  cat.key === "all"
                    ? searchMatches.length
                    : searchMatches.filter((a) => a.category === cat.key).length;
                if (cat.key !== "all" && count === 0) return null;
                const active = selectedCat === cat.key;
                return (
                  <button
                    key={cat.key}
                    type="button"
                    data-continuous-corner="true"
                    onClick={() => setSelectedCat(cat.key)}
                    className={cn(
                      "inline-flex h-7 items-center gap-1.5 rounded-[8px] px-2.5 text-xs font-medium tabular-nums transition-colors duration-[140ms]",
                      active
                        ? "bg-[var(--accent-primary)] text-[var(--fg-on-accent)]"
                        : "bg-[var(--bg-surface)] text-[var(--fg-secondary)] border border-[var(--border-subtle)] hover:text-[var(--fg-primary)]"
                    )}
                  >
                    <span>{cat.label}</span>
                    <span className="opacity-75">{count}</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Concentric App Grid Stage: R = 12px, p = 4px (step 1) -> inner tiles r = 8px */}
          <Surface
            paddingStep={1}
            variant="card"
            inspectable={false}
            className="min-h-[268px] shadow-none"
          >
            {visibleEntries.length === 0 ? (
              <div className="flex min-h-[240px] flex-col items-center justify-center gap-2 text-center text-sm text-[var(--fg-secondary)]">
                <Search className="h-5 w-5 opacity-45" />
                <p className="max-w-xs">{t.instrument.emptyQuery}</p>
              </div>
            ) : (
              <div
                className={cn(
                  "grid gap-1 p-1",
                  viewMode === "fullscreen"
                    ? "grid-cols-3 sm:grid-cols-4 lg:grid-cols-6"
                    : "grid-cols-3 sm:grid-cols-4"
                )}
              >
                {visibleEntries.map((entry, idx) => {
                  // Vibe Design Tips #005 Wave Ripple Avoidance during drag
                  let rippleShift = 0;
                  if (dragIndex !== null && hoverIndex !== null && idx !== dragIndex) {
                    const dist = Math.abs(idx - hoverIndex);
                    const dir = idx >= hoverIndex ? 1 : -1;
                    rippleShift = dir * computeDragRipplePx(dist === 0 ? 1 : dist + 1);
                  }
                  const isBeingDragged = dragIndex === idx;

                  return (
                    <div
                      key={entry.id}
                      draggable={canDragReorder}
                      onDragStart={() => {
                        if (!canDragReorder) return;
                        setDragIndex(idx);
                      }}
                      onDragOver={(e) => {
                        if (!canDragReorder) return;
                        e.preventDefault();
                        if (hoverIndex !== idx) setHoverIndex(idx);
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        handleDrop(idx);
                      }}
                      onDragEnd={() => {
                        setDragIndex(null);
                        setHoverIndex(null);
                      }}
                      onClick={() => {
                        if (isFolder(entry)) {
                          setOpenFolderId(entry.id);
                          setStatusMessage(t.instrument.folderOpened);
                        } else {
                          setInspectApp(entry);
                        }
                      }}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          if (isFolder(entry)) setOpenFolderId(entry.id);
                          else setInspectApp(entry);
                        }
                      }}
                      data-continuous-corner="true"
                      style={{
                        transform: rippleShift
                          ? `translateX(${rippleShift}px)`
                          : isBeingDragged
                            ? "scale(0.92)"
                            : undefined,
                      }}
                      className={cn(
                        "group relative flex min-h-[88px] flex-col items-center justify-center gap-2 rounded-[10px] p-2 select-none",
                        "border border-transparent hover:border-[var(--border-subtle)] hover:bg-[var(--bg-recessed)]/70",
                        "transition-[transform,background-color,border-color,opacity] duration-[200ms] ease-[var(--ease-spring)]",
                        isBeingDragged && "opacity-45 border-dashed border-[var(--accent-primary)]",
                        hoverIndex === idx &&
                          dragIndex !== null &&
                          dragIndex !== idx &&
                          "ring-2 ring-[var(--accent-primary)]/60"
                      )}
                    >
                      {showCmdBadges && idx < 9 && (
                        <Kbd
                          size="sm"
                          className="pointer-events-none absolute top-1 left-1 z-10 h-5 min-w-5 px-1 text-[10px]"
                        >
                          ⌘{idx + 1}
                        </Kbd>
                      )}

                      {canDragReorder && (
                        <GripVertical
                          className="pointer-events-none absolute top-1.5 right-1.5 h-3 w-3 text-[var(--fg-muted)] opacity-0 transition-opacity duration-[140ms] group-hover:opacity-65"
                          aria-hidden="true"
                        />
                      )}

                      {isFolder(entry) ? (
                        <div className="aplo-squircle-clip relative grid h-12 w-12 grid-cols-2 gap-1 bg-[var(--bg-recessed)] p-1.5 border border-[var(--border-strong)] shadow-sm">
                          {entry.children.slice(0, 4).map((child) => (
                            <span
                              key={child.id}
                              className="rounded-[4px]"
                              style={{
                                background: `linear-gradient(145deg, ${child.gradient[0]}, ${child.gradient[1]})`,
                              }}
                            />
                          ))}
                          <span className="absolute right-0.5 bottom-0.5 rounded-full bg-[var(--fg-primary)] px-1 font-mono text-[9px] font-bold text-[var(--bg-canvas)] tabular-nums">
                            {entry.children.length}
                          </span>
                        </div>
                      ) : (
                        <AppGlyph
                          app={entry}
                          className="transition-transform duration-[180ms] ease-[var(--ease-snap)] group-hover:-translate-y-0.5 group-hover:scale-105"
                        />
                      )}

                      <span className="w-full truncate text-center text-xs font-medium text-[var(--fg-primary)]">
                        {locale === "zh" ? entry.zh : entry.en}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </Surface>

          {/* Fixed-Height Telemetry Footer (Vibe Design Tips #028 Zero CLS) */}
          <div
            role="status"
            aria-live="polite"
            className="flex min-h-[24px] flex-wrap items-center justify-between gap-2 px-1 text-[11px] text-[var(--fg-secondary)] tabular-nums"
          >
            {statusMessage ? (
              <span className="truncate font-mono">{statusMessage}</span>
            ) : (
              <span className="flex flex-wrap items-center gap-x-3 font-mono">
                <span>
                  {allApps.length} {t.instrument.footerCount}
                </span>
                <span className="text-[var(--fg-muted)]">{t.instrument.dragTip}</span>
              </span>
            )}
            <span className="shrink-0 font-mono text-[var(--fg-muted)]">
              {historyPast.length}/50 {t.instrument.steps}
            </span>
          </div>
        </Surface>
      </Surface>

      {/* One-Click Query Presets Bar (4px aligned) */}
      <div className="flex flex-wrap items-center gap-2 px-1">
        {[
          { q: "bwl", label: t.instrument.presetPinyin },
          { q: "= (128+64)*3", label: t.instrument.presetMath },
          { q: "＝０．５×４", label: t.instrument.presetPower },
          { q: "/sleep", label: t.instrument.presetSlash },
        ].map((preset) => (
          <Button
            key={preset.q}
            variant="tactile"
            size="xs"
            radiusPx={8}
            className="font-mono"
            onClick={() => {
              setOpenFolderId(null);
              setSelectedCat("all");
              setQuery(preset.q);
            }}
          >
            {preset.label}
          </Button>
        ))}
        {(query || openFolderId) && (
          <Button
            variant="ghost"
            size="xs"
            radiusPx={8}
            onClick={() => {
              setQuery("");
              setOpenFolderId(null);
              setSelectedCat("all");
              setStatusMessage("");
            }}
          >
            {t.instrument.presetReset}
          </Button>
        )}
      </div>

      {/* App Quick Look Overlay (Dialog on Desktop / Swipeable Drawer on Mobile) */}
      <ResponsiveOverlay
        open={inspectApp !== null}
        onOpenChange={(open) => {
          if (!open) setInspectApp(null);
        }}
        title={
          inspectApp ? (
            <span className="inline-flex items-center gap-3">
              <AppGlyph app={inspectApp} size="sm" />
              <span>{locale === "zh" ? inspectApp.zh : inspectApp.en}</span>
            </span>
          ) : null
        }
        description={t.instrument.quickLookTitle}
        closeLabel={t.nav.close}
      >
        {inspectApp && (
          <div className="grid grid-cols-2 gap-3">
            <Surface radius={12} paddingStep={3} variant="recessed" inspectable={false}>
              <div className="text-[11px] text-[var(--fg-muted)]">{t.instrument.metaVersion}</div>
              <div className="mt-1 font-mono text-sm font-semibold tabular-nums">
                v{inspectApp.version}
              </div>
            </Surface>
            <Surface radius={12} paddingStep={3} variant="recessed" inspectable={false}>
              <div className="text-[11px] text-[var(--fg-muted)]">{t.instrument.metaArch}</div>
              <div className="mt-1 font-mono text-sm font-semibold">{inspectApp.arch}</div>
            </Surface>
            <Surface radius={12} paddingStep={3} variant="recessed" inspectable={false}>
              <div className="text-[11px] text-[var(--fg-muted)]">{t.instrument.metaSize}</div>
              <div className="mt-1 font-mono text-sm font-semibold tabular-nums">
                {inspectApp.sizeMB} MB
              </div>
            </Surface>
            <Surface radius={12} paddingStep={3} variant="recessed" inspectable={false}>
              <div className="text-[11px] text-[var(--fg-muted)]">{t.instrument.metaPinyin}</div>
              <div className="mt-1 font-mono text-sm font-semibold text-[var(--accent-primary)]">
                {inspectApp.initials}
              </div>
            </Surface>
            <div className="col-span-2 flex items-center gap-2 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--fg-secondary)]">
              <Info className="h-4 w-4 shrink-0 text-[var(--accent-secondary)]" />
              <span>{t.instrument.quickLookHint}</span>
            </div>
          </div>
        )}
      </ResponsiveOverlay>

      {/* Safe-Cancel Slash Command Confirmation Overlay */}
      <ResponsiveOverlay
        open={pendingCmd !== null}
        onOpenChange={(open) => {
          if (!open) setPendingCmd(null);
        }}
        title={
          pendingCmd ? (
            <span className="inline-flex items-center gap-2">
              <ShieldAlert className="h-5 w-5 text-[var(--accent-primary)]" />
              <span className="font-mono">/{pendingCmd.id}</span>
              <span>{locale === "zh" ? pendingCmd.zhTitle : pendingCmd.enTitle}</span>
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
                setStatusMessage(t.instrument.simulatedDone);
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
                setStatusMessage(t.instrument.simulatedDone);
              }}
            >
              <span>{t.instrument.confirmSimulated}</span>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        }
      >
        {pendingCmd && (
          <div className="space-y-3 text-sm text-[var(--fg-secondary)]">
            <p>{locale === "zh" ? pendingCmd.zhConfirm : pendingCmd.enConfirm}</p>
            <Badge variant="accent" size="md">
              Esc · {t.instrument.safeCancelBadge}
            </Badge>
          </div>
        )}
      </ResponsiveOverlay>
    </div>
  );
}
