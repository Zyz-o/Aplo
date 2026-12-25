import { useState } from "react";
import { Download, Info, Terminal } from "lucide-react";
import { useI18n } from "@/i18n/context";
import { APP_ARCH, APP_MIN_OS, APP_VERSION, GITHUB_RELEASES_URL } from "@/lib/constants";
import {
  Button,
  CopyButton,
  ResponsiveOverlay,
  Tabs,
  TabsList,
  TabsPanel,
  TabsTrigger,
} from "@/components/ui";

const SCRIPTS = {
  source: `git clone https://github.com/Zyz-o/Aplo.git && cd Aplo
zsh test.sh
zsh build.sh`,
  verify: `cd Aplo
zsh test.sh
zsh Scripts/benchmark-search.sh`,
  package: `cd Aplo
zsh Scripts/package-release.sh`,
} as const;

/**
 * MemoDock-inspired Bottom Conversion Monolith translated into Textured Obsidian:
 * Generous single rounded card, centered icon + heading + pill CTAs + clean local build block.
 */
export function InstallBlueprint() {
  const { t } = useI18n();
  const [signingOpen, setSigningOpen] = useState(false);
  const [activeScript, setActiveScript] = useState<keyof typeof SCRIPTS>("source");

  return (
    <section id="install" className="scroll-mt-20 py-10 sm:py-16">
      <div className="mx-auto max-w-[960px] px-4 sm:px-6">
        <div
          data-continuous-corner="true"
          className="conversion-monolith rounded-[20px] px-5 py-12 sm:px-12 sm:py-14"
        >
          {/* Centered Conversion Header */}
          <div className="mx-auto flex max-w-[560px] flex-col items-center text-center">
            <img
              src="assets/icon-256.webp"
              width={64}
              height={64}
              alt="Aplo"
              className="aplo-squircle-clip h-16 w-16 shadow-[var(--shadow-card)]"
            />
            <h2 className="mt-5 text-[28px] font-bold tracking-[-0.035em] text-[var(--fg-primary)] sm:text-[38px]">
              {t.install.heading}
            </h2>
            <div className="mt-2.5 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-sm text-[var(--fg-secondary)] tabular-nums">
              <span>v{APP_VERSION}</span>
              <span>{APP_MIN_OS}</span>
              <span>{APP_ARCH}</span>
              <span>GNU GPL v3.0</span>
            </div>

            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <a href={GITHUB_RELEASES_URL} target="_blank" rel="noopener noreferrer">
                <Button variant="accent" size="lg" radiusPx={10} className="h-[46px] px-7 text-[15px] font-semibold">
                  <Download className="h-4 w-4" />
                  <span>{t.hero.download}</span>
                </Button>
              </a>
              <Button
                variant="tactile"
                size="lg"
                radiusPx={10}
                onClick={() => setSigningOpen(true)}
                className="h-[46px] px-6 text-[14px]"
              >
                <Info className="h-4 w-4" />
                <span>{t.install.signingTrigger}</span>
              </Button>
            </div>
          </div>

          {/* Compact Source Build Strip */}
          <div className="mx-auto mt-10 max-w-[680px] border-t border-[var(--border-subtle)] pt-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs text-[var(--fg-muted)]">
                <Terminal className="h-4 w-4" />
                <span className="font-mono">{t.install.sourceCaption}</span>
              </div>

              <div className="flex items-center gap-2">
                <Tabs
                  value={activeScript}
                  onValueChange={(v) => setActiveScript(v as keyof typeof SCRIPTS)}
                >
                  <TabsList className="p-0.5">
                    <TabsTrigger value="source" className="h-7 px-3 text-xs">
                      {t.install.tabSource}
                    </TabsTrigger>
                    <TabsTrigger value="verify" className="h-7 px-3 text-xs">
                      {t.install.tabVerify}
                    </TabsTrigger>
                    <TabsTrigger value="package" className="h-7 px-3 text-xs">
                      {t.install.tabPackage}
                    </TabsTrigger>
                  </TabsList>
                </Tabs>

                <CopyButton
                  value={SCRIPTS[activeScript]}
                  label={t.install.copy}
                  copiedLabel={t.install.copied}
                  variant="tactile"
                  size="xs"
                  radiusPx={8}
                />
              </div>
            </div>

            <Tabs
              value={activeScript}
              onValueChange={(v) => setActiveScript(v as keyof typeof SCRIPTS)}
            >
              {(Object.keys(SCRIPTS) as Array<keyof typeof SCRIPTS>).map((key) => (
                <TabsPanel key={key} value={key} className="mt-3">
                  <pre className="overflow-x-auto rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-terminal)] px-5 py-4 font-mono text-[13px] leading-7 text-[var(--fg-on-terminal)]">
                    {SCRIPTS[key].split("\n").map((line, idx) => (
                      <div key={idx} className="flex gap-2.5">
                        <span className="select-none text-[var(--fg-muted)]">%</span>
                        <span>{line}</span>
                      </div>
                    ))}
                  </pre>
                </TabsPanel>
              ))}
            </Tabs>
          </div>
        </div>
      </div>

      <ResponsiveOverlay
        open={signingOpen}
        onOpenChange={setSigningOpen}
        title={t.install.signingTitle}
        closeLabel={t.nav.close}
      >
        <p className="text-sm leading-relaxed text-[var(--fg-secondary)]">
          {t.install.signingBody}
        </p>
      </ResponsiveOverlay>
    </section>
  );
}
