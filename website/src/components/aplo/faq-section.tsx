import { useI18n } from "@/i18n/context";
import { GITHUB_REPO_URL } from "@/lib/constants";
import { Accordion } from "@/components/ui";

/**
 * MemoDock-style Minimal Editorial FAQ:
 * Single reading column (max-w-780px), pure 1px hairline separators, zero card borders.
 */
export function FaqSection() {
  const { t } = useI18n();

  return (
    <section id="faq" className="scroll-mt-20 py-16 sm:py-24">
      <div className="mx-auto max-w-[780px] px-4 sm:px-6">
        <h2 className="text-center text-[28px] font-bold tracking-[-0.035em] text-[var(--fg-primary)] sm:text-[36px]">
          {t.faq.heading}
        </h2>

        <div className="mt-10">
          <Accordion
            defaultValue={["q1"]}
            items={[
              { value: "q1", title: t.objects.receiptAcc1Q, content: t.objects.receiptAcc1A },
              { value: "q2", title: t.objects.receiptAcc2Q, content: t.objects.receiptAcc2A },
              { value: "q3", title: t.objects.receiptAcc3Q, content: t.objects.receiptAcc3A },
              { value: "q4", title: t.install.signingTitle, content: t.install.signingBody },
            ]}
          />
        </div>

        <div className="mt-8 text-center">
          <a
            href={`${GITHUB_REPO_URL}/issues`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm font-medium text-[var(--fg-secondary)] underline underline-offset-4 hover:text-[var(--fg-primary)] transition-colors"
          >
            {t.faq.moreLink}
          </a>
        </div>
      </div>
    </section>
  );
}
