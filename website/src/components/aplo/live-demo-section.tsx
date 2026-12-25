import { useI18n } from "@/i18n/context";
import { LauncherInstrument } from "./launcher-instrument";

/**
 * First-scroll live interactive demonstration section:
 * Per taste-skill ("Software marketing: Show one outcome. Put the live demo, labels and controls together below"),
 * visitors test pinyin search, full-width math, safe /commands, folders, and Quick Look right below the hero.
 */
export function LiveDemoSection() {
  const { t } = useI18n();

  return (
    <section id="demo" className="scroll-mt-20 py-14 sm:py-20">
      <div className="mx-auto max-w-[1240px] space-y-6 px-4 sm:px-6">
        <div className="max-w-[60ch] space-y-2">
          <h2 className="text-2xl font-bold tracking-[-0.03em] text-[var(--fg-primary)] sm:text-3xl">
            {t.demo.heading}
          </h2>
          <p className="text-[16px] leading-relaxed text-[var(--fg-secondary)] sm:text-[17px]">
            {t.demo.lead}
          </p>
        </div>

        <LauncherInstrument />
      </div>
    </section>
  );
}
