import { useState } from "react";
import {
  ArrowUpRight,
  Compass,
  Download,
  FlaskConical,
  Languages,
  Menu as MenuIcon,
  Moon,
  Ruler,
  Sparkles,
  Sun,
} from "lucide-react";
import { useI18n } from "@/i18n/context";
import { useTheme } from "@/theme/context";
import { Button, Drawer, DrawerSheet, Surface, Switch } from "@/components/ui";

/**
 * Dedicated Mobile Component Architecture (Vibe Design Tips #036):
 * - Ergonomic floating bottom thumb-zone dock (64px + safe-area inset)
 * - >= 44px touch targets on every control
 * - Swipeable Base UI Drawer Sheet for full mobile settings & navigation
 */
export function MobileDock({ onSummon }: { onSummon: () => void }) {
  const { locale, t, toggleLocale } = useI18n();
  const { theme, toggleTheme, xray, setXray } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <>
      <nav
        aria-label="Mobile Navigation"
        className="fixed inset-x-0 bottom-0 z-40 px-3 pb-[calc(8px+env(safe-area-inset-bottom,0px))] md:hidden"
      >
        <div
          data-continuous-corner="true"
          className="liquid-glass-strong mx-auto grid h-16 max-w-md grid-cols-5 items-center gap-1 rounded-[20px] px-2"
        >
          <a
            href="#top"
            className="flex h-12 flex-col items-center justify-center gap-0.5 rounded-[12px] text-[10px] font-semibold text-[var(--fg-secondary)] active:bg-[var(--bg-recessed)]"
          >
            <Compass className="h-4 w-4" />
            <span>{t.mobileDock.home}</span>
          </a>

          <a
            href="#labs"
            className="flex h-12 flex-col items-center justify-center gap-0.5 rounded-[12px] text-[10px] font-semibold text-[var(--fg-secondary)] active:bg-[var(--bg-recessed)]"
          >
            <FlaskConical className="h-4 w-4" />
            <span>{t.mobileDock.labs}</span>
          </a>

          {/* Center Tactile Summon Button */}
          <button
            type="button"
            onClick={onSummon}
            data-continuous-corner="true"
            className="btn-tactile-accent flex h-12 flex-col items-center justify-center gap-0.5 rounded-[14px] text-[10px] font-bold"
          >
            <Sparkles className="h-4 w-4" />
            <span>{t.mobileDock.summon}</span>
          </button>

          <a
            href="#install"
            className="flex h-12 flex-col items-center justify-center gap-0.5 rounded-[12px] text-[10px] font-semibold text-[var(--fg-secondary)] active:bg-[var(--bg-recessed)]"
          >
            <Download className="h-4 w-4" />
            <span>{t.mobileDock.install}</span>
          </a>

          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            className="flex h-12 flex-col items-center justify-center gap-0.5 rounded-[12px] text-[10px] font-semibold text-[var(--fg-secondary)] active:bg-[var(--bg-recessed)]"
          >
            <MenuIcon className="h-4 w-4" />
            <span>{t.mobileDock.menu}</span>
          </button>
        </div>
      </nav>

      {/* Mobile Swipeable Bottom Drawer powered by @base-ui/react/drawer */}
      <Drawer open={menuOpen} onOpenChange={setMenuOpen} swipeDirection="down">
        <DrawerSheet
          title={t.nav.menu}
          description="Aplo v3.17.4 · Design Tokens & Navigation"
          closeLabel={t.nav.close}
          footer={
            <a
              href="https://github.com/Zyz-o/Aplo/releases"
              target="_blank"
              rel="noopener noreferrer"
              className="block"
            >
              <Button variant="accent" size="lg" radiusPx={12} className="w-full">
                <Download className="h-4 w-4" />
                <span>{t.hero.ctaDownload}</span>
              </Button>
            </a>
          }
        >
          <div className="space-y-4">
            {/* Quick Controls Surface */}
            <Surface radius={16} paddingStep={3} variant="recessed" inspectable={false} className="space-y-3">
              <div className="flex min-h-[44px] items-center justify-between gap-3">
                <span className="inline-flex items-center gap-2 text-sm font-medium">
                  {theme === "dark" ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
                  <span>{theme === "dark" ? t.nav.themeLight : t.nav.themeDark}</span>
                </span>
                <Switch
                  checked={theme === "dark"}
                  onCheckedChange={toggleTheme}
                  ariaLabel={t.nav.themeDark}
                />
              </div>

              <div className="h-px bg-[var(--border-subtle)]" />

              <div className="flex min-h-[44px] items-center justify-between gap-3">
                <span className="inline-flex items-center gap-2 text-sm font-medium">
                  <Ruler className="h-4 w-4 text-[var(--accent-primary)]" />
                  <span>{t.nav.xray}</span>
                </span>
                <Switch checked={xray} onCheckedChange={setXray} ariaLabel={t.nav.xray} />
              </div>

              <div className="h-px bg-[var(--border-subtle)]" />

              <div className="flex min-h-[44px] items-center justify-between gap-3">
                <span className="inline-flex items-center gap-2 text-sm font-medium">
                  <Languages className="h-4 w-4" />
                  <span>{t.nav.switchLang}</span>
                </span>
                <Button variant="tactile" size="sm" radiusPx={8} onClick={toggleLocale}>
                  {locale === "zh" ? "English" : "简体中文"}
                </Button>
              </div>
            </Surface>

            {/* Section Jump Links (44px min touch height) */}
            <div className="grid grid-cols-2 gap-2">
              {[
                { href: "#top", label: t.nav.instrument },
                { href: "#labs", label: t.nav.labs },
                { href: "#shortcuts", label: t.nav.keycaps },
                { href: "#install", label: t.nav.install },
              ].map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  data-continuous-corner="true"
                  className="btn-tactile-neutral flex min-h-[44px] items-center justify-center rounded-[12px] text-sm font-semibold text-[var(--fg-primary)]"
                >
                  {item.label}
                </a>
              ))}
            </div>

            <a
              href="https://github.com/Zyz-o/Aplo"
              target="_blank"
              rel="noopener noreferrer"
              data-continuous-corner="true"
              className="flex min-h-[44px] items-center justify-between rounded-[12px] border border-[var(--border-subtle)] px-4 text-sm font-semibold text-[var(--fg-primary)]"
            >
              <span>GitHub · Zyz-o/Aplo</span>
              <ArrowUpRight className="h-4 w-4 opacity-65" />
            </a>
          </div>
        </DrawerSheet>
      </Drawer>
    </>
  );
}
