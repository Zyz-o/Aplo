import type { JSX } from "react";

/** Captured from this release with a demo layout that only contains built-in macOS apps. */
const CAPTURED_VERSION = "3.18.0";

interface Shot {
  readonly id: "fullscreen" | "compact" | "sphere";
  readonly title: string;
  readonly caption: string;
  readonly alt: string;
  readonly width: number;
  readonly height: number;
}

const FULLSCREEN: Shot = {
  id: "fullscreen",
  title: "全屏启动台",
  caption: "铺满屏幕，应用和文件夹一眼看全。",
  alt: "Aplo 全屏启动台截图：顶部是搜索框，下方 8 列排列着访达、邮件、日历等应用图标和两个文件夹",
  width: 1800,
  height: 1169,
};

const COMPACT: Shot = {
  id: "compact",
  title: "桌面小窗",
  caption: "不遮住手头的工作，排布和全屏分开记忆。",
  alt: "Aplo 桌面小窗截图：圆角窗口里有搜索框、三行应用图标和两个文件夹",
  width: 1800,
  height: 1238,
};

const SPHERE: Shot = {
  id: "sphere",
  title: "3D 球体",
  caption: "图标环绕成球，转到正面按回车就能打开。",
  alt: "Aplo 3D 球体视图截图：深色背景上应用图标环绕成球，访达位于正中，底部有打开按钮",
  width: 1800,
  height: 1169,
};

function ShotFigure({ shot, sizes }: { shot: Shot; sizes: string }): JSX.Element {
  const image = (
    <img
      src={`assets/screen-${shot.id}-1800.webp`}
      srcSet={`assets/screen-${shot.id}-900.webp 900w, assets/screen-${shot.id}-1800.webp 1800w`}
      sizes={sizes}
      width={shot.width}
      height={shot.height}
      alt={shot.alt}
      loading="lazy"
      decoding="async"
      className={shot.id === "compact" ? "ink-shot-window" : "block h-auto w-full"}
    />
  );

  return (
    <figure className="m-0 min-w-0">
      <div className={shot.id === "compact" ? "ink-shot ink-shot-desk" : "ink-shot"}>{image}</div>
      <figcaption className="mt-3.5 flex flex-col gap-1 sm:flex-row sm:items-baseline sm:gap-3">
        <span className="shrink-0 text-[14px] font-medium tracking-[0.04em] text-[var(--ink-fg)]">
          {shot.title}
        </span>
        <span className="text-[13px] leading-[1.7] text-[var(--ink-secondary)]">{shot.caption}</span>
      </figcaption>
    </figure>
  );
}

export function ScreenshotGallery(): JSX.Element {
  return (
    <section
      id="screens"
      aria-labelledby="screens-title"
      className="pointer-events-auto mx-auto w-full max-w-[1360px] scroll-mt-16 px-6 pt-16 sm:px-11 sm:pt-24"
    >
      <div className="mb-7 sm:mb-9">
        <p className="text-[12px] tracking-[0.22em] text-[var(--ink-muted)]">实际界面</p>
        <h2
          id="screens-title"
          className="mt-3 text-[24px] leading-[1.32] font-medium tracking-[0.03em] text-[var(--ink-fg)] sm:text-[28px]"
        >
          打开就是这个样子
        </h2>
      </div>

      <div className="flex flex-col gap-10 sm:gap-12">
        <ShotFigure
          shot={FULLSCREEN}
          sizes="(min-width: 1360px) 1272px, (min-width: 640px) calc(100vw - 88px), calc(100vw - 48px)"
        />
        <div className="grid grid-cols-1 gap-10 sm:gap-12 lg:grid-cols-2 lg:gap-8">
          {[COMPACT, SPHERE].map((shot) => (
            <ShotFigure
              key={shot.id}
              shot={shot}
              sizes="(min-width: 1360px) 620px, (min-width: 1024px) calc(50vw - 60px), (min-width: 640px) calc(100vw - 88px), calc(100vw - 48px)"
            />
          ))}
        </div>
      </div>

      <p className="mt-7 text-[12px] leading-[1.7] text-[var(--ink-muted)]">
        截图来自 Aplo {CAPTURED_VERSION}，演示只放了系统自带应用；图标大小、列数和背景可在设置中调整。
      </p>
    </section>
  );
}
