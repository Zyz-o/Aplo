import { useCallback, useEffect, useState } from "react";
import { I18nProvider, useI18n } from "@/i18n/context";
import { ThemeProvider } from "@/theme/context";
import { TooltipProvider } from "@/components/ui";
import { SquircleClipDefs } from "@/components/aplo/app-glyph";
import { HeroStage } from "@/components/aplo/hero-stage";
import { TryPanel } from "@/components/aplo/try-panel";
import { ScenarioStack } from "@/components/aplo/scenario-stack";
import { KeycapMatrix } from "@/components/aplo/keycap-matrix";
import { InstallBlueprint } from "@/components/aplo/install-blueprint";
import { FaqSection } from "@/components/aplo/faq-section";
import { SummonModal } from "@/components/aplo/summon-modal";
import { TopRail } from "@/components/layout/top-rail";
import { MobileDock } from "@/components/layout/mobile-dock";
import { Footer } from "@/components/layout/footer";

function AploExperience() {
  const { t } = useI18n();
  const [summonOpen, setSummonOpen] = useState(false);
  const [summonQuery, setSummonQuery] = useState("");

  const openSummon = useCallback((initialQuery = "") => {
    setSummonQuery(initialQuery);
    setSummonOpen(true);
  }, []);

  // Global keyboard shortcut: Cmd+K or Ctrl+Option+Space toggles the live Aplo overlay
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        (e.metaKey && e.key.toLowerCase() === "k") ||
        (e.ctrlKey && e.altKey && e.code === "Space")
      ) {
        e.preventDefault();
        setSummonOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <div className="min-h-dvh bg-[var(--bg-canvas)] pb-mobile-dock">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-[10px] focus:bg-[var(--accent-primary)] focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-[var(--fg-on-accent)] focus:shadow-[var(--shadow-elevated)]"
      >
        {t.nav.skipToMain}
      </a>
      <SquircleClipDefs />
      <TopRail onSummon={() => openSummon("")} />

      <main id="main-content" tabIndex={-1} className="focus:outline-none">
        {/* Centered Hero + Monumental macOS Showcase Stage (3D Globe + Floating Story Card + 4-Tab Switcher) */}
        <HeroStage onSummon={openSummon} />

        {/* Single-Layer Live Search, Math & Safe Slash Proof Card */}
        <TryPanel onSummon={openSummon} />

        {/* Three Calm Single-Layer Everyday Scenarios */}
        <ScenarioStack />

        {/* De-Boxed Tactile Keyboard Strip */}
        <KeycapMatrix onSummon={() => openSummon("")} />

        {/* Conversion Monolith & Local Build Script */}
        <InstallBlueprint />

        {/* Minimal Single-Column Hairline FAQ */}
        <FaqSection />
      </main>

      <Footer />
      <MobileDock onSummon={() => openSummon("")} />
      <SummonModal
        open={summonOpen}
        onOpenChange={setSummonOpen}
        initialQuery={summonQuery}
      />
    </div>
  );
}

export function App() {
  return (
    <ThemeProvider>
      <I18nProvider>
        <TooltipProvider>
          <AploExperience />
        </TooltipProvider>
      </I18nProvider>
    </ThemeProvider>
  );
}
export default App;
