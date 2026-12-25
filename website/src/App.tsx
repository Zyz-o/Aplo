import { useCallback, useEffect, useState } from "react";
import { I18nProvider, useI18n } from "@/i18n/context";
import { ThemeProvider } from "@/theme/context";
import { TooltipProvider } from "@/components/ui";
import { SquircleClipDefs } from "@/components/aplo/app-glyph";
import { HeroGlobe } from "@/components/aplo/hero-globe";
import { LiveDemoSection } from "@/components/aplo/live-demo-section";
import { SpatialWorkbench } from "@/components/aplo/spatial-workbench";
import { KeycapMatrix } from "@/components/aplo/keycap-matrix";
import { InstallBlueprint } from "@/components/aplo/install-blueprint";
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
        {/* Taste-Skill Opening: 3-Second Copy Stack + Frameless 3D Rotating Obsidian App Globe */}
        <HeroGlobe onSummon={openSummon} />

        {/* First Scroll: Live Playable Launcher (Pinyin, Math, /Commands, Folders, Quick Look) */}
        <LiveDemoSection />

        {/* Independent Dual-Layout Morph, 50-Step Drag Ripple & Offline Privacy Facts */}
        <SpatialWorkbench />

        {/* Tactile 3D Keycap Console */}
        <KeycapMatrix onSummon={() => openSummon("")} />

        {/* Release Download & Local Build Terminal */}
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
