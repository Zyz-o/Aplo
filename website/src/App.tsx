import { useCallback, useEffect, useState } from "react";
import { I18nProvider } from "@/i18n/context";
import { ThemeProvider } from "@/theme/context";
import { TooltipProvider } from "@/components/ui";
import { SquircleClipDefs } from "@/components/aplo/app-glyph";
import { DesktopHero } from "@/components/aplo/desktop-hero";
import { ObjectsSpread } from "@/components/aplo/objects-spread";
import { LiquidStage } from "@/components/aplo/liquid-stage";
import { KeycapMatrix } from "@/components/aplo/keycap-matrix";
import { InstallBlueprint } from "@/components/aplo/install-blueprint";
import { SummonModal } from "@/components/aplo/summon-modal";
import { TopRail } from "@/components/layout/top-rail";
import { MobileDock } from "@/components/layout/mobile-dock";
import { Footer } from "@/components/layout/footer";

function AploExperience() {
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
      <SquircleClipDefs />
      <TopRail onSummon={() => openSummon("")} />

      <main>
        {/* Full-Viewport Zero-Slogan Interactive Desktop Stage */}
        <DesktopHero onSummon={openSummon} />

        {/* Asymmetric 4-Object Interactive Spread */}
        <ObjectsSpread />

        {/* Interactive Multi-Layer Liquid Glass Showcase */}
        <LiquidStage />

        {/* Minimal Tactile Keyboard Chord Strip */}
        <KeycapMatrix onSummon={() => openSummon("")} />

        {/* Clean Install & Build Strip */}
        <InstallBlueprint />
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
