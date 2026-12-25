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
  MenuTrigger,
  Tooltip,
} from "@/components/ui";

/**
 * Frameless Atmospheric Top Navigation (MemoDock-inspired airiness on obsidian canvas):
 * No enclosing card box; blends seamlessly into the top studio light with 15px crisp links.
 */
export function TopRail({ onSummon }: { onSummon: () => void }) {
  const { locale, t, toggleLocale } = useI18n();
  const { theme, toggleTheme, xray, toggleXray } = useTheme();

  return (
    <header className="frameless-header sticky top-0 z-40 w-full">
      <div className="mx-auto flex h-[68px] max-w-[1160px] items-center justify-between gap-4 px-4 sm:px-6">
        {/* Left: App Icon + Tight-Tracked Wordmark */}
        <a
          href="#top"
          className="inline-flex items-center gap-2.5 rounded-[8px] py-1 hover:opacity-90 transition-opacity"
        >
          <img
            src="assets/icon-256.webp"
            width={30}
            height={30}
            alt="Aplo"
            className="aplo-squircle-clip h-[30px] w-[30px] shrink-0"
          />
          <span className="text-[19px] font-bold tracking-[-0.03em] text-[var(--fg-primary)]">
            Aplo
          </span>
        </a>

        {/* Center: Clean Uncluttered Navigation Links */}
        <nav aria-label="Primary" className="hidden items-center gap-7 md:flex">
          {[
            { href: "#top", label: t.nav.overview },
            { href: "#try", label: t.nav.tryNow },
            { href: "#scenes", label: t.nav.scenes },
            { href: "#install", label: t.nav.install },
            { href: "#faq", label: t.nav.faq },
          ].map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="text-[15px] font-medium text-[var(--fg-secondary)] [@media(hover:hover)_and_(pointer:fine)]:hover:text-[var(--fg-primary)] transition-colors"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Right: Minimal Language, Theme, Spec Menu, and Primary Action */}
        <div className="flex items-center gap-1">
          <Tooltip content={t.nav.switchLang}>
            <Button
              variant="ghost"
              size="sm"
              radiusPx={8}
              onClick={toggleLocale}
              aria-label={t.nav.switchLang}
              className="h-11 min-w-[44px] px-3 text-[14px] font-medium text-[var(--fg-secondary)] [@media(hover:hover)_and_(pointer:fine)]:hover:text-[var(--fg-primary)]"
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
              className="h-11 w-11 p-0 text-[var(--fg-secondary)] [@media(hover:hover)_and_(pointer:fine)]:hover:text-[var(--fg-primary)]"
            >
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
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
                  className="hidden h-11 w-11 p-0 text-[var(--fg-secondary)] [@media(hover:hover)_and_(pointer:fine)]:hover:text-[var(--fg-primary)] md:inline-flex"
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
              <MenuItem onClick={toggleXray}>
                <span className="inline-flex items-center gap-2">
                  <Compass className="h-3.5 w-3.5 text-[var(--fg-primary)]" />
                  <span>{t.nav.xray}</span>
                </span>
                <Badge variant={xray ? "accent" : "neutral"} size="sm">
                  {xray ? "ON" : "OFF"}
                </Badge>
              </MenuItem>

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
            <Button variant="accent" size="sm" radiusPx={8} className="h-9 px-4 text-[14px] font-semibold">
              {t.nav.downloadShort}
            </Button>
          </a>
        </div>
      </div>
    </header>
  );
}
