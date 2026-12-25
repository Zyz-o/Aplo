import { useCallback, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  HardDrive,
  Layers,
  MoveHorizontal,
  RotateCcw,
  Undo2,
} from "lucide-react";
import { useI18n } from "@/i18n/context";
import { computeDragRipplePx } from "@/tokens";
import { GLOBE_NODES, type GlobeAppNode } from "@/lib/globe-nodes";
import { cn } from "@/lib/utils";
import { Button, CopyButton } from "@/components/ui";
import { AppGlyph } from "./app-glyph";
import { VectorAppIcon } from "./mini-icons";

const DRAG_SEED = ["finder", "notes", "terminal", "safari", "music", "messages"] as const;
const LAYOUT_PATH = "~/Library/Application Support/简启/layout.json";

function SmallTile({ node }: { node: GlobeAppNode }) {
  if (node.glyph && node.gradient) {
    return (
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
        className="h-9 w-9"
      />
    );
  }
  return (
    <div className="h-9 w-9 shrink-0">
      <VectorAppIcon
        icon={node.vectorIcon ?? "star"}
        bg={node.vectorBg ?? "linear-gradient(145deg, #334155, #0F172A)"}
      />
    </div>
  );
}

/**
 * MemoDock-inspired Single-Column Stacked Scenario Cards:
 * Generous whitespace, strictly 1 layer of card depth, zero nested box clutter.
 */
export function ScenarioStack() {
  const { locale, t } = useI18n();

  // Card 1: Dual layout toggle
  const [layoutMode, setLayoutMode] = useState<"compact" | "full">("compact");

  // Card 2: Interactive drag-ripple rail with 50-step undo
  const [order, setOrder] = useState<string[]>([...DRAG_SEED]);
  const [history, setHistory] = useState<string[][]>([]);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);

  const moveItem = useCallback(
    (from: number, to: number) => {
      if (from === to || to < 0 || to >= order.length) return;
      setOrder((prev) => {
        setHistory((h) => [...h.slice(-49), prev]);
        const next = [...prev];
        const [moved] = next.splice(from, 1);
        next.splice(to, 0, moved);
        return next;
      });
    },
    [order.length]
  );

  const undo = useCallback(() => {
    setHistory((h) => {
      if (h.length === 0) return h;
      setOrder(h[h.length - 1]);
      return h.slice(0, -1);
    });
  }, []);

  const reset = useCallback(() => {
    setOrder([...DRAG_SEED]);
    setHistory([]);
  }, []);

  return (
    <section id="scenes" className="scroll-mt-20 py-14 sm:py-20">
      <div className="mx-auto max-w-[820px] px-4 sm:px-6">
        <div className="mx-auto max-w-[540px] text-center">
          <h2 className="text-[28px] font-bold tracking-[-0.035em] text-[var(--fg-primary)] sm:text-[36px]">
            {t.scenes.heading}
          </h2>
          <p className="mt-3 text-[16px] leading-[1.7] text-[var(--fg-secondary)]">
            {t.scenes.lead}
          </p>
        </div>

        <div className="mt-10 space-y-5">
          {/* Card 1: Independent Compact & Fullscreen Layouts */}
          <article
            data-continuous-corner="true"
            className="quiet-panel rounded-[16px] p-6 sm:p-8"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-[var(--accent-soft)] text-[var(--fg-primary)]">
              <Layers className="h-5 w-5" />
            </div>

            <h3 className="mt-4 text-[20px] font-bold tracking-[-0.025em] text-[var(--fg-primary)]">
              {t.scenes.card1Title}
            </h3>
            <p className="mt-2 max-w-[58ch] text-[15px] leading-[1.7] text-[var(--fg-secondary)]">
              {t.scenes.card1Body}
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setLayoutMode("compact")}
                className={cn(
                  "rounded-[8px] border px-3.5 py-2 text-xs font-semibold transition-[transform,colors] duration-[160ms] ease-[var(--ease-out)] active:scale-[0.97]",
                  layoutMode === "compact"
                    ? "border-[var(--fg-primary)] bg-[var(--fg-primary)] text-[var(--bg-canvas)]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-recessed)] text-[var(--fg-secondary)] [@media(hover:hover)_and_(pointer:fine)]:hover:text-[var(--fg-primary)]"
                )}
              >
                {t.scenes.card1CompactPill}
              </button>
              <button
                type="button"
                onClick={() => setLayoutMode("full")}
                className={cn(
                  "rounded-[8px] border px-3.5 py-2 text-xs font-semibold transition-[transform,colors] duration-[160ms] ease-[var(--ease-out)] active:scale-[0.97]",
                  layoutMode === "full"
                    ? "border-[var(--fg-primary)] bg-[var(--fg-primary)] text-[var(--bg-canvas)]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-recessed)] text-[var(--fg-secondary)] [@media(hover:hover)_and_(pointer:fine)]:hover:text-[var(--fg-primary)]"
                )}
              >
                {t.scenes.card1FullPill}
              </button>
            </div>

            <div
              className={cn(
                "mt-5 grid gap-3 border-t border-[var(--border-subtle)] pt-5",
                layoutMode === "compact"
                  ? "max-w-[440px] grid-cols-5"
                  : "max-w-full grid-cols-4 sm:grid-cols-7"
              )}
            >
              {GLOBE_NODES.slice(0, layoutMode === "compact" ? 5 : 7).map((node) => (
                <div key={node.id} className="flex flex-col items-center gap-1.5 min-w-0">
                  <SmallTile node={node} />
                  <span className="max-w-full truncate text-[11px] text-[var(--fg-secondary)]">
                    {locale === "zh" ? node.zh : node.en}
                  </span>
                </div>
              ))}
            </div>
          </article>

          {/* Card 2: Wave-Ripple Dragging + 50-Step Undo */}
          <article
            data-continuous-corner="true"
            className="quiet-panel rounded-[16px] p-6 sm:p-8"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-[var(--accent-soft)] text-[var(--fg-primary)]">
                <MoveHorizontal className="h-5 w-5" />
              </div>
              <span className="font-mono text-xs text-[var(--fg-muted)] tabular-nums">
                {t.drag.history} {history.length}/50
              </span>
            </div>

            <h3 className="mt-4 text-[20px] font-bold tracking-[-0.025em] text-[var(--fg-primary)]">
              {t.scenes.card2Title}
            </h3>
            <p className="mt-2 max-w-[58ch] text-[15px] leading-[1.7] text-[var(--fg-secondary)]">
              {t.scenes.card2Body}
            </p>

            <div className="mt-5 grid grid-cols-3 gap-3 border-t border-[var(--border-subtle)] pt-5 sm:grid-cols-6">
              {order.map((id, idx) => {
                const node = GLOBE_NODES.find((n) => n.id === id);
                if (!node) return null;
                const isDragged = dragIndex === idx;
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
                    style={{ transform: ripplePx ? `translateX(${ripplePx}px)` : undefined }}
                    className={cn(
                      "flex flex-col items-center gap-2 rounded-[14px] py-2 select-none cursor-grab active:cursor-grabbing",
                      "transition-[transform,opacity] duration-[200ms] ease-[var(--ease-spring)]",
                      isDragged && "opacity-45 scale-95"
                    )}
                  >
                    <SmallTile node={node} />
                    <span className="max-w-full truncate text-xs text-[var(--fg-primary)]">
                      {locale === "zh" ? node.zh : node.en}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => moveItem(idx, idx - 1)}
                        disabled={idx === 0}
                        aria-label={`${t.drag.left} ${locale === "zh" ? node.zh : node.en}`}
                        className="inline-flex h-9 w-9 sm:h-8 sm:w-8 items-center justify-center rounded-[8px] bg-[var(--bg-recessed)] text-[var(--fg-secondary)] [@media(hover:hover)_and_(pointer:fine)]:hover:text-[var(--fg-primary)] active:scale-[0.97] transition-transform duration-[160ms] ease-[var(--ease-out)] disabled:opacity-30"
                      >
                        <ArrowLeft className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveItem(idx, idx + 1)}
                        disabled={idx === order.length - 1}
                        aria-label={`${t.drag.right} ${locale === "zh" ? node.zh : node.en}`}
                        className="inline-flex h-9 w-9 sm:h-8 sm:w-8 items-center justify-center rounded-[8px] bg-[var(--bg-recessed)] text-[var(--fg-secondary)] [@media(hover:hover)_and_(pointer:fine)]:hover:text-[var(--fg-primary)] active:scale-[0.97] transition-transform duration-[160ms] ease-[var(--ease-out)] disabled:opacity-30"
                      >
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <Button variant="tactile" size="sm" radiusPx={8} disabled={history.length === 0} onClick={undo}>
                <Undo2 className="h-3.5 w-3.5" />
                <span>{t.instrument.undo}</span>
              </Button>
              <Button variant="ghost" size="sm" radiusPx={8} disabled={history.length === 0} onClick={reset}>
                <RotateCcw className="h-3.5 w-3.5" />
                <span>{t.drag.reset}</span>
              </Button>
            </div>
          </article>

          {/* Card 3: Offline Storage & Zero Daemons */}
          <article
            data-continuous-corner="true"
            className="quiet-panel rounded-[16px] p-6 sm:p-8"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-[var(--accent-soft)] text-[var(--fg-primary)]">
              <HardDrive className="h-5 w-5" />
            </div>

            <h3 className="mt-4 text-[20px] font-bold tracking-[-0.025em] text-[var(--fg-primary)]">
              {t.scenes.card3Title}
            </h3>
            <p className="mt-2 max-w-[58ch] text-[15px] leading-[1.7] text-[var(--fg-secondary)]">
              {t.scenes.card3Body}
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <CopyButton
                value={LAYOUT_PATH}
                label={t.scenes.copyPathBtn}
                copiedLabel={t.install.copied}
                variant="tactile"
                size="sm"
                radiusPx={8}
              />
              <code className="truncate font-mono text-xs text-[var(--fg-muted)]">
                {LAYOUT_PATH}
              </code>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}
