import { useEffect, useRef, useState } from "react";
import type { JSX } from "react";
import {
  APP_VERSION,
  GITHUB_CHANGELOG_URL,
  GITHUB_LICENSE_URL,
  GITHUB_NOTICES_URL,
  GITHUB_RELEASES_URL,
  GITHUB_REPO_URL,
} from "@/lib/constants";

const BUILD_COMMANDS = `git clone https://github.com/Zyz-o/Aplo.git
cd Aplo
zsh test.sh
zsh build.sh`;

const TRANSPARENCY_ROWS: ReadonlyArray<{ readonly label: string; readonly value: string }> = [
  {
    label: "支持环境",
    value: "Apple Silicon (arm64) · macOS 13 或更新版本",
  },
  {
    label: "开源协议",
    value: "GNU GPL-3.0，发行包附完整对应源码",
  },
  {
    label: "签名说明",
    value: "本机临时签名（未经过 Apple 公证），可随时从源码自行编译",
  },
];

export function TrustInstallFooter(): JSX.Element {
  const [gatekeeperOpen, setGatekeeperOpen] = useState(true);
  const [buildOpen, setBuildOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const handleCopyCommands = () => {
    setCopied(true);
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(BUILD_COMMANDS).catch(() => {
        // ignore clipboard denial
      });
    }
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => {
      setCopied(false);
      copyTimerRef.current = null;
    }, 2200);
  };

  return (
    <footer
      className="relative border-t border-[var(--ink-line)]"
      style={{
        background:
          "linear-gradient(to bottom, transparent 0%, var(--ink-surface-bg, var(--ink-pill-bg)) 28%)",
      }}
    >
      <div className="mx-auto w-full max-w-[1360px] px-6 pt-16 pb-10 sm:px-11 sm:pt-24 sm:pb-14">
        <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-12 lg:gap-16">
          {/* Left Column: Honesty & Transparency */}
          <div className="flex flex-col gap-6 lg:col-span-6">
            <div>
              <p className="text-[12px] tracking-[0.22em] text-[var(--ink-muted)]">
                安装与透明承诺
              </p>
              <h2 className="mt-3 text-[24px] leading-[1.32] font-medium tracking-[0.03em] text-[var(--ink-fg)] sm:text-[28px]">
                免费下载，代码完全公开
              </h2>
            </div>

            <dl className="divide-y divide-[var(--ink-line)] border-y border-[var(--ink-line)]">
              {TRANSPARENCY_ROWS.map((row) => (
                <div
                  key={row.label}
                  className="grid grid-cols-1 gap-1 py-3.5 sm:grid-cols-[96px_minmax(0,1fr)] sm:items-baseline sm:gap-4"
                >
                  <dt className="text-[12px] tracking-[0.08em] text-[var(--ink-muted)]">
                    {row.label}
                  </dt>
                  <dd className="text-[13px] leading-[1.68] text-[var(--ink-secondary)]">
                    {row.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          {/* Right Column: Download CTAs & Expandable Guides */}
          <div className="flex flex-col gap-6 lg:col-span-6">
            <div className="flex flex-wrap items-center gap-3">
              <a
                href={GITHUB_RELEASES_URL}
                target="_blank"
                rel="noreferrer"
                className="ink-action-btn inline-flex items-center gap-2.5 rounded-full px-6 py-2.5 text-[13px] font-medium tracking-[0.08em]"
              >
                <span>下载 Mac 版</span>
                <svg
                  width="12"
                  height="12"
                  viewBox="0 0 12 12"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M6 2v6.25M3.25 5.75 6 8.5l2.75-2.75M2.25 10.25h7.5"
                    stroke="currentColor"
                    strokeWidth="1.25"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </a>

              <a
                href={GITHUB_REPO_URL}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--ink-line)] px-5 py-2.5 text-[12.5px] tracking-[0.06em] text-[var(--ink-fg)] transition-colors hover:border-[var(--ink-line-strong)]"
              >
                <span>GitHub 源码</span>
                <svg
                  width="11"
                  height="11"
                  viewBox="0 0 12 12"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M3.5 8.5 8.5 3.5M4.5 3.5h4v4"
                    stroke="currentColor"
                    strokeWidth="1.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </a>
            </div>

            {/* Minimal Hairline Accordions (first-launch steps open by default) */}
            <div className="divide-y divide-[var(--ink-line)] border-y border-[var(--ink-line)]">
              {/* Accordion 1: Gatekeeper / First Launch */}
              <div>
                <button
                  type="button"
                  aria-expanded={gatekeeperOpen}
                  onClick={() => setGatekeeperOpen((prev) => !prev)}
                  className="flex w-full items-center justify-between gap-4 py-3.5 text-left text-[13px] font-medium text-[var(--ink-fg)] transition-colors hover:text-[var(--ink-secondary)]"
                >
                  <span>首次打开若被 macOS 拦截怎么办？</span>
                  <svg
                    width="12"
                    height="12"
                    viewBox="0 0 12 12"
                    fill="none"
                    aria-hidden="true"
                    className={`shrink-0 text-[var(--ink-muted)] transition-transform duration-200 ${
                      gatekeeperOpen ? "rotate-45" : ""
                    }`}
                  >
                    <path
                      d="M6 2.25v7.5M2.25 6h7.5"
                      stroke="currentColor"
                      strokeWidth="1.2"
                      strokeLinecap="round"
                    />
                  </svg>
                </button>

                <div
                  className="ink-chapter-body"
                  data-open={gatekeeperOpen}
                  aria-hidden={!gatekeeperOpen}
                >
                  <div>
                    <ol className="flex list-decimal flex-col gap-2 pl-5 text-[12.5px] leading-[1.72] text-[var(--ink-secondary)]">
                      <li>解压后把 Aplo 拖进「应用程序」文件夹，双击打开。</li>
                      <li>
                        如果 macOS 提示无法验证，先关闭提示，再打开「系统设置 → 隐私与安全性」，在底部找到
                        Aplo 并点击「仍要打开」。
                      </li>
                    </ol>
                    <p className="pt-2.5 pb-4 text-[12px] leading-[1.72] text-[var(--ink-muted)]">
                      打开前可用发行页附带的{" "}
                      <span style={{ fontFamily: "var(--font-mono)" }}>SHA-256</span>{" "}
                      校验值核对文件，也可以按下方步骤从源码自行编译。
                    </p>
                  </div>
                </div>
              </div>

              {/* Accordion 2: Build from Source */}
              <div>
                <button
                  type="button"
                  aria-expanded={buildOpen}
                  onClick={() => setBuildOpen((prev) => !prev)}
                  className="flex w-full items-center justify-between gap-4 py-3.5 text-left text-[13px] font-medium text-[var(--ink-fg)] transition-colors hover:text-[var(--ink-secondary)]"
                >
                  <span>从源码本地构建（Xcode / Command Line Tools）</span>
                  <svg
                    width="12"
                    height="12"
                    viewBox="0 0 12 12"
                    fill="none"
                    aria-hidden="true"
                    className={`shrink-0 text-[var(--ink-muted)] transition-transform duration-200 ${
                      buildOpen ? "rotate-45" : ""
                    }`}
                  >
                    <path
                      d="M6 2.25v7.5M2.25 6h7.5"
                      stroke="currentColor"
                      strokeWidth="1.2"
                      strokeLinecap="round"
                    />
                  </svg>
                </button>

                <div
                  className="ink-chapter-body"
                  data-open={buildOpen}
                  aria-hidden={!buildOpen}
                >
                  <div>
                    <div className="flex flex-col gap-2.5 pb-4">
                      <div
                        className="relative rounded-xl border border-[var(--ink-line)] p-3.5"
                        style={{
                          backgroundColor: "var(--ink-surface-elevated, var(--ink-tag-bg))",
                        }}
                      >
                        <div className="mb-2 flex items-center justify-between gap-2 border-b border-[var(--ink-line)] pb-2">
                          <span
                            className="text-[12px] tracking-[0.1em] text-[var(--ink-muted)]"
                            style={{ fontFamily: "var(--font-mono)" }}
                          >
                            zsh · arm64
                          </span>
                          <button
                            type="button"
                            tabIndex={buildOpen ? 0 : -1}
                            onClick={handleCopyCommands}
                            className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[12px] tracking-[0.06em] transition-colors"
                            style={{
                              backgroundColor: copied
                                ? "var(--ink-pill-active-bg)"
                                : "transparent",
                              color: copied
                                ? "var(--ink-pill-active-fg)"
                                : "var(--ink-secondary)",
                              borderColor: copied ? "transparent" : "var(--ink-line)",
                            }}
                          >
                            {copied ? (
                              <>
                                <svg
                                  width="10"
                                  height="10"
                                  viewBox="0 0 12 12"
                                  fill="none"
                                  aria-hidden="true"
                                >
                                  <path
                                    d="M2.5 6.4 4.8 8.7 9.5 3.5"
                                    stroke="currentColor"
                                    strokeWidth="1.35"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                  />
                                </svg>
                                <span>已复制</span>
                              </>
                            ) : (
                              <span>复制命令</span>
                            )}
                          </button>
                        </div>

                        <pre
                          className="overflow-x-auto text-[12px] leading-[1.7] text-[var(--ink-fg)]"
                          style={{ fontFamily: "var(--font-mono)" }}
                        >
                          <code>{BUILD_COMMANDS}</code>
                        </pre>
                      </div>

                      <p className="text-[12px] leading-relaxed text-[var(--ink-muted)]">
                        日常更新执行{" "}
                        <span style={{ fontFamily: "var(--font-mono)" }}>./build.sh</span>
                        ；单独生成应用包可使用{" "}
                        <span style={{ fontFamily: "var(--font-mono)" }}>
                          ./build.sh --bundle-only
                        </span>
                        。
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Minimal Colophon / Bottom Links */}
        <div className="mt-14 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-[var(--ink-line)] pt-6 text-[12px] text-[var(--ink-muted)]">
          <div className="flex items-baseline gap-2.5">
            <span
              className="tracking-[0.12em] text-[var(--ink-secondary)]"
              style={{ fontFamily: "var(--font-mono)" }}
            >
              Aplo v{APP_VERSION}
            </span>
            <span className="h-2.5 w-px bg-[var(--ink-line)]" aria-hidden="true" />
            <span>原生 macOS 应用启动台</span>
          </div>

          <nav aria-label="项目文档与许可链接" className="flex flex-wrap items-center gap-x-5 gap-y-1.5">
            <a
              href={GITHUB_REPO_URL}
              target="_blank"
              rel="noreferrer"
              className="transition-colors hover:text-[var(--ink-fg)]"
            >
              GitHub
            </a>
            <a
              href={GITHUB_CHANGELOG_URL}
              target="_blank"
              rel="noreferrer"
              className="transition-colors hover:text-[var(--ink-fg)]"
            >
              更新日志
            </a>
            <a
              href={GITHUB_LICENSE_URL}
              target="_blank"
              rel="noreferrer"
              className="transition-colors hover:text-[var(--ink-fg)]"
              style={{ fontFamily: "var(--font-mono)" }}
            >
              GPL-3.0
            </a>
            <a
              href={GITHUB_NOTICES_URL}
              target="_blank"
              rel="noreferrer"
              className="transition-colors hover:text-[var(--ink-fg)]"
            >
              第三方声明
            </a>
          </nav>
        </div>
      </div>
    </footer>
  );
}
