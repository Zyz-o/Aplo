import { useEffect, useState } from "react";
import {
  ArrowUpRight,
  Compass,
  Languages,
  Moon,
  MoreHorizontal,
  Sun,
} from "lucide-react";
import { useI18n } from "@/i18n/context";
import { useTheme } from "@/theme/context";
import {
  Badge,
  Button,
  Menu,
  MenuContent,
  MenuItem,
  MenuSeparator,
  MenuSub,
  MenuSubTrigger,
  MenuTrigger,
  Tooltip,
} from "@/components/ui";

export function TopRail({ onSummon }: { onSummon: () => void }) {
  const { locale, t, toggleLocale } = useI18n();
  const { theme, toggleTheme, xray, toggleXray } = useTheme();
  const [clock, setClock] = useState("");

  useEffect(() => {
    const update = () => {
      const now = new Date();
      setClock(
        now.toLocaleTimeString(locale === "zh" ? "zh-CN" : "en-US", {
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
        })
      );
    };
    update();
    const id = window.setInterval(update, 15000);
    return () => window.clearInterval(id);
  }, [locale]);

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-40 px-3 pt-3 sm:px-6 sm:pt-5">
      <div
        data-continuous-corner="true"
        className="pointer-events-auto desktop-menubar-glass mx-auto flex h-12 max-w-[1120px] items-center justify-between gap-2 rounded-[14px] px-2.5 sm:px-3.5"
      >
        {/* Left: Authentic Mac Menu Bar Brand & Links */}
        <div className="flex items-center gap-1 sm:gap-2 min-w-0">
          <a
            href="#top"
            className="inline-flex h-8 items-center gap-2 rounded-[8px] px-1.5 hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
          >
            <img
              src="assets/icon-256.webp"
              width={22}
              height={22}
              alt="Aplo"
              className="aplo-squircle-clip h-[22px] w-[22px] shrink-0"
            />
            <span className="text-sm font-bold tracking-tight text-[var(--fg-primary)]">
              Aplo
            </span>
          </a>

          <nav aria-label="Primary" className="hidden items-center gap-0.5 md:flex">
            {[
              { href: "#play", label: t.nav.play },
              { href: "#gallery", label: t.nav.gallery },
              { href: "#shortcuts", label: t.nav.keys },
              { href: "#install", label: t.nav.install },
            ].map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="inline-flex h-8 items-center rounded-[8px] px-2.5 text-xs font-medium text-[var(--fg-primary)]/85 hover:bg-black/6 dark:hover:bg-white/10 hover:text-[var(--fg-primary)] transition-colors"
              >
                {link.label}
              </a>
            ))}
          </nav>
        </div>

        {/* Right: Quiet Menu Bar Controls + Live Clock */}
        <div className="flex items-center gap-1">
          <Tooltip content={t.nav.switchLang}>
            <Button
              variant="ghost"
              size="xs"
              radiusPx={8}
              onClick={toggleLocale}
              aria-label={t.nav.switchLang}
              className="h-8 px-2 font-mono text-[var(--fg-primary)]"
            >
              <Languages className="h-3.5 w-3.5 hidden sm:inline" />
              <span>{locale === "zh" ? "EN" : "中"}</span>
            </Button>
          </Tooltip>

          <Tooltip content={theme === "dark" ? t.nav.themeLight : t.nav.themeDark}>
            <Button
              variant="ghost"
              size="xs"
              radiusPx={8}
              onClick={toggleTheme}
              aria-label={theme === "dark" ? t.nav.themeLight : t.nav.themeDark}
              className="h-8 w-8 p-0 text-[var(--fg-primary)]"
            >
              {theme === "dark" ? (
                <Sun className="h-3.5 w-3.5" />
              ) : (
                <Moon className="h-3.5 w-3.5" />
              )}
            </Button>
          </Tooltip>

          {/* Base UI Safe-Triangle Cascade Menu */}
          <Menu>
            <MenuTrigger
              render={
                <Button
                  variant="ghost"
                  size="xs"
                  radiusPx={8}
                  aria-label={t.nav.more}
                  className="hidden h-8 w-8 p-0 text-[var(--fg-primary)] md:inline-flex"
                >
                  <MoreHorizontal className="h-3.5 w-3.5" />
                </Button>
              }
            />
            <MenuContent align="end">
              <MenuSub>
                <MenuSubTrigger>
                  <Compass className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                  <span>{t.nav.systemSpec}</span>
                </MenuSubTrigger>
                <MenuContent side="left" align="start" sideOffset={6} className="min-w-[232px]">
                  <MenuItem onClick={toggleXray}>
                    <span>{t.nav.xray}</span>
                    <Badge variant={xray ? "accent" : "neutral"} size="sm">
                      {xray ? "ON" : "OFF"}
                    </Badge>
                  </MenuItem>
                  <MenuItem disabled>
                    <span className="font-mono text-[11px] text-[var(--fg-secondary)]">
                      4px grid · R − p = r
                    </span>
                  </MenuItem>
                  <MenuItem disabled>
                    <span className="font-mono text-[11px] text-[var(--fg-secondary)]">
                      superellipse(1.25)
                    </span>
                  </MenuItem>
                </MenuContent>
              </MenuSub>

              <MenuSeparator />

              <MenuItem
                onClick={() =>
                  window.open("https://github.com/Zyz-o/Aplo", "_blank", "noopener,noreferrer")
                }
              >
                <span>GitHub</span>
                <ArrowUpRight className="h-3.5 w-3.5 opacity-60" />
              </MenuItem>
              <MenuItem
                onClick={() =>
                  window.open(
                    "https://github.com/Zyz-o/Aplo/blob/main/CHANGELOG.md",
                    "_blank",
                    "noopener,noreferrer"
                  )
                }
              >
                <span>{t.nav.releaseNotes}</span>
                <ArrowUpRight className="h-3.5 w-3.5 opacity-60" />
              </MenuItem>
            </MenuContent>
          </Menu>

          {clock && (
            <span className="hidden px-2 font-mono text-[11px] font-medium tabular-nums text-[var(--fg-primary)]/85 lg:inline">
              {clock}
            </span>
          )}

          <Button
            variant="accent"
            size="xs"
            radiusPx={8}
            onClick={onSummon}
            className="hidden h-8 px-3 sm:inline-flex"
          >
            {t.nav.summon}
          </Button>
        </div>
      </div>
    </header>
  );
}
