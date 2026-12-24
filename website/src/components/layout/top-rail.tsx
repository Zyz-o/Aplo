import {
  ArrowUpRight,
  Command,
  Compass,
  Languages,
  Moon,
  MoreHorizontal,
  Ruler,
  Sun,
} from "lucide-react";
import { useI18n } from "@/i18n/context";
import { useTheme } from "@/theme/context";
import { cn } from "@/lib/utils";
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
    <header className="sticky top-0 z-40 w-full px-3 pt-3 sm:px-6">
      <div
        data-continuous-corner="true"
        className={cn(
          "liquid-glass mx-auto flex h-14 max-w-[1200px] items-center justify-between gap-3 rounded-[16px] px-3 sm:px-4"
        )}
      >
        {/* Brand Mark */}
        <a href="#top" className="flex items-center gap-2.5 min-w-0">
          <img
            src="assets/icon-256.png"
            width={28}
            height={28}
            alt="Aplo"
            className="aplo-squircle-clip h-7 w-7 shrink-0"
          />
          <span className="text-base font-bold tracking-tight text-[var(--fg-primary)]">
            Aplo
          </span>
          <Badge variant="accent" size="sm" className="hidden xs:inline-flex sm:inline-flex">
            v3.17.4
          </Badge>
        </a>

        {/* Desktop Editorial Links */}
        <nav aria-label="Primary" className="hidden items-center gap-1 md:flex">
          {[
            { href: "#top", label: t.nav.instrument },
            { href: "#labs", label: t.nav.labs },
            { href: "#shortcuts", label: t.nav.keycaps },
            { href: "#install", label: t.nav.install },
          ].map((link) => (
            <a
              key={link.href}
              href={link.href}
              data-continuous-corner="true"
              className="inline-flex h-9 items-center rounded-[8px] px-3 text-xs font-semibold text-[var(--fg-secondary)] hover:bg-[var(--bg-recessed)] hover:text-[var(--fg-primary)] transition-colors duration-[140ms]"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Right Tactile Controls (Warm-Start Tooltip Group — Vibe Design Tips #025) */}
        <div className="flex items-center gap-1.5">
          {/* Spec X-Ray Blueprint Inspector */}
          <Tooltip content={t.nav.xrayTip}>
            <Button
              variant={xray ? "accent" : "tactile"}
              size="sm"
              radiusPx={8}
              onClick={toggleXray}
              aria-pressed={xray}
              aria-label={t.nav.xray}
              className="hidden sm:inline-flex"
            >
              <Ruler className="h-3.5 w-3.5" />
              <span className="hidden lg:inline">{t.nav.xray}</span>
            </Button>
          </Tooltip>

          {/* Language Switcher */}
          <Tooltip content={t.nav.switchLang}>
            <Button
              variant="tactile"
              size="sm"
              radiusPx={8}
              onClick={toggleLocale}
              aria-label={t.nav.switchLang}
              className="font-mono min-w-[40px]"
            >
              <Languages className="h-3.5 w-3.5 hidden sm:inline" />
              <span>{locale === "zh" ? "EN" : "中"}</span>
            </Button>
          </Tooltip>

          {/* Light / Dark Theme Toggle */}
          <Tooltip content={theme === "dark" ? t.nav.themeLight : t.nav.themeDark}>
            <Button
              variant="tactile"
              size="icon"
              radiusPx={8}
              onClick={toggleTheme}
              aria-label={theme === "dark" ? t.nav.themeLight : t.nav.themeDark}
              className="h-8 w-8 sm:h-8 sm:w-8"
            >
              {theme === "dark" ? (
                <Sun className="h-3.5 w-3.5" />
              ) : (
                <Moon className="h-3.5 w-3.5" />
              )}
            </Button>
          </Tooltip>

          {/* Base UI Cascade Menu with Safe-Triangle Submenu (Vibe Design Tips #002) */}
          <Menu>
            <MenuTrigger
              render={
                <Button
                  variant="tactile"
                  size="icon"
                  radiusPx={8}
                  aria-label={t.nav.more}
                  className="hidden h-8 w-8 md:inline-flex"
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
                <MenuContent side="left" align="start" sideOffset={6} className="min-w-[224px]">
                  <MenuItem onClick={toggleXray}>
                    <span>4px Grid · R − p = r</span>
                    <Badge variant={xray ? "accent" : "neutral"} size="sm">
                      {xray ? "ON" : "OFF"}
                    </Badge>
                  </MenuItem>
                  <MenuItem disabled>
                    <span className="font-mono text-[11px] text-[var(--fg-secondary)]">
                      corner-shape: superellipse(1.25)
                    </span>
                  </MenuItem>
                  <MenuItem disabled>
                    <span className="font-mono text-[11px] text-[var(--fg-secondary)]">
                      Base UI 1.10 + shadcn/ui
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
                <span>GitHub Repository</span>
                <ArrowUpRight className="h-3.5 w-3.5 opacity-65" />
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
                <ArrowUpRight className="h-3.5 w-3.5 opacity-65" />
              </MenuItem>
            </MenuContent>
          </Menu>

          {/* Desktop Quick Summon CTA */}
          <Button
            variant="accent"
            size="sm"
            radiusPx={8}
            onClick={onSummon}
            className="hidden sm:inline-flex"
          >
            <Command className="h-3.5 w-3.5" />
            <span>{t.nav.summon}</span>
          </Button>
        </div>
      </div>
    </header>
  );
}
