import { useCallback, useEffect, useRef, useState } from "react";
import { useI18n } from "@/i18n/context";
import { cn } from "@/lib/utils";
import { Kbd } from "@/components/ui";

/**
 * De-boxed Tactile Keycap Strip:
 * Directly anchored on the textured obsidian canvas with zero outer nested card wrappers.
 */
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
    <section ref={sectionRef} id="shortcuts" className="scroll-mt-20 py-14 sm:py-20">
      <div className="mx-auto max-w-[920px] space-y-8 px-4 sm:px-6">
        <div className="text-center space-y-2">
          <h2 className="text-[28px] font-bold tracking-[-0.035em] text-[var(--fg-primary)] sm:text-[34px]">
            {t.keys.title}
          </h2>
          <p
            role="status"
            aria-live="polite"
            className="min-h-[24px] text-sm text-[var(--fg-secondary)]"
          >
            {hudText ?? t.keys.idle}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {t.keys.items.map((item) => {
            const pressed = activeId === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => triggerCard(item.id, item.hud)}
                data-continuous-corner="true"
                className={cn(
                  "group quiet-panel flex min-h-[96px] flex-col items-center justify-center gap-3 rounded-[12px] p-4 text-center",
                  "[@media(hover:hover)_and_(pointer:fine)]:hover:border-[var(--border-strong)] active:scale-[0.97]",
                  "transition-[transform,border-color] duration-[160ms] ease-[var(--ease-out)]",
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
      </div>
    </section>
  );
}
