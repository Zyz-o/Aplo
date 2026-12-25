import { useCallback, useEffect, useRef, useState } from "react";
import { useI18n } from "@/i18n/context";
import { cn } from "@/lib/utils";
import { Kbd, Surface } from "@/components/ui";

export function KeycapMatrix({ onSummon }: { onSummon?: () => void }) {
  const { t } = useI18n();
  const [activeId, setActiveId] = useState<string | null>(null);
  const [hudText, setHudText] = useState<string | null>(null);
  const sectionRef = useRef<HTMLElement>(null);

  const triggerCard = useCallback(
    (id: string, hud: string) => {
      setActiveId(id);
      setHudText(hud);
      window.setTimeout(() => {
        setActiveId((curr) => (curr === id ? null : curr));
      }, 240);
      if (id === "summon" && onSummon) {
        onSummon();
      }
    },
    [onSummon]
  );

  // Scoped keyboard feedback: NEVER hijack bare Spacebar scrolling across the page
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
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const key = e.key === " " ? " " : e.key.toLowerCase();
      // Only handle bare Space when focus is explicitly inside the keycap console
      if (key === " ") {
        const insideSection = sectionRef.current?.contains(document.activeElement);
        if (!insideSection) return;
        e.preventDefault();
      }

      const matched = t.keys.items.find(
        (item) => item.triggerKey.toLowerCase() === key
      );
      if (matched) {
        setActiveId(matched.id);
        setHudText(matched.hud);
        window.setTimeout(() => {
          setActiveId((curr) => (curr === matched.id ? null : curr));
        }, 240);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [t.keys.items]);

  return (
    <section ref={sectionRef} id="shortcuts" className="scroll-mt-20 py-6 sm:py-10">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6">
        <Surface radius={28} paddingStep={4} variant="card" className="space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2 px-1">
            <h2 className="text-base font-bold text-[var(--fg-primary)]">{t.keys.title}</h2>
            <span
              role="status"
              aria-live="polite"
              className="truncate font-mono text-xs text-[var(--fg-muted)]"
            >
              {hudText ?? t.keys.idle}
            </span>
          </div>

          <Surface paddingStep={3} variant="recessed">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
              {t.keys.items.map((item) => {
                const pressed = activeId === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => triggerCard(item.id, item.hud)}
                    data-continuous-corner="true"
                    className={cn(
                      "group flex min-h-[84px] flex-col items-center justify-center gap-2.5 rounded-[12px] p-3 text-center",
                      "bg-[var(--bg-surface)] border border-[var(--border-subtle)]",
                      "hover:border-[var(--border-strong)] active:translate-y-[1px]",
                      "transition-[transform,border-color,box-shadow] duration-[140ms]",
                      pressed && "border-[var(--accent-primary)] shadow-[0_0_0_3px_var(--accent-soft)]"
                    )}
                  >
                    <div className="flex items-center justify-center gap-1">
                      {item.keys.map((k) => (
                        <Kbd key={k} size="sm" active={pressed}>
                          {k}
                        </Kbd>
                      ))}
                    </div>
                    <span className="text-xs font-medium text-[var(--fg-secondary)]">
                      {item.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </Surface>
        </Surface>
      </div>
    </section>
  );
}
