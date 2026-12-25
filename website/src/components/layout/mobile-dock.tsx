import { useState } from "react";
import {
  ArrowUpRight,
  Download,
  Globe,
  Languages,
  Menu as MenuIcon,
  Moon,
  Ruler,
  Search,
  Sparkles,
  Sun,
} from "lucide-react";
import { useI18n } from "@/i18n/context";
import { useTheme } from "@/theme/context";
import { APP_VERSION, GITHUB_RELEASES_URL, GITHUB_REPO_URL } from "@/lib/constants";
import { Button, Drawer, DrawerSheet, Surface, Switch } from "@/components/ui";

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
            <Globe className="h-4 w-4" />
            <span>{t.mobileDock.home}</span>
          </a>

          <a
            href="#try"
            className="flex h-12 flex-col items-center justify-center gap-0.5 rounded-[12px] text-[10px] font-semibold text-[var(--fg-secondary)] active:bg-[var(--bg-recessed)]"
          >
            <Search className="h-4 w-4" />
            <span>{t.mobileDock.tryNow}</span>
          </a>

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

      <Drawer open={menuOpen} onOpenChange={setMenuOpen} swipeDirection="down">
        <DrawerSheet
          title={t.nav.menu}
          description={`Aplo v${APP_VERSION}`}
          closeLabel={t.nav.close}
          footer={
            <a
              href={GITHUB_RELEASES_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="block"
            >
              <Button variant="accent" size="lg" radiusPx={10} className="w-full">
                <Download className="h-4 w-4" />
                <span>{t.hero.download}</span>
              </Button>
            </a>
          }
        >
          <div className="space-y-4">
            <Surface radius={16} paddingStep={3} variant="recessed" inspectable={false} className="space-y-3">
              <div className="flex min-h-[44px] items-center justify-between gap-3">
                <span className="inline-flex items-center gap-2 text-sm font-medium">
                  {theme === "dark" ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
                  <span>{t.nav.themeDark}</span>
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
                  <Ruler className="h-4 w-4 text-[var(--fg-primary)]" />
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

            <div className="grid grid-cols-2 gap-2">
              {[
                { href: "#top", label: t.nav.overview },
                { href: "#try", label: t.nav.tryNow },
                { href: "#scenes", label: t.nav.scenes },
                { href: "#faq", label: t.nav.faq },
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
              href={GITHUB_REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
              data-continuous-corner="true"
              className="flex min-h-[44px] items-center justify-between rounded-[12px] border border-[var(--border-subtle)] px-4 text-sm font-semibold text-[var(--fg-primary)]"
            >
              <span className="inline-flex items-center gap-2">
                <span>GitHub</span>
                <span className="font-mono text-xs text-[var(--fg-muted)]">Zyz-o/Aplo</span>
              </span>
              <ArrowUpRight className="h-4 w-4 opacity-60" />
            </a>
          </div>
        </DrawerSheet>
      </Drawer>
    </>
  );
}
