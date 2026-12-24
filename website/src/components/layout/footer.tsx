import { useI18n } from "@/i18n/context";

export function Footer() {
  const { t } = useI18n();

  return (
    <footer className="border-t border-[var(--border-subtle)] py-10">
      <div className="mx-auto flex max-w-[1200px] flex-col justify-between gap-4 px-4 sm:px-6 md:flex-row md:items-center">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2.5">
            <img
              src="assets/favicon.png"
              width={20}
              height={20}
              alt=""
              className="aplo-squircle-clip h-5 w-5"
            />
            <span className="text-sm font-bold text-[var(--fg-primary)]">Aplo</span>
            <span className="text-xs text-[var(--fg-secondary)]">{t.footer.tagline}</span>
          </div>
          <p className="font-mono text-[11px] text-[var(--fg-muted)]">
            {t.footer.designTokensNote}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-[var(--fg-secondary)]">
          <a
            href="https://github.com/Zyz-o/Aplo"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-[var(--accent-primary)] transition-colors"
          >
            GitHub
          </a>
          <a
            href="https://github.com/Zyz-o/Aplo/releases"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-[var(--accent-primary)] transition-colors"
          >
            Releases
          </a>
          <a
            href="https://github.com/Zyz-o/Aplo/blob/main/CHANGELOG.md"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-[var(--accent-primary)] transition-colors"
          >
            {t.footer.changelog}
          </a>
          <a
            href="https://github.com/Zyz-o/Aplo/blob/main/LICENSE"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-[var(--accent-primary)] transition-colors"
          >
            {t.footer.license}
          </a>
          <a
            href="https://github.com/Zyz-o/Aplo/blob/main/THIRD_PARTY_NOTICES.md"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-[var(--accent-primary)] transition-colors"
          >
            {t.footer.credits}
          </a>
        </div>
      </div>
    </footer>
  );
}
