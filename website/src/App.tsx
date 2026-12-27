import { useEffect, useState, type KeyboardEvent, type MouseEvent } from "react";
import { InkSculptureCanvas, type InkMode } from "@/components/ink-sculpture-canvas";
import { MonochromeStage } from "@/components/monochrome-stage";
import { ScreenshotGallery } from "@/components/screenshot-gallery";
import { TrustInstallFooter } from "@/components/trust-install-footer";
import { HIGHLIGHTS } from "@/data/highlights";
import { APP_VERSION, GITHUB_RELEASES_URL, GITHUB_REPO_URL } from "@/lib/constants";

function readInitialMode(): InkMode {
  try {
    const saved = localStorage.getItem("aplo-ink-mode");
    if (saved === "obsidian" || saved === "paper") return saved;
  } catch {
    // ignore storage errors
  }
  return "paper";
}

export function App() {
  const [mode, setMode] = useState<InkMode>(readInitialMode);
  const [activeIndex, setActiveIndex] = useState(0);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    document.documentElement.setAttribute("data-ink-mode", mode);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute("content", mode === "obsidian" ? "#080808" : "#f6f6f6");
    }
    try {
      localStorage.setItem("aplo-ink-mode", mode);
    } catch {
      // ignore storage errors
    }
  }, [mode]);

  useEffect(() => {
    const onScroll = () => {
      const next = window.scrollY > 18;
      setScrolled((prev) => (prev === next ? prev : next));
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const active = HIGHLIGHTS[activeIndex];

  // Scoped to the chapter list so ↑ / ↓ keep scrolling the page everywhere else.
  const handleChapterKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    const buttons = Array.from(
      e.currentTarget.querySelectorAll<HTMLButtonElement>(".ink-chapter-btn")
    );
    const current = buttons.findIndex((button) => button === document.activeElement);
    if (current === -1) return;
    e.preventDefault();
    const step = e.key === "ArrowDown" ? 1 : -1;
    const next = (current + step + buttons.length) % buttons.length;
    setActiveIndex(next);
    buttons[next].focus();
  };

  const handleScrollTop = (e: MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div id="top" className="relative min-h-dvh w-full">
      {/* Continuous fixed Chinese ink-wash + morphing 3D sculpture backdrop */}
      <InkSculptureCanvas mode={mode} activeScene={activeIndex} />

      {/* Fixed Minimal Top Header — zero heavy box or border */}
      <header
        data-scrolled={scrolled}
        className="ink-header pointer-events-none fixed inset-x-0 top-0 z-30"
      >
        <div className="relative mx-auto flex w-full max-w-[1440px] items-center justify-between px-6 py-5 sm:px-11 sm:py-6">
          <a
            href="#top"
            onClick={handleScrollTop}
            aria-label="Aplo 返回顶部"
            className="pointer-events-auto inline-flex items-baseline gap-3 text-[var(--ink-fg)] transition-opacity hover:opacity-80"
          >
            <span className="text-[19px] font-medium tracking-[0.2em]">Aplo</span>
            <span className="h-3 w-px bg-[var(--ink-line)]" aria-hidden="true" />
            <span
              className="text-[12px] tracking-[0.14em] text-[var(--ink-muted)]"
              style={{ fontFamily: "var(--font-mono)" }}
            >
              v{APP_VERSION}
            </span>
          </a>

          <div className="pointer-events-auto flex items-center gap-4 sm:gap-6">
            <nav
              aria-label="页面导航"
              className="hidden items-center gap-5 md:flex"
            >
              <a
                href="#screens"
                className="text-[12px] tracking-[0.1em] text-[var(--ink-muted)] transition-colors hover:text-[var(--ink-fg)]"
              >
                界面
              </a>
              <a
                href="#highlights"
                className="text-[12px] tracking-[0.1em] text-[var(--ink-muted)] transition-colors hover:text-[var(--ink-fg)]"
              >
                亮点
              </a>
              <a
                href="#install"
                className="text-[12px] tracking-[0.1em] text-[var(--ink-muted)] transition-colors hover:text-[var(--ink-fg)]"
              >
                安装
              </a>
            </nav>

            <div
              role="group"
              aria-label="黑白画境切换"
              className="ink-switch-shell inline-flex items-center rounded-full p-0.5"
            >
              <button
                type="button"
                data-active={mode === "paper"}
                aria-pressed={mode === "paper"}
                onClick={() => setMode("paper")}
                className="ink-switch-item rounded-full px-2.5 py-1 text-[12px] font-medium tracking-[0.08em] transition-colors"
                style={{ fontFamily: "var(--font-serif)" }}
              >
                宣
              </button>
              <button
                type="button"
                data-active={mode === "obsidian"}
                aria-pressed={mode === "obsidian"}
                onClick={() => setMode("obsidian")}
                className="ink-switch-item rounded-full px-2.5 py-1 text-[12px] font-medium tracking-[0.08em] transition-colors"
                style={{ fontFamily: "var(--font-serif)" }}
              >
                墨
              </button>
            </div>

            <a
              href={GITHUB_REPO_URL}
              target="_blank"
              rel="noreferrer"
              className="text-[12px] tracking-[0.08em] text-[var(--ink-muted)] transition-colors hover:text-[var(--ink-fg)]"
            >
              GitHub
            </a>
          </div>
        </div>
      </header>

      {/* Main Scrollable Foreground Flow */}
      <div className="pointer-events-none relative z-10 w-full">
        <main className="w-full">
          {/* Screen 1 — Hero Ink Gallery (unobstructed 3D sculpture + serene left spine) */}
          <section
            aria-label="Aplo 概览"
            className="pointer-events-none mx-auto flex min-h-dvh w-full max-w-[1440px] flex-col justify-between px-6 pt-20 pb-6 sm:px-11 sm:pt-24 sm:pb-8"
          >
            {/* Middle hero frame: lower half on mobile/narrow so 3D sculpture breathes above; vertically centered left spine on desktop */}
            <div className="pointer-events-none flex flex-1 flex-col justify-end pt-[34vh] pb-5 sm:pt-[45vh] lg:justify-center lg:pt-0 lg:pb-0">
              <div className="pointer-events-auto flex w-full max-w-[456px] flex-col">
                <p className="text-[12px] tracking-[0.22em] text-[var(--ink-muted)]">
                  原生 MACOS 启动台
                </p>

                <h1 className="mt-3.5 text-[26px] leading-[1.28] font-medium tracking-[0.02em] text-[var(--ink-fg)] sm:text-[30px]">
                  <span className="inline-block">为 Mac 重新打磨的</span>
                  <span className="inline-block">原生启动台</span>
                </h1>

                <p className="mt-3.5 max-w-[400px] text-[13.5px] leading-[1.78] text-[var(--ink-secondary)] sm:text-[14px]">
                  <span className="inline-block">全屏、小窗与 3D 球体三态切换，</span>
                  <span className="inline-block">拼音首字母直搜，无需系统权限，日常不联网。</span>
                </p>

                {/* Primary Download CTA + Quiet Anchor Cue */}
                <div className="mt-6 flex flex-wrap items-center gap-4 sm:gap-5">
                  <a
                    href={GITHUB_RELEASES_URL}
                    target="_blank"
                    rel="noreferrer"
                    className="ink-action-btn inline-flex items-center gap-2.5 rounded-full px-6 py-2.5 text-[13px] font-medium tracking-[0.1em]"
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
                    href="#screens"
                    className="inline-flex items-center gap-1.5 py-1.5 text-[12.5px] tracking-[0.08em] text-[var(--ink-secondary)] transition-colors hover:text-[var(--ink-fg)]"
                  >
                    <span>看实际界面</span>
                    <span aria-hidden="true">↓</span>
                  </a>
                </div>

                {/* Compact Horizontal 4-Seal 3D Sculpture Morph Selector */}
                <div className="mt-7 border-t border-[var(--ink-line)] pt-5">
                  <div
                    role="group"
                    aria-label="切换 3D 墨石形态"
                    className="flex flex-wrap items-center gap-1.5"
                  >
                    {HIGHLIGHTS.map((item, idx) => {
                      const isActive = idx === activeIndex;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          data-active={isActive}
                          aria-pressed={isActive}
                          onClick={() => setActiveIndex(idx)}
                          className="ink-seal-pill inline-flex items-baseline gap-1.5 rounded-full px-2.5 py-1 text-[12px] tracking-[0.06em]"
                        >
                          <span
                            className="text-[12px]"
                            style={{ fontFamily: "var(--font-mono)" }}
                          >
                            {item.num}
                          </span>
                          <span style={{ fontFamily: "var(--font-serif)" }}>
                            {item.seal}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  <p className="mt-2.5 text-[12px] leading-[1.6] text-[var(--ink-muted)]">
                    {active.summary}
                  </p>
                </div>
              </div>
            </div>

            {/* Bottom of Screen 1 — quiet platform spec + 3D/scroll cue */}
            <div className="pointer-events-none flex items-center justify-between gap-4 pt-2">
              <span
                className="pointer-events-auto text-[12px] tracking-[0.14em] text-[var(--ink-muted)] uppercase"
                style={{ fontFamily: "var(--font-mono)" }}
              >
                Apple Silicon · macOS 13+
              </span>

              <a
                href="#screens"
                className="pointer-events-auto inline-flex items-center gap-2.5 text-[12px] tracking-[0.12em] text-[var(--ink-muted)] transition-colors hover:text-[var(--ink-fg)]"
              >
                <span className="hidden sm:inline">拖拽旋转 3D · 向下浏览</span>
                <span className="sm:hidden">向下浏览</span>
                <span className="ink-scroll-cue-track" aria-hidden="true" />
              </a>
            </div>
          </section>

          {/* Real app screenshots, right after the abstract hero */}
          <ScreenshotGallery />

          {/* Screen 2 — Sticky Split Monochrome Interactive Stage */}
          <section
            id="highlights"
            aria-label="Aplo 核心亮点与交互演示"
            className="pointer-events-auto mx-auto w-full max-w-[1360px] scroll-mt-16 px-6 py-20 sm:px-11 sm:py-28 lg:py-36"
          >
            {/* Mobile / Tablet (< 1024px): Compact 4-seal selector + active chapter detail */}
            <div className="mb-6 flex flex-col gap-3.5 lg:hidden">
              <div className="flex items-center justify-between">
                <p className="text-[12px] tracking-[0.22em] text-[var(--ink-muted)]">
                  核心亮点
                </p>
                <span
                  className="text-[12px] tracking-[0.12em] text-[var(--ink-muted)] tabular-nums"
                  style={{ fontFamily: "var(--font-mono)" }}
                >
                  {active.num} / 0{HIGHLIGHTS.length}
                </span>
              </div>

              <div
                role="tablist"
                aria-label="选择亮点章节"
                className="flex flex-wrap items-center gap-1.5"
              >
                {HIGHLIGHTS.map((item, idx) => {
                  const isActive = idx === activeIndex;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      data-active={isActive}
                      onClick={() => setActiveIndex(idx)}
                      className="ink-seal-pill inline-flex items-baseline gap-1.5 rounded-full px-3 py-1 text-[12px] tracking-[0.06em]"
                    >
                      <span
                        className="text-[12px]"
                        style={{ fontFamily: "var(--font-mono)" }}
                      >
                        {item.num}
                      </span>
                      <span style={{ fontFamily: "var(--font-serif)" }}>
                        {item.seal}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="pt-1">
                <h2 className="text-[20px] font-medium tracking-[0.03em] text-[var(--ink-fg)]">
                  {active.title}
                </h2>
                <p className="mt-2 text-[13px] leading-[1.74] text-[var(--ink-secondary)]">
                  {active.detail}
                </p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {active.cues.map((cue) => (
                    <span
                      key={cue}
                      className="ink-micro-tag rounded-full px-2.5 py-0.5 text-[12px] tracking-[0.06em]"
                      style={{ fontFamily: "var(--font-mono)" }}
                    >
                      {cue}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Desktop Sticky Split Layout */}
            <div className="lg:grid lg:grid-cols-[360px_minmax(0,1fr)] lg:items-start lg:gap-12 xl:gap-16">
              {/* Left Sticky 4-Chapter Vertical Hairline Accordion */}
              <nav
                aria-label="Aplo 核心亮点章节"
                onKeyDown={handleChapterKeyDown}
                className="hidden flex-col lg:sticky lg:top-28 lg:flex"
              >
                <div className="mb-5 flex items-center justify-between">
                  <p className="text-[12px] tracking-[0.22em] text-[var(--ink-muted)]">
                    核心亮点
                  </p>
                  <span
                    className="text-[12px] tracking-[0.12em] text-[var(--ink-muted)] tabular-nums"
                    style={{ fontFamily: "var(--font-mono)" }}
                  >
                    {active.num} / 0{HIGHLIGHTS.length}
                  </span>
                </div>

                <div className="flex flex-col">
                  {HIGHLIGHTS.map((item, idx) => {
                    const isActive = idx === activeIndex;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        data-active={isActive}
                        aria-pressed={isActive}
                        onClick={(e) => {
                          setActiveIndex(idx);
                          // Safari does not focus buttons on click, which ↑ / ↓ rely on.
                          e.currentTarget.focus();
                        }}
                        className="ink-chapter-btn group flex flex-col py-4 pr-3 pl-5 text-left"
                      >
                        <div className="flex items-baseline gap-3">
                          <span
                            className="text-[12px] tracking-[0.12em] transition-colors"
                            style={{
                              fontFamily: "var(--font-mono)",
                              color: isActive ? "var(--ink-fg)" : "var(--ink-muted)",
                            }}
                          >
                            {item.num}
                          </span>
                          <span
                            className="text-[15.5px] font-medium tracking-[0.04em] transition-colors group-hover:text-[var(--ink-fg)]"
                            style={{
                              color: isActive ? "var(--ink-fg)" : "var(--ink-muted)",
                            }}
                          >
                            {item.title}
                          </span>
                        </div>

                        <div
                          className="ink-chapter-body"
                          data-open={isActive}
                          aria-hidden={!isActive}
                        >
                          <div>
                            <p className="pt-2.5 text-[13px] leading-[1.74] text-[var(--ink-secondary)]">
                              {item.detail}
                            </p>
                            <div className="flex flex-wrap gap-1.5 pt-3">
                              {item.cues.map((cue) => (
                                <span
                                  key={cue}
                                  className="ink-micro-tag rounded-full px-2.5 py-0.5 text-[12px] tracking-[0.06em]"
                                  style={{ fontFamily: "var(--font-mono)" }}
                                >
                                  {cue}
                                </span>
                              ))}
                            </div>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>

                <p className="mt-6 text-[12px] tracking-[0.08em] text-[var(--ink-muted)]">
                  点按章节，再按 <span style={{ fontFamily: "var(--font-mono)" }}>↑ / ↓</span> 切换交互演示
                </p>
              </nav>

              {/* Right Unified Interactive Monochrome macOS Instrument Stage */}
              <div className="min-w-0 w-full">
                <MonochromeStage activeIndex={activeIndex} mode={mode} />
              </div>
            </div>
          </section>
        </main>

        {/* Screen 3 — Half-Screen Trust & Install Colophon */}
        <div id="install" className="pointer-events-auto scroll-mt-16 pt-6 sm:pt-10">
          <TrustInstallFooter />
        </div>
      </div>
    </div>
  );
}

export default App;
