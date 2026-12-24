import { useI18n } from "@/i18n/context";
import { ResponsiveOverlay } from "@/components/ui";
import { LauncherInstrument } from "./launcher-instrument";

export function SummonModal({
  open,
  onOpenChange,
  initialQuery = "",
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialQuery?: string;
}) {
  const { t } = useI18n();

  return (
    <ResponsiveOverlay
      open={open}
      onOpenChange={onOpenChange}
      title={t.instrument.title}
      description="⌃⌥Space · Aplo v3.17.4"
      closeLabel={t.nav.close}
      desktopClassName="max-w-3xl p-4"
    >
      <LauncherInstrument key={initialQuery} initialQuery={initialQuery} compactHeader />
    </ResponsiveOverlay>
  );
}
