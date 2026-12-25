import { useCallback, useEffect, useState } from "react";
import { I18nProvider } from "@/i18n/context";
import { ThemeProvider } from "@/theme/context";
import { TooltipProvider } from "@/components/ui";
import { SquircleClipDefs } from "@/components/aplo/app-glyph";
import { OrbitalGlobe } from "@/components/aplo/orbital-globe";
import { SpatialWorkbench } from "@/components/aplo/spatial-workbench";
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
        {/* Flagship Textured-Black 3D Rotating Orbital App Globe */}
        <OrbitalGlobe onSummon={openSummon} />

        {/* Interactive Dual-Layout Morph, 50-Step Drag Ripple & Privacy Spec */}
        <SpatialWorkbench />

        {/* Tactile 3D Keycap Console */}
        <KeycapMatrix onSummon={() => openSummon("")} />

        {/* Obsidian Release & Build Terminal */}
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
