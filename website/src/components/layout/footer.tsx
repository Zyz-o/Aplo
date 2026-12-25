import { useI18n } from "@/i18n/context";
import {
  GITHUB_CHANGELOG_URL,
  GITHUB_LICENSE_URL,
  GITHUB_NOTICES_URL,
  GITHUB_RELEASES_URL,
  GITHUB_REPO_URL,
} from "@/lib/constants";

export function Footer() {
  const { t } = useI18n();

  return (
    <footer className="border-t border-[var(--border-subtle)] py-10">
      <div className="mx-auto flex max-w-[1160px] flex-col justify-between gap-4 px-4 sm:px-6 md:flex-row md:items-center">
        <div className="flex items-center gap-2.5 text-sm text-[var(--fg-secondary)]">
          <img
            src="assets/favicon.png"
            width={20}
            height={20}
            alt=""
            className="aplo-squircle-clip h-5 w-5"
          />
          <span className="font-semibold text-[var(--fg-primary)]">Aplo</span>
          <span className="text-xs text-[var(--fg-muted)]">{t.footer.note}</span>
        </div>

        <div className="flex flex-wrap items-center gap-6 text-sm text-[var(--fg-secondary)]">
          <a
            href={GITHUB_REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-[var(--fg-primary)] transition-colors"
          >
            GitHub
          </a>
          <a
            href={GITHUB_RELEASES_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-[var(--fg-primary)] transition-colors"
          >
            Releases
          </a>
          <a
            href={GITHUB_CHANGELOG_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-[var(--fg-primary)] transition-colors"
          >
            {t.footer.changelog}
          </a>
          <a
            href={GITHUB_LICENSE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-[var(--fg-primary)] transition-colors"
          >
            {t.footer.license}
          </a>
          <a
            href={GITHUB_NOTICES_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-[var(--fg-primary)] transition-colors"
          >
            {t.footer.credits}
          </a>
        </div>
      </div>
    </footer>
  );
}
