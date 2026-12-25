import { useMemo, useState } from "react";
import { Calculator, Check, ChevronRight, Search, ShieldAlert, X } from "lucide-react";
import { useI18n } from "@/i18n/context";
import { calculate } from "@/lib/calculator";
import { SLASH_COMMANDS, type MockApp } from "@/lib/apps-data";
import { GLOBE_NODES, matchGlobeNode, type GlobeAppNode } from "@/lib/globe-nodes";
import { cn } from "@/lib/utils";
import { Button, CopyButton } from "@/components/ui";
import { AppGlyph } from "./app-glyph";
import { VectorAppIcon } from "./mini-icons";

function RowIcon({ node }: { node: GlobeAppNode }) {
  if (node.glyph && node.gradient) {
    const mockApp: MockApp = {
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
    };
    return <AppGlyph app={mockApp} className="h-9 w-9" />;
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
 * MemoDock-inspired Live Proof Card ("还记得那句话吗？" -> "敲三个字母，试试有多快"):
 * Single spacious obsidian panel, zero nested cards, privacy reassurance, instant search/math/slash proof.
 */
export function TryPanel({ onSummon }: { onSummon: (initialQuery?: string) => void }) {
  const { locale, t } = useI18n();
  const [query, setQuery] = useState("");
  const [simNotice, setSimNotice] = useState<string | null>(null);

  const mathResult = useMemo(() => calculate(query), [query]);

  const slashMatch = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q.startsWith("/")) return null;
    const cmd = q.slice(1);
    if (!cmd) return SLASH_COMMANDS[0];
    return SLASH_COMMANDS.find((c) => c.aliases.some((a) => a.toLowerCase().startsWith(cmd))) ?? null;
  }, [query]);

  const matches = useMemo(() => {
    if (mathResult !== null || slashMatch !== null) return [];
    const list = GLOBE_NODES.filter((node) => matchGlobeNode(node, query));
    return list.slice(0, 5);
  }, [mathResult, query, slashMatch]);

  return (
    <section id="try" className="scroll-mt-20 py-14 sm:py-20">
      <div className="mx-auto max-w-[850px] px-4 sm:px-6">
        <div
          data-continuous-corner="true"
          className="quiet-panel rounded-[16px] px-5 py-8 sm:px-10 sm:py-10"
        >
          <div className="mx-auto max-w-[540px] text-center">
            <h2 className="text-[28px] font-bold tracking-[-0.035em] text-[var(--fg-primary)] sm:text-[36px]">
              {t.tryPanel.heading}
            </h2>
            <p className="mt-3 text-[16px] leading-[1.7] text-[var(--fg-secondary)]">
              {t.tryPanel.lead}
            </p>
          </div>

          {/* Centered Search Input + Quick Try Chips */}
          <div className="mx-auto mt-7 max-w-[480px] space-y-3">
            <div className="relative flex items-center">
              <Search className="pointer-events-none absolute left-4 h-4 w-4 text-[var(--fg-muted)]" />
              <input
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setSimNotice(null);
                }}
                placeholder={t.tryPanel.placeholder}
                aria-label={t.tryPanel.placeholder}
                data-continuous-corner="true"
                className={cn(
                  "h-12 w-full rounded-[14px] pl-11 pr-11 text-[15px] text-[var(--fg-primary)]",
                  "bg-[var(--bg-recessed)] border border-[var(--border-strong)]",
                  "placeholder:text-[var(--fg-muted)]",
                  "focus:outline-none focus:border-[var(--fg-primary)] transition-[border-color] duration-[150ms]"
                )}
              />
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    setSimNotice(null);
                  }}
                  aria-label={t.instrument.clear}
                  className="absolute right-0.5 inline-flex h-11 w-11 items-center justify-center rounded-[10px] text-[var(--fg-muted)] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[var(--bg-recessed-hover)] [@media(hover:hover)_and_(pointer:fine)]:hover:text-[var(--fg-primary)]"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2">
              {["bwl", "zd", "=(128+64)*3", "/sleep"].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    setQuery(preset);
                    setSimNotice(null);
                  }}
                  className={cn(
                    "min-h-[44px] sm:min-h-[34px] rounded-[8px] border px-3.5 py-2 sm:py-1.5 font-mono text-xs transition-[transform,color,background-color,border-color] duration-[160ms] ease-[var(--ease-out)] active:scale-[0.97]",
                    query === preset
                      ? "border-[var(--fg-primary)] bg-[var(--fg-primary)] text-[var(--bg-canvas)] font-semibold"
                      : "border-[var(--border-subtle)] bg-[var(--bg-recessed)] text-[var(--fg-secondary)] [@media(hover:hover)_and_(pointer:fine)]:hover:border-[var(--border-strong)] [@media(hover:hover)_and_(pointer:fine)]:hover:text-[var(--fg-primary)]"
                  )}
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          {/* Live Output Region — Single Clean Hairline List (Zero Nested Card Frames) */}
          <div className="mx-auto mt-8 max-w-[640px]">
            {mathResult !== null ? (
              <div className="flex flex-wrap items-center justify-between gap-4 border-y border-[var(--border-subtle)] py-6">
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] bg-[var(--accent-soft)] text-[var(--fg-primary)]">
                    <Calculator className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-mono text-2xl font-bold tabular-nums text-[var(--fg-primary)]">
                      = {mathResult}
                    </div>
                    <p className="text-xs text-[var(--fg-secondary)]">{t.instrument.mathSub}</p>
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
              </div>
            ) : slashMatch !== null ? (
              <div className="space-y-4 border-y border-[var(--border-subtle)] py-6">
                <div className="flex items-start gap-3">
                  <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[var(--fg-primary)]" />
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-[15px] font-semibold text-[var(--fg-primary)]">
                      <span className="font-mono">/{slashMatch.id}</span>
                      <span>{locale === "zh" ? slashMatch.zhTitle : slashMatch.enTitle}</span>
                    </div>
                    <p className="text-sm leading-relaxed text-[var(--fg-secondary)]">
                      {locale === "zh" ? slashMatch.zhConfirm : slashMatch.enConfirm}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2.5 pl-8">
                  <Button
                    variant="tactile"
                    size="sm"
                    radiusPx={8}
                    onClick={() => setSimNotice(t.instrument.simulatedDone)}
                  >
                    {t.instrument.cancel}
                  </Button>
                  <Button
                    variant={slashMatch.destructive ? "destructive" : "accent"}
                    size="sm"
                    radiusPx={8}
                    onClick={() => setSimNotice(t.instrument.simulatedDone)}
                  >
                    <span>{t.instrument.confirmSimulated}</span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </Button>
                  {simNotice && (
                    <span
                      role="status"
                      aria-live="polite"
                      className="inline-flex items-center gap-1.5 text-xs text-[var(--accent-emerald)]"
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>{simNotice}</span>
                    </span>
                  )}
                </div>
              </div>
            ) : matches.length === 0 ? (
              <div className="border-y border-[var(--border-subtle)] py-10 text-center text-sm text-[var(--fg-secondary)]">
                {t.instrument.emptyQuery}
              </div>
            ) : (
              <ul className="divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)]">
                {matches.map((node) => (
                  <li key={node.id}>
                    <button
                      type="button"
                      onClick={() => onSummon(node.initials)}
                      className="flex w-full items-center justify-between gap-4 py-3.5 text-left [@media(hover:hover)_and_(pointer:fine)]:hover:opacity-90 transition-opacity"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <RowIcon node={node} />
                        <div className="min-w-0">
                          <div className="truncate text-[15px] font-semibold text-[var(--fg-primary)]">
                            {locale === "zh" ? node.zh : node.en}
                          </div>
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-[var(--fg-muted)] tabular-nums">
                            <span>{locale === "zh" ? node.en : node.zh}</span>
                            <span>v{node.version}</span>
                            <span>{node.arch}</span>
                            <span>{node.sizeMB} MB</span>
                          </div>
                        </div>
                      </div>
                      <span className="shrink-0 font-mono text-xs text-[var(--fg-secondary)]">
                        {node.initials}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="mt-6 text-center">
            <button
              type="button"
              onClick={() => onSummon(query)}
              className="text-sm font-medium text-[var(--fg-secondary)] underline underline-offset-4 hover:text-[var(--fg-primary)] transition-colors"
            >
              {t.tryPanel.openFullLink}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
