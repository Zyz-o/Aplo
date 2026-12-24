import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Expand,
  Layers,
  MoveHorizontal,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Undo2,
} from "lucide-react";
import { useI18n } from "@/i18n/context";
import { flattenApps, LAUNCHER_ENTRIES, type MockApp } from "@/lib/apps-data";
import { computeDragRipplePx } from "@/tokens";
import { cn } from "@/lib/utils";
import {
  Accordion,
  Badge,
  Button,
  ResponsiveOverlay,
  Select,
  Slider,
  Surface,
  Tabs,
  TabsList,
  TabsPanel,
  TabsTrigger,
} from "@/components/ui";
import { AppGlyph } from "./app-glyph";

interface ModeProfile {
  columns: number;
  iconScale: number;
  blurPx: number;
  scrollMode: "continuous" | "paged";
}

const INITIAL_RACK = flattenApps(LAUNCHER_ENTRIES).slice(0, 6);

export function WorkbenchLabs() {
  const { locale, t } = useI18n();

  // Lab 1: Dual-Space Independent Profiles
  const [profileMode, setProfileMode] = useState<"compact" | "full">("compact");
  const [profiles, setProfiles] = useState<Record<"compact" | "full", ModeProfile>>({
    compact: { columns: 4, iconScale: 100, blurPx: 18, scrollMode: "continuous" },
    full: { columns: 6, iconScale: 112, blurPx: 26, scrollMode: "paged" },
  });
  const activeProfile = profiles[profileMode];
  const updateProfile = (patch: Partial<ModeProfile>) => {
    setProfiles((prev) => ({
      ...prev,
      [profileMode]: { ...prev[profileMode], ...patch },
    }));
  };

  // Lab 2: Drag-Ripple Sandbox + 50-Step Undo
  const [rack, setRack] = useState<MockApp[]>(INITIAL_RACK);
  const [rackHistory, setRackHistory] = useState<MockApp[][]>([]);
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [overIdx, setOverIdx] = useState<number | null>(null);

  const moveTile = (from: number, to: number) => {
    if (to < 0 || to >= rack.length || from === to) return;
    const next = [...rack];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    setRackHistory((h) => [...h.slice(-49), rack]);
    setRack(next);
  };

  const undoRack = () => {
    if (rackHistory.length === 0) return;
    const prev = rackHistory[rackHistory.length - 1];
    setRackHistory((h) => h.slice(0, -1));
    setRack(prev);
  };

  // Lab 4: Full-Resolution Real Capture Lightbox
  const [zoomOpen, setZoomOpen] = useState(false);

  return (
    <section id="labs" className="scroll-mt-20 py-16 sm:py-20">
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
        {/* Section Editorial Heading */}
        <div className="mb-8 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl space-y-2">
            <Badge variant="accent" size="md">
              {t.labs.eyebrow}
            </Badge>
            <h2 className="text-2xl font-bold tracking-tight text-[var(--fg-primary)] sm:text-4xl">
              {t.labs.title}
            </h2>
            <p className="text-sm text-[var(--fg-secondary)] sm:text-base">
              {t.labs.subtitle}
            </p>
          </div>
        </div>

        {/* Outer Concentric Workbench Frame: R = 28px, p = 16px (step 4) -> inner R = 12px */}
        <Surface radius={28} paddingStep={4} variant="card">
          <Tabs defaultValue="morph">
            <TabsList className="w-full sm:w-auto">
              <TabsTrigger value="morph">
                <Layers className="h-3.5 w-3.5" />
                <span>{t.labs.tabMorph}</span>
              </TabsTrigger>
              <TabsTrigger value="drag">
                <MoveHorizontal className="h-3.5 w-3.5" />
                <span>{t.labs.tabDrag}</span>
              </TabsTrigger>
              <TabsTrigger value="privacy">
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>{t.labs.tabPrivacy}</span>
              </TabsTrigger>
              <TabsTrigger value="real">
                <Sparkles className="h-3.5 w-3.5" />
                <span>{t.labs.tabReal}</span>
              </TabsTrigger>
            </TabsList>

            {/* LAB 1: Dual-Space Morph Chamber */}
            <TabsPanel value="morph">
              <div className="grid gap-4 lg:grid-cols-12">
                {/* Controls Panel */}
                <Surface
                  paddingStep={4}
                  variant="recessed"
                  className="flex flex-col gap-4 lg:col-span-5"
                >
                  <div className="space-y-1">
                    <h3 className="text-base font-bold text-[var(--fg-primary)]">
                      {t.labs.morph.title}
                    </h3>
                    <p className="text-xs leading-relaxed text-[var(--fg-secondary)]">
                      {t.labs.morph.desc}
                    </p>
                  </div>

                  {/* Independent Profile Switcher */}
                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      variant={profileMode === "compact" ? "accent" : "tactile"}
                      size="sm"
                      radiusPx={8}
                      onClick={() => setProfileMode("compact")}
                    >
                      {t.labs.morph.profileCompact}
                    </Button>
                    <Button
                      variant={profileMode === "full" ? "accent" : "tactile"}
                      size="sm"
                      radiusPx={8}
                      onClick={() => setProfileMode("full")}
                    >
                      {t.labs.morph.profileFull}
                    </Button>
                  </div>

                  <div className="space-y-3">
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-xs font-medium">
                        <span className="text-[var(--fg-secondary)]">{t.labs.morph.columns}</span>
                        <span className="font-mono font-bold tabular-nums text-[var(--fg-primary)]">
                          {activeProfile.columns} {t.labs.morph.densityUnit}
                        </span>
                      </div>
                      <Slider
                        value={activeProfile.columns}
                        onValueChange={(columns) => updateProfile({ columns })}
                        min={3}
                        max={7}
                        step={1}
                        ariaLabel={t.labs.morph.columns}
                      />
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-xs font-medium">
                        <span className="text-[var(--fg-secondary)]">{t.labs.morph.iconScale}</span>
                        <span className="font-mono font-bold tabular-nums text-[var(--fg-primary)]">
                          {activeProfile.iconScale}%
                        </span>
                      </div>
                      <Slider
                        value={activeProfile.iconScale}
                        onValueChange={(iconScale) => updateProfile({ iconScale })}
                        min={80}
                        max={125}
                        step={5}
                        ariaLabel={t.labs.morph.iconScale}
                      />
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-xs font-medium">
                        <span className="text-[var(--fg-secondary)]">{t.labs.morph.blurLevel}</span>
                        <span className="font-mono font-bold tabular-nums text-[var(--fg-primary)]">
                          {activeProfile.blurPx}px
                        </span>
                      </div>
                      <Slider
                        value={activeProfile.blurPx}
                        onValueChange={(blurPx) => updateProfile({ blurPx })}
                        min={4}
                        max={32}
                        step={2}
                        ariaLabel={t.labs.morph.blurLevel}
                      />
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="text-xs font-medium text-[var(--fg-secondary)]">
                        {t.labs.morph.scrollMode}
                      </span>
                      <Select
                        value={activeProfile.scrollMode}
                        onValueChange={(scrollMode) => updateProfile({ scrollMode })}
                        ariaLabel={t.labs.morph.scrollMode}
                        options={[
                          { value: "continuous", label: t.labs.morph.scrollContinuous },
                          { value: "paged", label: t.labs.morph.scrollPaged },
                        ]}
                      />
                    </div>
                  </div>

                  <p className="mt-auto rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--fg-secondary)]">
                    {t.labs.morph.autoFollow}
                  </p>
                </Surface>

                {/* Live Spatial Preview Chamber */}
                <div
                  data-continuous-corner="true"
                  className="relative flex min-h-[320px] items-center justify-center overflow-hidden rounded-[12px] border border-[var(--border-subtle)] p-4 lg:col-span-7"
                  style={{
                    background:
                      "radial-gradient(circle at 20% 20%, color-mix(in oklch, var(--accent-primary) 24%, transparent), transparent 55%), radial-gradient(circle at 82% 80%, color-mix(in oklch, var(--accent-secondary) 26%, transparent), transparent 55%), var(--bg-recessed)",
                  }}
                >
                  <div
                    data-continuous-corner="true"
                    style={{
                      backdropFilter: `blur(${activeProfile.blurPx}px) saturate(165%)`,
                      WebkitBackdropFilter: `blur(${activeProfile.blurPx}px) saturate(165%)`,
                    }}
                    className={cn(
                      "flex flex-col justify-between border border-[var(--border-strong)] bg-[var(--bg-glass-strong)] shadow-[var(--shadow-elevated)] transition-all duration-[300ms] ease-[var(--ease-move)]",
                      profileMode === "full"
                        ? "h-full w-full rounded-[12px] p-4"
                        : "w-full max-w-[380px] rounded-[20px] p-4"
                    )}
                  >
                    <div className="mb-3 flex items-center justify-between text-[11px] font-mono text-[var(--fg-secondary)] tabular-nums">
                      <span>
                        {profileMode === "full" ? "FULL_SCREEN" : "COMPACT_PANEL"}
                      </span>
                      <span>
                        {activeProfile.columns}× · {activeProfile.iconScale}% ·{" "}
                        {activeProfile.scrollMode}
                      </span>
                    </div>

                    <div
                      className="grid gap-3 py-2"
                      style={{
                        gridTemplateColumns: `repeat(${activeProfile.columns}, minmax(0, 1fr))`,
                      }}
                    >
                      {flattenApps(LAUNCHER_ENTRIES)
                        .slice(0, Math.min(12, activeProfile.columns * 2))
                        .map((app) => (
                          <div
                            key={app.id}
                            className="flex flex-col items-center gap-1.5 transition-transform duration-[200ms] ease-[var(--ease-move)]"
                            style={{ transform: `scale(${activeProfile.iconScale / 100})` }}
                          >
                            <AppGlyph app={app} size="sm" />
                            <span className="max-w-full truncate text-[10px] font-medium text-[var(--fg-primary)]">
                              {locale === "zh" ? app.zh : app.en}
                            </span>
                          </div>
                        ))}
                    </div>

                    <div className="mt-3 flex items-center justify-center gap-1.5">
                      {activeProfile.scrollMode === "paged" ? (
                        <>
                          <span className="h-1.5 w-4 rounded-full bg-[var(--accent-primary)]" />
                          <span className="h-1.5 w-1.5 rounded-full bg-[var(--border-strong)]" />
                          <span className="h-1.5 w-1.5 rounded-full bg-[var(--border-strong)]" />
                        </>
                      ) : (
                        <span className="h-1.5 w-20 rounded-full bg-[var(--accent-primary)]/70" />
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </TabsPanel>

            {/* LAB 2: Drag Ripple & 50-Step Undo Sandbox */}
            <TabsPanel value="drag">
              <Surface paddingStep={4} variant="recessed" className="space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="max-w-2xl space-y-1">
                    <h3 className="text-base font-bold text-[var(--fg-primary)]">
                      {t.labs.drag.title}
                    </h3>
                    <p className="text-xs leading-relaxed text-[var(--fg-secondary)]">
                      {t.labs.drag.desc}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="neutral" size="md">
                      {t.labs.drag.historyDepth}: {rackHistory.length} / 50
                    </Badge>
                    <Button
                      variant="tactile"
                      size="sm"
                      radiusPx={8}
                      disabled={rackHistory.length === 0}
                      onClick={undoRack}
                    >
                      <Undo2 className="h-3.5 w-3.5" />
                      <span>{t.instrument.undo}</span>
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      radiusPx={8}
                      onClick={() => {
                        setRack(INITIAL_RACK);
                        setRackHistory([]);
                      }}
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>{t.labs.drag.resetOrder}</span>
                    </Button>
                  </div>
                </div>

                <p className="text-xs font-medium text-[var(--fg-muted)]">
                  {t.labs.drag.dragPrompt}
                </p>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                  {rack.map((app, i) => {
                    let offset = 0;
                    if (dragIdx !== null && overIdx !== null && i !== dragIdx) {
                      const dist = Math.abs(i - overIdx);
                      const dir = i >= overIdx ? 1 : -1;
                      offset = dir * computeDragRipplePx(dist === 0 ? 1 : dist + 1);
                    }
                    return (
                      <div
                        key={app.id}
                        draggable
                        onDragStart={() => setDragIdx(i)}
                        onDragOver={(e) => {
                          e.preventDefault();
                          if (overIdx !== i) setOverIdx(i);
                        }}
                        onDrop={(e) => {
                          e.preventDefault();
                          if (dragIdx !== null) moveTile(dragIdx, i);
                          setDragIdx(null);
                          setOverIdx(null);
                        }}
                        onDragEnd={() => {
                          setDragIdx(null);
                          setOverIdx(null);
                        }}
                        data-continuous-corner="true"
                        style={{
                          transform: offset
                            ? `translateX(${offset}px)`
                            : dragIdx === i
                              ? "scale(0.92)"
                              : undefined,
                        }}
                        className={cn(
                          "flex flex-col items-center gap-2 rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 cursor-grab active:cursor-grabbing",
                          "transition-[transform,opacity,border-color] duration-[220ms] ease-[var(--ease-spring)]",
                          dragIdx === i && "opacity-45 border-dashed border-[var(--accent-primary)]",
                          overIdx === i &&
                            dragIdx !== null &&
                            dragIdx !== i &&
                            "border-[var(--accent-primary)] ring-2 ring-[var(--accent-soft)]"
                        )}
                      >
                        <span className="self-start font-mono text-[10px] font-bold text-[var(--fg-muted)] tabular-nums">
                          0{i + 1}
                        </span>
                        <AppGlyph app={app} size="md" />
                        <span className="truncate text-xs font-semibold text-[var(--fg-primary)]">
                          {locale === "zh" ? app.zh : app.en}
                        </span>
                        {/* Touch-friendly reorder controls for mobile/tablet */}
                        <div className="flex items-center gap-1 pt-1">
                          <Button
                            variant="subtle"
                            size="xs"
                            radiusPx={6}
                            disabled={i === 0}
                            onClick={() => moveTile(i, i - 1)}
                            aria-label={t.labs.drag.moveLeft}
                          >
                            <ArrowLeft className="h-3 w-3" />
                          </Button>
                          <Button
                            variant="subtle"
                            size="xs"
                            radiusPx={6}
                            disabled={i === rack.length - 1}
                            onClick={() => moveTile(i, i + 1)}
                            aria-label={t.labs.drag.moveRight}
                          >
                            <ArrowRight className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </Surface>
            </TabsPanel>

            {/* LAB 3: Zero-Telemetry Privacy X-Ray */}
            <TabsPanel value="privacy">
              <div className="grid gap-4 lg:grid-cols-12">
                <div className="grid grid-cols-2 gap-3 lg:col-span-5">
                  {[
                    { value: "0", label: t.labs.privacy.metricDaemons, accent: true },
                    { value: "0", label: t.labs.privacy.metricPermissions, accent: true },
                    { value: "20", label: t.labs.privacy.metricBackups, accent: false },
                    { value: "0", label: t.labs.privacy.metricOffline, accent: true },
                  ].map((stat) => (
                    <Surface
                      key={stat.label}
                      paddingStep={4}
                      variant="recessed"
                      className="flex flex-col justify-between gap-2"
                    >
                      <span
                        className={cn(
                          "font-mono text-3xl font-bold tabular-nums",
                          stat.accent
                            ? "text-[var(--accent-emerald)]"
                            : "text-[var(--accent-primary)]"
                        )}
                      >
                        {stat.value}
                      </span>
                      <span className="text-xs font-medium text-[var(--fg-secondary)]">
                        {stat.label}
                      </span>
                    </Surface>
                  ))}
                </div>

                <div className="space-y-3 lg:col-span-7">
                  <div className="space-y-1">
                    <h3 className="text-base font-bold text-[var(--fg-primary)]">
                      {t.labs.privacy.title}
                    </h3>
                    <p className="text-xs text-[var(--fg-secondary)]">{t.labs.privacy.desc}</p>
                  </div>

                  <Accordion
                    defaultValue={["offline"]}
                    items={[
                      {
                        value: "offline",
                        title: t.labs.privacy.acc1Title,
                        content: t.labs.privacy.acc1Body,
                      },
                      {
                        value: "guards",
                        title: t.labs.privacy.acc2Title,
                        content: t.labs.privacy.acc2Body,
                      },
                      {
                        value: "migrate",
                        title: t.labs.privacy.acc3Title,
                        content: t.labs.privacy.acc3Body,
                      },
                    ]}
                  />
                </div>
              </div>
            </TabsPanel>

            {/* LAB 4: Real macOS Capture */}
            <TabsPanel value="real">
              <div className="grid items-center gap-4 lg:grid-cols-12">
                <div className="space-y-3 lg:col-span-4">
                  <h3 className="text-base font-bold text-[var(--fg-primary)]">
                    {t.labs.real.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-[var(--fg-secondary)]">
                    {t.labs.real.desc}
                  </p>
                  <Button
                    variant="tactile"
                    size="md"
                    radiusPx={10}
                    onClick={() => setZoomOpen(true)}
                  >
                    <Expand className="h-4 w-4" />
                    <span>{t.labs.real.zoomBtn}</span>
                  </Button>
                </div>

                <Surface paddingStep={2} variant="recessed" className="lg:col-span-8">
                  <div
                    data-continuous-corner="true"
                    className="overflow-hidden rounded-[8px] border border-[var(--border-subtle)] bg-neutral-900 aspect-[1920/1320]"
                  >
                    <img
                      src="assets/launcher.png"
                      width={1920}
                      height={1320}
                      loading="lazy"
                      alt={t.labs.real.caption}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <p className="mt-2 px-1 font-mono text-[11px] text-[var(--fg-muted)]">
                    {t.labs.real.caption}
                  </p>
                </Surface>
              </div>
            </TabsPanel>
          </Tabs>
        </Surface>
      </div>

      {/* Full-Resolution Screenshot Lightbox (Responsive Dialog / Mobile Sheet) */}
      <ResponsiveOverlay
        open={zoomOpen}
        onOpenChange={setZoomOpen}
        title={t.labs.real.title}
        description={t.labs.real.caption}
        closeLabel={t.nav.close}
        desktopClassName="max-w-4xl"
      >
        <div
          data-continuous-corner="true"
          className="overflow-hidden rounded-[12px] border border-[var(--border-subtle)] aspect-[1920/1320]"
        >
          <img
            src="assets/launcher.png"
            width={1920}
            height={1320}
            alt={t.labs.real.caption}
            className="h-full w-full object-cover"
          />
        </div>
      </ResponsiveOverlay>
    </section>
  );
}
