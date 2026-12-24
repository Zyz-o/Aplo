import { useState } from "react";
import { Download, Info, Terminal } from "lucide-react";
import { useI18n } from "@/i18n/context";
import {
  Badge,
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
zsh Scripts/package-release.sh
# -> dist/Aplo-3.17.4-macOS-arm64.zip + SHA-256`,
} as const;

export function InstallBlueprint() {
  const { t } = useI18n();
  const [signingOpen, setSigningOpen] = useState(false);
  const [activeScript, setActiveScript] = useState<keyof typeof SCRIPTS>("source");

  return (
    <section id="install" className="scroll-mt-20 py-16 sm:py-20">
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
        <div className="mb-8 max-w-2xl space-y-2">
          <Badge variant="emerald" size="md">
            {t.install.eyebrow}
          </Badge>
          <h2 className="text-2xl font-bold tracking-tight text-[var(--fg-primary)] sm:text-4xl">
            {t.install.title}
          </h2>
          <p className="text-sm text-[var(--fg-secondary)] sm:text-base">
            {t.install.subtitle}
          </p>
        </div>

        <div className="grid items-stretch gap-4 lg:grid-cols-12">
          {/* Left: Prebuilt Release Card (Concentric R=24 / p=20 -> inner buttons R=12) */}
          <Surface
            radius={24}
            paddingStep={5}
            variant="card"
            className="flex flex-col justify-between gap-5 lg:col-span-5"
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-lg font-bold text-[var(--fg-primary)]">
                  {t.install.prebuiltTitle}
                </h3>
                <Badge variant="neutral" size="sm">
                  {t.install.prebuiltBadge}
                </Badge>
              </div>

              <ol className="space-y-3 text-sm text-[var(--fg-secondary)]">
                {[t.install.step1, t.install.step2, t.install.step3].map((step, i) => (
                  <li key={step} className="flex items-start gap-3">
                    <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-[6px] bg-[var(--bg-recessed)] font-mono text-[11px] font-bold tabular-nums text-[var(--fg-primary)]">
                      {i + 1}
                    </span>
                    <span className="min-w-0 leading-relaxed">{step}</span>
                  </li>
                ))}
              </ol>

              <button
                type="button"
                onClick={() => setSigningOpen(true)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-secondary)] hover:underline"
              >
                <Info className="h-3.5 w-3.5 shrink-0" />
                <span>{t.install.signingTrigger}</span>
              </button>
            </div>

            <a
              href="https://github.com/Zyz-o/Aplo/releases"
              target="_blank"
              rel="noopener noreferrer"
              className="block"
            >
              <Button variant="accent" size="lg" radiusPx={12} className="w-full">
                <Download className="h-4 w-4" />
                <span>{t.install.downloadRelease}</span>
              </Button>
            </a>
          </Surface>

          {/* Right: Native macOS Terminal Card */}
          <Surface
            radius={24}
            paddingStep={4}
            variant="terminal"
            className="flex flex-col justify-between gap-4 lg:col-span-7"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1.5" aria-hidden="true">
                  <span className="h-3 w-3 rounded-full bg-[#FF5F56]" />
                  <span className="h-3 w-3 rounded-full bg-[#FFBD2E]" />
                  <span className="h-3 w-3 rounded-full bg-[#27C93F]" />
                </div>
                <span className="inline-flex items-center gap-1.5 font-mono text-xs text-neutral-400">
                  <Terminal className="h-3.5 w-3.5" />
                  <span>zsh — Aplo — arm64</span>
                </span>
              </div>

              <CopyButton
                value={SCRIPTS[activeScript]}
                label={t.install.copyAll}
                copiedLabel={t.hero.copied}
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
              <TabsList className="bg-white/6 border-white/10">
                <TabsTrigger
                  value="source"
                  className="text-neutral-300 hover:text-white data-[active]:text-[var(--fg-primary)]"
                >
                  {t.install.tabSource}
                </TabsTrigger>
                <TabsTrigger
                  value="verify"
                  className="text-neutral-300 hover:text-white data-[active]:text-[var(--fg-primary)]"
                >
                  {t.install.tabVerify}
                </TabsTrigger>
                <TabsTrigger
                  value="package"
                  className="text-neutral-300 hover:text-white data-[active]:text-[var(--fg-primary)]"
                >
                  {t.install.tabPackage}
                </TabsTrigger>
              </TabsList>

              {(Object.keys(SCRIPTS) as Array<keyof typeof SCRIPTS>).map((key) => (
                <TabsPanel key={key} value={key} className="mt-3">
                  <pre className="overflow-x-auto rounded-[10px] bg-black/35 p-4 font-mono text-[13px] leading-7 text-neutral-100 border border-white/8">
                    {SCRIPTS[key].split("\n").map((line, idx) => (
                      <div key={idx} className="flex gap-2">
                        {!line.startsWith("#") && (
                          <span className="select-none text-[var(--accent-primary)]">%</span>
                        )}
                        <span className={line.startsWith("#") ? "text-emerald-400" : undefined}>
                          {line}
                        </span>
                      </div>
                    ))}
                  </pre>
                </TabsPanel>
              ))}
            </Tabs>

            <p className="font-mono text-[11px] leading-relaxed text-neutral-400">
              {t.install.terminalNote}
            </p>
          </Surface>
        </div>
      </div>

      {/* Signing Note Overlay */}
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
