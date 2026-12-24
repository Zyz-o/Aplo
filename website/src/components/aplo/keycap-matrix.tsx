import { useCallback, useEffect, useState } from "react";
import { Keyboard } from "lucide-react";
import { useI18n } from "@/i18n/context";
import { cn } from "@/lib/utils";
import { Badge, Kbd, Surface } from "@/components/ui";

export function KeycapMatrix() {
  const { t } = useI18n();
  const [activeId, setActiveId] = useState<string | null>(null);
  const [hudText, setHudText] = useState<string | null>(null);

  const triggerCard = useCallback((id: string, hud: string) => {
    setActiveId(id);
    setHudText(hud);
    window.setTimeout(() => {
      setActiveId((curr) => (curr === id ? null : curr));
    }, 240);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }
      const key = e.key === " " ? " " : e.key.toLowerCase();
      const matched = t.keycaps.items.find(
        (item) => item.triggerKey.toLowerCase() === key
      );
      if (matched) {
        if (key === " ") e.preventDefault();
        triggerCard(matched.id, matched.hud);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [t.keycaps.items, triggerCard]);

  return (
    <section id="shortcuts" className="scroll-mt-20 py-16 sm:py-20">
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
        <div className="mb-6 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl space-y-2">
            <Badge variant="cobalt" size="md">
              {t.keycaps.eyebrow}
            </Badge>
            <h2 className="text-2xl font-bold tracking-tight text-[var(--fg-primary)] sm:text-4xl">
              {t.keycaps.title}
            </h2>
            <p className="text-sm text-[var(--fg-secondary)] sm:text-base">
              {t.keycaps.subtitle}
            </p>
          </div>
        </div>

        {/* Fixed-Height HUD Bar (Vibe Design Tips #028 Zero Layout Shift) */}
        <Surface
          radius={16}
          paddingStep={3}
          variant="recessed"
          inspectable={false}
          className="mb-4 flex min-h-[44px] items-center gap-2.5"
        >
          <Keyboard className="h-4 w-4 shrink-0 text-[var(--accent-primary)]" />
          <span className="truncate font-mono text-xs font-medium text-[var(--fg-primary)]">
            {hudText ?? t.keycaps.hudIdle}
          </span>
        </Surface>

        {/* Symmetrical 3x2 Desktop / 2x3 Tablet / 1x6 Mobile Keycap Deck */}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {t.keycaps.items.map((item) => {
            const isPressed = activeId === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => triggerCard(item.id, item.hud)}
                data-continuous-corner="true"
                className={cn(
                  "group flex min-h-[84px] items-center justify-between gap-3 rounded-[16px] p-4 text-left",
                  "bg-[var(--bg-surface)] border border-[var(--border-subtle)] shadow-[var(--shadow-card)]",
                  "hover:border-[var(--border-strong)] active:translate-y-[1px]",
                  "transition-[transform,border-color,box-shadow] duration-[140ms] ease-[var(--ease-snap)]",
                  isPressed && "border-[var(--accent-primary)] shadow-[0_0_0_3px_var(--accent-soft)]"
                )}
              >
                <div className="min-w-0 space-y-1">
                  <div className="text-sm font-bold text-[var(--fg-primary)]">
                    {item.label}
                  </div>
                  <div className="text-xs text-[var(--fg-secondary)]">{item.sub}</div>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  {item.keys.map((k) => (
                    <Kbd key={k} active={isPressed}>
                      {k}
                    </Kbd>
                  ))}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
