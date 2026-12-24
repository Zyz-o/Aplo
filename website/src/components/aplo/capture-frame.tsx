import { useState } from "react";
import { Expand } from "lucide-react";
import { useI18n } from "@/i18n/context";
import { Button, ResponsiveOverlay, Surface } from "@/components/ui";

export function CaptureFrame() {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);

  return (
    <section id="gallery" className="scroll-mt-20 py-8 sm:py-12">
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
        <Surface radius={28} paddingStep={3} variant="card" className="shadow-[var(--shadow-elevated)]">
          <button
            type="button"
            onClick={() => setOpen(true)}
            data-continuous-corner="true"
            className="group relative block w-full overflow-hidden rounded-[16px] border border-[var(--border-subtle)] bg-neutral-900 aspect-[1920/1320] text-left"
          >
            <img
              src="assets/launcher.png"
              width={1920}
              height={1320}
              loading="lazy"
              alt={t.gallery.caption}
              className="h-full w-full object-cover transition-transform duration-[420ms] ease-[var(--ease-move)] group-hover:scale-[1.012]"
            />
          </button>

          <div className="flex flex-wrap items-center justify-between gap-2 px-2 pt-3 pb-1">
            <span className="font-mono text-xs text-[var(--fg-secondary)]">
              {t.gallery.caption}
            </span>
            <Button variant="tactile" size="xs" radiusPx={8} onClick={() => setOpen(true)}>
              <Expand className="h-3 w-3" />
              <span>{t.gallery.zoom}</span>
            </Button>
          </div>
        </Surface>
      </div>

      <ResponsiveOverlay
        open={open}
        onOpenChange={setOpen}
        title="Aplo v3.17.4"
        description={t.gallery.caption}
        closeLabel={t.nav.close}
        desktopClassName="max-w-5xl"
      >
        <div
          data-continuous-corner="true"
          className="overflow-hidden rounded-[12px] border border-[var(--border-subtle)] aspect-[1920/1320]"
        >
          <img
            src="assets/launcher.png"
            width={1920}
            height={1320}
            alt={t.gallery.caption}
            className="h-full w-full object-cover"
          />
        </div>
      </ResponsiveOverlay>
    </section>
  );
}
