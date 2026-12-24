import { useEffect, useState } from "react";
import { Command, Download, Terminal } from "lucide-react";
import { I18nProvider, useI18n } from "@/i18n/context";
import { ThemeProvider } from "@/theme/context";
import { Badge, Button, CopyButton, Surface, TooltipProvider } from "@/components/ui";
import { SquircleClipDefs } from "@/components/aplo/app-glyph";
import { LauncherInstrument } from "@/components/aplo/launcher-instrument";
import { WorkbenchLabs } from "@/components/aplo/workbench-labs";
import { KeycapMatrix } from "@/components/aplo/keycap-matrix";
import { InstallBlueprint } from "@/components/aplo/install-blueprint";
import { SummonModal } from "@/components/aplo/summon-modal";
import { TopRail } from "@/components/layout/top-rail";
import { MobileDock } from "@/components/layout/mobile-dock";
import { Footer } from "@/components/layout/footer";

function AploLandingContent() {
  const { t } = useI18n();
  const [summonOpen, setSummonOpen] = useState(false);

  // Global keyboard shortcut: Cmd+K or Ctrl+Option+Space summons Aplo modal
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey && e.key.toLowerCase() === "k") || (e.ctrlKey && e.altKey && e.code === "Space")) {
        e.preventDefault();
        setSummonOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <div className="editorial-grid-bg min-h-dvh pb-mobile-dock">
      <SquircleClipDefs />
      <TopRail onSummon={() => setSummonOpen(true)} />

      <main>
        {/* Asymmetric Editorial Split-Stage Hero ("The Precision Instrument Desk") */}
        <section id="top" className="scroll-mt-20 pt-8 pb-12 sm:pt-14 sm:pb-16">
          <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
            <div className="grid items-start gap-8 lg:grid-cols-12 lg:gap-6">
              {/* Left Column: Swiss Editorial Typographic Specimen & Hardware Spec Matrix */}
              <div className="flex flex-col gap-6 lg:col-span-5 lg:pt-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="accent" size="md">
                    <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent-primary)]" />
                    <span>{t.hero.eyebrow}</span>
                  </Badge>
                </div>

                <div className="space-y-4">
                  <h1 className="text-[34px] leading-[1.1] font-extrabold tracking-[-0.035em] text-[var(--fg-primary)] sm:text-[44px] lg:text-[46px]">
                    <span className="block">{t.hero.titleLine1}</span>
                    <span className="block text-[var(--accent-primary)]">
                      {t.hero.titleLine2}
                    </span>
                  </h1>

                  <p className="text-[15px] leading-[1.68] text-[var(--fg-secondary)] sm:text-base">
                    {t.hero.subtitle}
                  </p>
                </div>

                {/* Tactile 5-Layer Action Cluster (4px-aligned heights & zero-CLS CopyButton) */}
                <div className="flex flex-wrap items-center gap-3">
                  <a
                    href="https://github.com/Zyz-o/Aplo/releases"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full sm:w-auto"
                  >
                    <Button variant="accent" size="lg" radiusPx={12} className="w-full sm:w-auto">
                      <Download className="h-4 w-4" />
                      <span>{t.hero.ctaDownload}</span>
                    </Button>
                  </a>

                  <Button
                    variant="tactile"
                    size="lg"
                    radiusPx={12}
                    onClick={() => setSummonOpen(true)}
                    className="flex-1 sm:flex-none"
                  >
                    <Command className="h-4 w-4 text-[var(--accent-primary)]" />
                    <span>{t.hero.ctaTry}</span>
                  </Button>

                  <CopyButton
                    value="git clone https://github.com/Zyz-o/Aplo.git"
                    label={t.hero.ctaCopyClone}
                    copiedLabel={t.hero.copied}
                    leadingIcon={<Terminal className="h-4 w-4 text-[var(--accent-primary)]" />}
                    variant="tactile"
                    size="lg"
                    radiusPx={12}
                    className="flex-1 sm:flex-none font-mono"
                  />
                </div>

                {/* Concentric 4-Tile Hardware Telemetry Readout (R=20 / p=8 -> inner R=12) */}
                <Surface radius={20} paddingStep={2} variant="recessed">
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-2">
                    {[
                      { label: t.hero.specVersion, value: "v3.17.4" },
                      { label: t.hero.specArch, value: "arm64" },
                      { label: t.hero.specTelemetry, value: t.hero.telemetryValue },
                      { label: t.hero.specLicense, value: "GPL-3.0" },
                    ].map((spec) => (
                      <Surface
                        key={spec.label}
                        paddingStep={3}
                        variant="card"
                        inspectable={false}
                        className="space-y-1 shadow-none"
                      >
                        <div className="text-[11px] font-medium text-[var(--fg-muted)]">
                          {spec.label}
                        </div>
                        <div className="font-mono text-sm font-bold tabular-nums text-[var(--fg-primary)]">
                          {spec.value}
                        </div>
                      </Surface>
                    ))}
                  </div>
                </Surface>

                <p className="text-xs leading-relaxed text-[var(--fg-muted)]">
                  {t.hero.instrumentHint}
                </p>
              </div>

              {/* Right Column: Embedded Live Playable Aplo Spatial Instrument */}
              <div className="lg:col-span-7">
                <LauncherInstrument />
              </div>
            </div>
          </div>
        </section>

        {/* Interactive 4-Lab Engineering Workbench */}
        <WorkbenchLabs />

        {/* Physical Keyboard + Touch 3D Keycap Deck */}
        <KeycapMatrix />

        {/* Prebuilt + Source Build Blueprint */}
        <InstallBlueprint />
      </main>

      <Footer />
      <MobileDock onSummon={() => setSummonOpen(true)} />
      <SummonModal open={summonOpen} onOpenChange={setSummonOpen} />
    </div>
  );
}

export function App() {
  return (
    <ThemeProvider>
      <I18nProvider>
        <TooltipProvider>
          <AploLandingContent />
        </TooltipProvider>
      </I18nProvider>
    </ThemeProvider>
  );
}
export default App;
