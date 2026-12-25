import { ArrowUpRight, Compass, Languages, Moon, MoreHorizontal, Sun } from "lucide-react";
import { useI18n } from "@/i18n/context";
import { useTheme } from "@/theme/context";
import { GITHUB_CHANGELOG_URL, GITHUB_RELEASES_URL, GITHUB_REPO_URL } from "@/lib/constants";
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

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-40 px-3 pt-3 sm:px-6 sm:pt-4">
      <div
        data-continuous-corner="true"
        className="pointer-events-auto desktop-menubar-glass mx-auto flex h-14 max-w-[1240px] items-center justify-between gap-3 rounded-[14px] px-3 sm:px-4"
      >
        {/* Left: Brand outside menu, menu links near 16px at native spacing */}
        <div className="flex items-center gap-4 sm:gap-6 min-w-0">
          <a
            href="#top"
            className="inline-flex h-9 items-center gap-2.5 rounded-[8px] px-1 hover:opacity-90 transition-opacity"
          >
            <img
              src="assets/icon-256.webp"
              width={24}
              height={24}
              alt="Aplo"
              className="aplo-squircle-clip h-6 w-6 shrink-0"
            />
            <span className="text-[16px] font-bold tracking-tight text-[var(--fg-primary)]">
              Aplo
            </span>
          </a>

          <nav aria-label="Primary" className="hidden items-center gap-1 md:flex">
            {[
              { href: "#demo", label: t.nav.demo },
              { href: "#workbench", label: t.nav.workbench },
              { href: "#shortcuts", label: t.nav.keys },
              { href: "#install", label: t.nav.install },
            ].map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="inline-flex h-9 items-center rounded-[8px] px-3 text-[15px] font-medium text-[var(--fg-secondary)] hover:bg-black/5 dark:hover:bg-white/8 hover:text-[var(--fg-primary)] transition-colors"
              >
                {link.label}
              </a>
            ))}
          </nav>
        </div>

        {/* Right: Language, Theme, Spec Menu, and Single Consistent Primary Action */}
        <div className="flex items-center gap-1.5">
          <Tooltip content={t.nav.switchLang}>
            <Button
              variant="ghost"
              size="sm"
              radiusPx={8}
              onClick={toggleLocale}
              aria-label={t.nav.switchLang}
              className="h-9 px-2.5 text-[14px] text-[var(--fg-primary)]"
            >
              <Languages className="h-4 w-4 hidden sm:inline" />
              <span>{locale === "zh" ? "EN" : "中"}</span>
            </Button>
          </Tooltip>

          <Tooltip content={theme === "dark" ? t.nav.themeLight : t.nav.themeDark}>
            <Button
              variant="ghost"
              size="sm"
              radiusPx={8}
              onClick={toggleTheme}
              aria-label={theme === "dark" ? t.nav.themeLight : t.nav.themeDark}
              className="h-9 w-9 p-0 text-[var(--fg-primary)]"
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </Button>
          </Tooltip>

          <Menu>
            <MenuTrigger
              render={
                <Button
                  variant="ghost"
                  size="sm"
                  radiusPx={8}
                  aria-label={t.nav.more}
                  className="hidden h-9 w-9 p-0 text-[var(--fg-primary)] md:inline-flex"
                >
                  <MoreHorizontal className="h-4 w-4" />
                </Button>
              }
            />
            <MenuContent align="end">
              <MenuItem onClick={onSummon}>
                <span>{t.hero.openLauncher}</span>
              </MenuItem>
              <MenuSeparator />
              <MenuSub>
                <MenuSubTrigger>
                  <Compass className="h-3.5 w-3.5 text-[var(--fg-primary)]" />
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
                onClick={() => window.open(GITHUB_REPO_URL, "_blank", "noopener,noreferrer")}
              >
                <span>GitHub</span>
                <ArrowUpRight className="h-3.5 w-3.5 opacity-60" />
              </MenuItem>
              <MenuItem
                onClick={() => window.open(GITHUB_CHANGELOG_URL, "_blank", "noopener,noreferrer")}
              >
                <span>{t.nav.releaseNotes}</span>
                <ArrowUpRight className="h-3.5 w-3.5 opacity-60" />
              </MenuItem>
            </MenuContent>
          </Menu>

          <a
            href={GITHUB_RELEASES_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden sm:inline-flex"
          >
            <Button variant="accent" size="sm" radiusPx={8} className="h-9 px-3.5 text-[14px]">
              {t.hero.download}
            </Button>
          </a>
        </div>
      </div>
    </header>
  );
}
