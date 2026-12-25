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
    <footer className="border-t border-[var(--border-subtle)] py-8">
      <div className="mx-auto flex max-w-[1240px] flex-col justify-between gap-4 px-4 sm:px-6 md:flex-row md:items-center">
        <div className="flex items-center gap-2.5 text-xs text-[var(--fg-secondary)]">
          <img
            src="assets/favicon.png"
            width={18}
            height={18}
            alt=""
            className="aplo-squircle-clip h-[18px] w-[18px]"
          />
          <span className="font-semibold text-[var(--fg-primary)]">Aplo</span>
          <span>{t.footer.note}</span>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-[var(--fg-secondary)]">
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
