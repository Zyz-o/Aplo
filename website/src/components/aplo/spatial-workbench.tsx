import { useCallback, useState } from "react";
import { ArrowLeft, ArrowRight, RotateCcw, ShieldCheck, Undo2, Redo2 } from "lucide-react";
import { useI18n } from "@/i18n/context";
import { computeDragRipplePx } from "@/tokens";
import { GLOBE_NODES, type GlobeAppNode } from "@/lib/globe-nodes";
import { cn } from "@/lib/utils";
import {
  Accordion,
  Badge,
  Button,
  Slider,
  Surface,
  Switch,
  Tabs,
  TabsList,
  TabsTrigger,
} from "@/components/ui";
import { AppGlyph } from "./app-glyph";
import { VectorAppIcon } from "./mini-icons";

interface LayoutProfile {
  cols: number;
  iconScale: number;
  paged: boolean;
}

const INITIAL_PROFILES: Record<"compact" | "full", LayoutProfile> = {
  compact: { cols: 5, iconScale: 92, paged: false },
  full: { cols: 7, iconScale: 100, paged: true },
};

const PREVIEW_APPS = GLOBE_NODES.slice(0, 14);
const DRAG_SEED_IDS = ["finder", "notes", "terminal", "safari", "music", "messages"] as const;

function MiniNodeTile({ node, sizePx }: { node: GlobeAppNode; sizePx: number }) {
  if (node.glyph && node.gradient) {
    return (
      <div style={{ width: sizePx, height: sizePx }}>
        <AppGlyph
          app={{
            id: node.id,
            zh: node.zh,
            en: node.en,
            pinyin: node.pinyin,
            initials: node.initials,
            category: node.category,
            version: node.version,
            arch: node.arch,
            sizeMB: node.sizeMB,
            gradient: node.gradient,
            glyph: node.glyph,
          }}
          className="h-full w-full"
        />
      </div>
    );
  }
  return (
    <div style={{ width: sizePx, height: sizePx }}>
      <VectorAppIcon
        icon={node.vectorIcon ?? "star"}
        bg={node.vectorBg ?? "linear-gradient(145deg, #334155, #0F172A)"}
      />
    </div>
  );
}

export function SpatialWorkbench() {
  const { locale, t } = useI18n();

  // 1. Independent Dual-Layout Memory (Compact vs Fullscreen)
  const [mode, setMode] = useState<"compact" | "full">("compact");
  const [profiles, setProfiles] = useState(INITIAL_PROFILES);
  const current = profiles[mode];

  const patchProfile = useCallback(
    (patch: Partial<LayoutProfile>) => {
      setProfiles((prev) => ({
        ...prev,
        [mode]: { ...prev[mode], ...patch },
      }));
    },
    [mode]
  );

  // 2. 50-Step Drag-Ripple Strip (Vibe Design Tips #005)
  const [order, setOrder] = useState<string[]>([...DRAG_SEED_IDS]);
  const [history, setHistory] = useState<string[][]>([]);
  const [future, setFuture] = useState<string[][]>([]);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);

  const commitOrder = useCallback((next: string[]) => {
    setOrder((prev) => {
      setHistory((h) => [...h.slice(-49), prev]);
      setFuture([]);
      return next;
    });
  }, []);

  const moveItem = useCallback(
    (from: number, to: number) => {
      if (from === to || to < 0 || to >= order.length) return;
      const next = [...order];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      commitOrder(next);
    },
    [commitOrder, order]
  );

  const undo = useCallback(() => {
    setHistory((h) => {
      if (h.length === 0) return h;
      const prevOrder = h[h.length - 1];
      setOrder((curr) => {
        setFuture((f) => [curr, ...f]);
        return prevOrder;
      });
      return h.slice(0, -1);
    });
  }, []);

  const redo = useCallback(() => {
    setFuture((f) => {
      if (f.length === 0) return f;
      const nextOrder = f[0];
      setOrder((curr) => {
        setHistory((h) => [...h.slice(-49), curr]);
        return nextOrder;
      });
      return f.slice(1);
    });
  }, []);

  const resetOrder = useCallback(() => {
    setOrder([...DRAG_SEED_IDS]);
    setHistory([]);
    setFuture([]);
  }, []);

  const iconSizePx = Math.round((mode === "compact" ? 34 : 38) * (current.iconScale / 100));

  return (
    <section id="workbench" className="scroll-mt-20 py-10 sm:py-14">
      <div className="mx-auto max-w-[1240px] space-y-4 px-4 sm:px-6">
        <div className="grid items-stretch gap-4 lg:grid-cols-12">
          {/* LEFT: Dual-Layout Independent Memory Morph */}
          <Surface
            radius={28}
            paddingStep={4}
            variant="card"
            className="flex flex-col justify-between gap-4 lg:col-span-7"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 px-1">
              <div>
                <h2 className="text-base font-bold text-[var(--fg-primary)]">
                  {t.objects.layoutsTitle}
                </h2>
                <p className="text-xs text-[var(--fg-secondary)]">{t.objects.layoutsSub}</p>
              </div>

              <Tabs value={mode} onValueChange={(v) => setMode(v as "compact" | "full")}>
                <TabsList>
                  <TabsTrigger value="compact">{t.morph.compact}</TabsTrigger>
                  <TabsTrigger value="full">{t.morph.full}</TabsTrigger>
                </TabsList>
              </Tabs>
            </div>

            {/* Live Morphing Obsidian Launcher Miniature */}
            <Surface
              paddingStep={4}
              variant="recessed"
              className="flex min-h-[212px] flex-col items-center justify-center overflow-hidden"
            >
              <div
                data-continuous-corner="true"
                className={cn(
                  "obsidian-chassis chamfer-rim mx-auto border border-[var(--border-strong)] transition-[width,padding] duration-[320ms] ease-[var(--ease-enter)]",
                  mode === "compact" ? "w-full max-w-[390px] rounded-[18px] p-3.5" : "w-full rounded-[14px] p-4"
                )}
              >
                <div className="mb-3 flex items-center justify-between border-b border-[var(--border-subtle)] pb-2 font-mono text-[10px] text-[var(--fg-muted)] tabular-nums">
                  <span>{mode === "compact" ? "COMPACT PANEL" : "FULLSCREEN CANVAS"}</span>
                  <span>
                    {current.cols} {t.morph.colsUnit} · {current.iconScale}% ·{" "}
                    {current.paged ? t.morph.paged : t.morph.continuous}
                  </span>
                </div>

                <div
                  className="grid place-items-center gap-y-3 gap-x-2"
                  style={{ gridTemplateColumns: `repeat(${current.cols}, minmax(0, 1fr))` }}
                >
                  {PREVIEW_APPS.slice(0, current.cols * 2).map((app) => (
                    <div key={app.id} className="flex flex-col items-center gap-1 min-w-0">
                      <MiniNodeTile node={app} sizePx={iconSizePx} />
                      <span className="max-w-[54px] truncate text-[10px] text-[var(--fg-secondary)]">
                        {locale === "zh" ? app.zh : app.en}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Paged vs Continuous indicator */}
                <div className="mt-3 flex items-center justify-center gap-1.5">
                  {current.paged ? (
                    <>
                      <span className="h-1.5 w-4 rounded-full bg-[var(--fg-primary)]" />
                      <span className="h-1.5 w-1.5 rounded-full bg-[var(--fg-muted)]/40" />
                      <span className="h-1.5 w-1.5 rounded-full bg-[var(--fg-muted)]/40" />
                    </>
                  ) : (
                    <span className="h-1 w-16 rounded-full bg-[var(--border-strong)]" />
                  )}
                </div>
              </div>
            </Surface>

            {/* Independent Profile Controls */}
            <div className="grid gap-3 sm:grid-cols-3">
              <Surface paddingStep={3} variant="recessed" inspectable={false} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[var(--fg-secondary)]">{t.morph.columns}</span>
                  <span className="font-mono font-semibold tabular-nums text-[var(--fg-primary)]">
                    {current.cols}
                  </span>
                </div>
                <Slider
                  value={current.cols}
                  onValueChange={(v) => patchProfile({ cols: v })}
                  min={4}
                  max={7}
                  step={1}
                  ariaLabel={t.morph.columns}
                />
              </Surface>

              <Surface paddingStep={3} variant="recessed" inspectable={false} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[var(--fg-secondary)]">{t.morph.scale}</span>
                  <span className="font-mono font-semibold tabular-nums text-[var(--fg-primary)]">
                    {current.iconScale}%
                  </span>
                </div>
                <Slider
                  value={current.iconScale}
                  onValueChange={(v) => patchProfile({ iconScale: v })}
                  min={76}
                  max={112}
                  step={4}
                  ariaLabel={t.morph.scale}
                />
              </Surface>

              <Surface
                paddingStep={3}
                variant="recessed"
                inspectable={false}
                className="flex items-center justify-between gap-2"
              >
                <div className="space-y-0.5">
                  <div className="text-xs text-[var(--fg-secondary)]">{t.morph.scroll}</div>
                  <div className="font-mono text-[11px] font-semibold text-[var(--fg-primary)]">
                    {current.paged ? t.morph.paged : t.morph.continuous}
                  </div>
                </div>
                <Switch
                  checked={current.paged}
                  onCheckedChange={(v) => patchProfile({ paged: v })}
                  ariaLabel={t.morph.scroll}
                />
              </Surface>
            </div>
          </Surface>

          {/* RIGHT: 50-Step Drag Ripple Rail (Vibe Design Tips #005) */}
          <Surface
            radius={28}
            paddingStep={4}
            variant="card"
            className="flex flex-col justify-between gap-4 lg:col-span-5"
          >
            <div className="flex flex-wrap items-start justify-between gap-2 px-1">
              <div>
                <h2 className="text-base font-bold text-[var(--fg-primary)]">
                  {t.objects.dragTitle}
                </h2>
                <p className="text-xs text-[var(--fg-secondary)]">{t.objects.dragSub}</p>
              </div>
              <Badge variant="neutral" size="sm">
                {t.drag.history} {history.length}/50
              </Badge>
            </div>

            <Surface
              paddingStep={4}
              variant="recessed"
              className="flex flex-1 flex-col justify-center gap-3"
            >
              <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-6 lg:grid-cols-3">
                {order.map((id, idx) => {
                  const node = GLOBE_NODES.find((n) => n.id === id);
                  if (!node) return null;
                  const isDragged = dragIndex === idx;
                  const isTarget = hoverIndex === idx && dragIndex !== null && dragIndex !== idx;
                  const dist =
                    hoverIndex !== null && dragIndex !== null && dragIndex !== idx
                      ? Math.abs(idx - hoverIndex)
                      : 0;
                  const ripplePx =
                    hoverIndex !== null && dragIndex !== null && !isDragged && dist > 0
                      ? computeDragRipplePx(dist) * (idx > hoverIndex ? 1 : -1)
                      : 0;

                  return (
                    <div
                      key={node.id}
                      draggable
                      onDragStart={() => {
                        setDragIndex(idx);
                        setHoverIndex(idx);
                      }}
                      onDragOver={(e) => {
                        e.preventDefault();
                        if (hoverIndex !== idx) setHoverIndex(idx);
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        if (dragIndex !== null) moveItem(dragIndex, idx);
                        setDragIndex(null);
                        setHoverIndex(null);
                      }}
                      onDragEnd={() => {
                        setDragIndex(null);
                        setHoverIndex(null);
                      }}
                      data-continuous-corner="true"
                      style={{
                        transform: ripplePx ? `translateX(${ripplePx}px)` : undefined,
                      }}
                      className={cn(
                        "group flex flex-col items-center gap-1.5 rounded-[12px] border p-2.5 select-none cursor-grab active:cursor-grabbing",
                        "bg-[var(--bg-surface)] border-[var(--border-subtle)]",
                        "transition-[transform,border-color,opacity] duration-[220ms] ease-[var(--ease-spring)]",
                        isDragged && "opacity-45 scale-95",
                        isTarget && "border-[var(--fg-primary)]"
                      )}
                    >
                      <MiniNodeTile node={node} sizePx={36} />
                      <span className="max-w-full truncate text-[11px] font-medium text-[var(--fg-primary)]">
                        {locale === "zh" ? node.zh : node.en}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => moveItem(idx, idx - 1)}
                          disabled={idx === 0}
                          aria-label={`${t.drag.left} ${locale === "zh" ? node.zh : node.en}`}
                          className="inline-flex h-6 w-6 items-center justify-center rounded-[6px] bg-[var(--bg-recessed)] text-[var(--fg-secondary)] hover:text-[var(--fg-primary)] disabled:opacity-30"
                        >
                          <ArrowLeft className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveItem(idx, idx + 1)}
                          disabled={idx === order.length - 1}
                          aria-label={`${t.drag.right} ${locale === "zh" ? node.zh : node.en}`}
                          className="inline-flex h-6 w-6 items-center justify-center rounded-[6px] bg-[var(--bg-recessed)] text-[var(--fg-secondary)] hover:text-[var(--fg-primary)] disabled:opacity-30"
                        >
                          <ArrowRight className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </Surface>

            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Button
                  variant="tactile"
                  size="sm"
                  radiusPx={8}
                  disabled={history.length === 0}
                  onClick={undo}
                >
                  <Undo2 className="h-3.5 w-3.5" />
                  <span>{t.instrument.undo}</span>
                </Button>
                <Button
                  variant="tactile"
                  size="sm"
                  radiusPx={8}
                  disabled={future.length === 0}
                  onClick={redo}
                >
                  <Redo2 className="h-3.5 w-3.5" />
                  <span>{t.instrument.redo}</span>
                </Button>
              </div>

              <Button
                variant="ghost"
                size="sm"
                radiusPx={8}
                disabled={history.length === 0 && future.length === 0}
                onClick={resetOrder}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>{t.drag.reset}</span>
              </Button>
            </div>
          </Surface>
        </div>

        {/* BOTTOM FULL-WIDTH: Offline Privacy Specification Ledger + Accordion */}
        <Surface radius={28} paddingStep={5} variant="card">
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Left: Swiss Spec Ledger */}
            <div className="space-y-4 lg:col-span-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-[var(--accent-emerald)]" />
                  <span className="font-mono text-xs font-bold tracking-[0.08em] uppercase text-[var(--fg-primary)]">
                    {t.objects.receiptTitle}
                  </span>
                </div>
                <Badge variant="emerald" size="sm">
                  {t.objects.receiptSub}
                </Badge>
              </div>

              <Surface paddingStep={3} variant="recessed" inspectable={false}>
                <dl className="divide-y divide-[var(--border-subtle)]">
                  {t.objects.receiptRows.map((row) => (
                    <div
                      key={row.k}
                      className="flex items-center justify-between gap-4 py-2.5 text-xs"
                    >
                      <dt className="text-[var(--fg-secondary)]">{row.k}</dt>
                      <dd className="font-mono font-bold tabular-nums text-[var(--fg-primary)]">
                        {row.v}
                      </dd>
                    </div>
                  ))}
                </dl>
              </Surface>

              <p className="font-mono text-[11px] text-[var(--fg-muted)]">
                {t.objects.receiptFooter}
              </p>
            </div>

            {/* Right: Technical Architecture Accordion */}
            <div className="flex flex-col justify-center lg:col-span-6">
              <Accordion
                defaultValue={["q1"]}
                items={[
                  {
                    value: "q1",
                    title: t.objects.receiptAcc1Q,
                    content: t.objects.receiptAcc1A,
                  },
                  {
                    value: "q2",
                    title: t.objects.receiptAcc2Q,
                    content: t.objects.receiptAcc2A,
                  },
                  {
                    value: "q3",
                    title: t.objects.receiptAcc3Q,
                    content: t.objects.receiptAcc3A,
                  },
                ]}
              />
            </div>
          </div>
        </Surface>
      </div>
    </section>
  );
}
