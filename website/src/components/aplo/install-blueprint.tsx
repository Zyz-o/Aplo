import { useState } from "react";
import { Download, Info, Terminal } from "lucide-react";
import { useI18n } from "@/i18n/context";
import { APP_ARCH, APP_MIN_OS, APP_VERSION, GITHUB_RELEASES_URL } from "@/lib/constants";
import {
  Button,
  CopyButton,
  ResponsiveOverlay,
  Surface,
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

export function InstallBlueprint() {
  const { t } = useI18n();
  const [signingOpen, setSigningOpen] = useState(false);
  const [activeScript, setActiveScript] = useState<keyof typeof SCRIPTS>("source");

  return (
    <section id="install" className="scroll-mt-20 pt-6 pb-16 sm:pb-24">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6">
        <div className="grid items-stretch gap-4 lg:grid-cols-12">
          {/* Left: Sculpted Monochrome Obsidian Release Monolith */}
          <Surface
            radius={28}
            paddingStep={5}
            variant="card"
            className="flex flex-col justify-between gap-6 lg:col-span-5"
          >
            <div className="flex items-center gap-4">
              <img
                src="assets/icon-256.webp"
                width={68}
                height={68}
                alt="Aplo"
                className="aplo-squircle-clip h-[68px] w-[68px] shrink-0 shadow-[var(--shadow-card)]"
              />
              <div className="min-w-0 space-y-1">
                <h2 className="text-xl font-bold tracking-tight text-[var(--fg-primary)]">
                  {t.install.heading}
                </h2>
                <p className="text-sm text-[var(--fg-secondary)] tabular-nums">
                  Aplo {APP_VERSION} · {APP_MIN_OS} · {APP_ARCH}
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <a
                href={GITHUB_RELEASES_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="block"
              >
                <Button variant="accent" size="lg" radiusPx={12} className="w-full">
                  <Download className="h-4 w-4" />
                  <span>{t.hero.download}</span>
                </Button>
              </a>

              <button
                type="button"
                onClick={() => setSigningOpen(true)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--fg-secondary)] hover:text-[var(--fg-primary)] transition-colors"
              >
                <Info className="h-3.5 w-3.5 shrink-0" />
                <span>{t.install.signingTrigger}</span>
              </button>
            </div>
          </Surface>

          {/* Right: Crisp Obsidian Terminal */}
          <Surface
            radius={28}
            paddingStep={4}
            variant="terminal"
            className="flex flex-col justify-between gap-3 lg:col-span-7"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1.5" aria-hidden="true">
                  <span className="h-2.5 w-2.5 rounded-full bg-white/20" />
                  <span className="h-2.5 w-2.5 rounded-full bg-white/20" />
                  <span className="h-2.5 w-2.5 rounded-full bg-white/20" />
                </div>
                <span className="inline-flex items-center gap-1.5 font-mono text-xs text-neutral-400">
                  <Terminal className="h-3.5 w-3.5" />
                  <span>zsh</span>
                </span>
              </div>

              <CopyButton
                value={SCRIPTS[activeScript]}
                label={t.install.copy}
                copiedLabel={t.install.copied}
                variant="outline"
                size="xs"
                radiusPx={8}
                className="border-white/20 text-neutral-100 hover:bg-white/10"
              />
            </div>

            <Tabs
              value={activeScript}
              onValueChange={(v) => setActiveScript(v as keyof typeof SCRIPTS)}
            >
              <TabsList className="bg-white/6 border-white/10 [&>[data-tab-indicator]]:bg-white/14 [&>[data-tab-indicator]]:border-white/18">
                <TabsTrigger
                  value="source"
                  className="text-neutral-400 hover:text-white data-[active]:text-white"
                >
                  {t.install.tabSource}
                </TabsTrigger>
                <TabsTrigger
                  value="verify"
                  className="text-neutral-400 hover:text-white data-[active]:text-white"
                >
                  {t.install.tabVerify}
                </TabsTrigger>
                <TabsTrigger
                  value="package"
                  className="text-neutral-400 hover:text-white data-[active]:text-white"
                >
                  {t.install.tabPackage}
                </TabsTrigger>
              </TabsList>

              {(Object.keys(SCRIPTS) as Array<keyof typeof SCRIPTS>).map((key) => (
                <TabsPanel key={key} value={key} className="mt-3">
                  <pre className="overflow-x-auto rounded-[12px] bg-black/50 p-4 font-mono text-[13px] leading-7 text-neutral-100 border border-white/8">
                    {SCRIPTS[key].split("\n").map((line, idx) => (
                      <div key={idx} className="flex gap-2">
                        <span className="select-none text-neutral-500">%</span>
                        <span>{line}</span>
                      </div>
                    ))}
                  </pre>
                </TabsPanel>
              ))}
            </Tabs>
          </Surface>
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
