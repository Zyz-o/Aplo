import { useEffect, useMemo, useRef, useState } from "react";
import type { JSX, PointerEvent as ReactPointerEvent } from "react";
import type { InkMode } from "@/components/ink-sculpture-canvas";
import { HIGHLIGHTS } from "@/data/highlights";
import { calculate } from "@/lib/calculator";

type GlyphKind =
  | "chat"
  | "compass"
  | "terminal"
  | "notes"
  | "settings"
  | "finder"
  | "music"
  | "mail"
  | "signal"
  | "calendar"
  | "preview"
  | "calc"
  | "photo"
  | "folder";

interface DemoApp {
  readonly id: string;
  readonly name: string;
  readonly en: string;
  readonly pinyin: string;
  readonly initials: string;
  readonly category: string;
  readonly glyph: GlyphKind;
}

const DEMO_APPS: readonly DemoApp[] = [
  {
    id: "wechat",
    name: "微信",
    en: "WeChat",
    pinyin: "weixin",
    initials: "wx",
    category: "社交",
    glyph: "chat",
  },
  {
    id: "safari",
    name: "Safari 浏览器",
    en: "Safari",
    pinyin: "safari liulanqi",
    initials: "sfllq",
    category: "网络",
    glyph: "compass",
  },
  {
    id: "terminal",
    name: "终端",
    en: "Terminal",
    pinyin: "zhongduan",
    initials: "zd",
    category: "开发",
    glyph: "terminal",
  },
  {
    id: "notes",
    name: "备忘录",
    en: "Notes",
    pinyin: "beiwanglu",
    initials: "bwl",
    category: "效率",
    glyph: "notes",
  },
  {
    id: "wireless",
    name: "无线诊断",
    en: "Wireless Diagnostics",
    pinyin: "wuxianzhenduan",
    initials: "wxzd",
    category: "系统",
    glyph: "signal",
  },
  {
    id: "settings",
    name: "系统设置",
    en: "System Settings",
    pinyin: "xitongshezhi",
    initials: "xtsz",
    category: "系统",
    glyph: "settings",
  },
  {
    id: "finder",
    name: "访达",
    en: "Finder",
    pinyin: "fangda",
    initials: "fd",
    category: "系统",
    glyph: "finder",
  },
  {
    id: "music",
    name: "音乐",
    en: "Music",
    pinyin: "yinyue",
    initials: "yy",
    category: "影音",
    glyph: "music",
  },
  {
    id: "mail",
    name: "邮件",
    en: "Mail",
    pinyin: "youjian",
    initials: "yj",
    category: "效率",
    glyph: "mail",
  },
];

interface SlashCommand {
  readonly id: "lock" | "sleep" | "trash";
  readonly cmd: string;
  readonly alias: string;
  readonly desc: string;
  readonly detail: string;
}

const SLASH_COMMANDS: readonly SlashCommand[] = [
  {
    id: "lock",
    cmd: "/锁屏",
    alias: "lock",
    desc: "立即锁定当前 macOS 会话",
    detail: "若新系统缺少 CGSession，将提示使用 Control + Command + Q，不以息屏冒充锁屏。",
  },
  {
    id: "sleep",
    cmd: "/休眠",
    alias: "sleep",
    desc: "让 Mac 进入低功耗系统休眠",
    detail: "执行前弹出系统确认弹窗，默认焦点停在「取消」，防止误触。",
  },
  {
    id: "trash",
    cmd: "/清空废纸篓",
    alias: "trash",
    desc: "仅清空当前用户 ~/.Trash",
    detail: "永久删除且不可撤销，不处理外置磁盘；系统若拒绝访问，绝不索要完全磁盘权限。",
  },
];

const SEARCH_PRESETS: readonly string[] = ["wx", "＝（２＋３）×４", "/锁屏"];

function AppGlyph({
  kind,
  size = 16,
  className,
}: {
  kind: GlyphKind;
  size?: number;
  className?: string;
}): JSX.Element {
  const props = {
    width: size,
    height: size,
    viewBox: "0 0 20 20",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.35,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    className,
    "aria-hidden": true as const,
  };

  switch (kind) {
    case "chat":
      return (
        <svg {...props}>
          <path d="M3.5 9.2c0-2.7 2.5-4.7 5.7-4.7s5.8 2 5.8 4.7-2.6 4.7-5.8 4.7c-.8 0-1.6-.1-2.3-.4L4 15l.7-2.4c-.8-.9-1.2-2.1-1.2-3.4Z" />
          <circle cx="7.4" cy="9.2" r="0.65" fill="currentColor" stroke="none" />
          <circle cx="11" cy="9.2" r="0.65" fill="currentColor" stroke="none" />
        </svg>
      );
    case "compass":
      return (
        <svg {...props}>
          <circle cx="10" cy="10" r="6.5" />
          <polygon points="12.8,7.2 11.1,11.1 7.2,12.8 8.9,8.9" />
        </svg>
      );
    case "terminal":
      return (
        <svg {...props}>
          <rect x="3" y="4" width="14" height="12" rx="2" />
          <path d="M6.5 8.2 9 10l-2.5 1.8M10.8 12h2.7" />
        </svg>
      );
    case "notes":
      return (
        <svg {...props}>
          <rect x="4" y="3.2" width="12" height="13.6" rx="1.8" />
          <path d="M4 7h12M7 10.2h6M7 13.2h4" />
        </svg>
      );
    case "settings":
      return (
        <svg {...props}>
          <circle cx="10" cy="10" r="2.4" />
          <path d="M10 3.5v1.6M10 14.9v1.6M3.5 10h1.6M14.9 10h1.6M5.4 5.4l1.1 1.1M13.5 13.5l1.1 1.1M14.6 5.4l-1.1 1.1M6.5 13.5l-1.1 1.1" />
        </svg>
      );
    case "finder":
      return (
        <svg {...props}>
          <rect x="3.5" y="3.5" width="13" height="13" rx="2.4" />
          <path d="M10.4 3.5c-1.2 2.4-1.3 4.8-.6 6.8h1.5M7.4 8.2v1M12.6 8.2v1M7.3 12.6c1.5 1.2 3.9 1.2 5.4 0" />
        </svg>
      );
    case "music":
      return (
        <svg {...props}>
          <path d="M8 14.2V5.8l7-1.6v8.4" />
          <circle cx="6.2" cy="14.2" r="1.8" />
          <circle cx="13.2" cy="12.6" r="1.8" />
        </svg>
      );
    case "mail":
      return (
        <svg {...props}>
          <rect x="3" y="4.5" width="14" height="11" rx="1.8" />
          <path d="m3.8 5.6 6.2 4.7 6.2-4.7" />
        </svg>
      );
    case "signal":
      return (
        <svg {...props}>
          <path d="M4.2 8.2a8.2 8.2 0 0 1 11.6 0M6.6 10.8a4.8 4.8 0 0 1 6.8 0" />
          <circle cx="10" cy="14.2" r="1.1" fill="currentColor" stroke="none" />
        </svg>
      );
    case "calendar":
      return (
        <svg {...props}>
          <rect x="3.5" y="4.5" width="13" height="12" rx="1.8" />
          <path d="M3.5 8.2h13M7 3v2.5M13 3v2.5" />
        </svg>
      );
    case "preview":
      return (
        <svg {...props}>
          <circle cx="9.2" cy="9.2" r="4.6" />
          <path d="m12.8 12.8 3.4 3.4" />
        </svg>
      );
    case "calc":
      return (
        <svg {...props}>
          <rect x="4" y="3" width="12" height="14" rx="1.8" />
          <path d="M6.8 6.5h6.4M7 10.5h2M11 10.5h2M7 13.5h2M11 13.5h2" />
        </svg>
      );
    case "photo":
      return (
        <svg {...props}>
          <rect x="3.5" y="4" width="13" height="12" rx="1.8" />
          <circle cx="7.4" cy="7.8" r="1.1" />
          <path d="m4.5 14 3.8-3.8 2.6 2.5 1.8-1.7 2.8 3" />
        </svg>
      );
    case "folder":
      return (
        <svg {...props}>
          <path d="M3.2 6.2c0-.9.7-1.6 1.6-1.6h3.4l1.5 1.6h5.5c.9 0 1.6.7 1.6 1.6v6.2c0 .9-.7 1.6-1.6 1.6H4.8c-.9 0-1.6-.7-1.6-1.6V6.2Z" />
        </svg>
      );
  }
}

/* -------------------------------------------------------------------------- */
/* Stage 01: Speed — Live Monochrome Search, Math & Slash Commands            */
/* -------------------------------------------------------------------------- */

function SpeedStage(): JSX.Element {
  const [query, setQuery] = useState("");
  const [copiedMath, setCopiedMath] = useState<string | null>(null);
  const [launchedName, setLaunchedName] = useState<string | null>(null);
  const [confirmCmd, setConfirmCmd] = useState<SlashCommand | null>(null);

  const trimmed = query.trim();
  const lower = trimmed.toLowerCase();

  const mathResult = useMemo(() => calculate(query), [query]);

  const isSlashMode =
    mathResult === null &&
    (trimmed.startsWith("/") ||
      trimmed.startsWith("／") ||
      lower === "lock" ||
      lower === "sleep" ||
      lower === "trash");

  const matchedCommands = useMemo(() => {
    if (!isSlashMode) return [];
    const normalized = lower.replace(/^[/／]/, "");
    if (!normalized) return SLASH_COMMANDS;
    const filtered = SLASH_COMMANDS.filter(
      (item) =>
        item.cmd.toLowerCase().includes(normalized) ||
        item.alias.includes(normalized) ||
        item.desc.toLowerCase().includes(normalized)
    );
    return filtered.length > 0 ? filtered : SLASH_COMMANDS;
  }, [isSlashMode, lower]);

  const matchedApps = useMemo(() => {
    if (mathResult !== null || isSlashMode) return [];
    if (!lower) return DEMO_APPS.slice(0, 4);
    return DEMO_APPS.filter(
      (app) =>
        app.name.toLowerCase().includes(lower) ||
        app.en.toLowerCase().includes(lower) ||
        app.pinyin.includes(lower) ||
        app.initials.includes(lower) ||
        app.category.includes(trimmed)
    ).slice(0, 4);
  }, [mathResult, isSlashMode, lower, trimmed]);

  const applyPreset = (preset: string) => {
    setQuery(preset);
    setCopiedMath(null);
    setLaunchedName(null);
    setConfirmCmd(null);
  };

  const handleCopyMath = () => {
    if (!mathResult) return;
    setCopiedMath(mathResult);
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(mathResult).catch(() => {
        // fallback silently
      });
    }
  };

  return (
    <div className="flex flex-1 flex-col justify-between gap-4">
      <div className="flex flex-col gap-3">
        {/* Editable Monochrome Search Input */}
        <div
          className="flex items-center gap-2.5 rounded-xl border border-[var(--ink-line)] px-3.5 py-2.5 transition-colors focus-within:border-[var(--ink-line-strong)]"
          style={{ backgroundColor: "var(--ink-surface-elevated, var(--ink-tag-bg))" }}
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 16 16"
            fill="none"
            className="shrink-0 text-[var(--ink-muted)]"
            aria-hidden="true"
          >
            <circle cx="7" cy="7" r="4.8" stroke="currentColor" strokeWidth="1.3" />
            <path d="m10.8 10.8 3 3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
          </svg>
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setCopiedMath(null);
              setLaunchedName(null);
              setConfirmCmd(null);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                if (mathResult !== null) {
                  handleCopyMath();
                } else if (isSlashMode && matchedCommands[0]) {
                  setConfirmCmd(matchedCommands[0]);
                } else if (matchedApps[0]) {
                  setLaunchedName(matchedApps[0].name);
                }
              }
            }}
            placeholder="输入拼音、首字母、＝算式 或 /指令..."
            aria-label="Aplo 搜索框演示"
            className="min-w-0 flex-1 bg-transparent text-[13.5px] text-[var(--ink-fg)] placeholder:text-[var(--ink-muted)] focus:outline-none"
            style={{ fontFamily: "var(--font-sans)" }}
          />
          {query.length > 0 && (
            <button
              type="button"
              onClick={() => applyPreset("")}
              aria-label="清空搜索内容"
              className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[var(--ink-line)] text-[11px] text-[var(--ink-muted)] transition-colors hover:border-[var(--ink-line-strong)] hover:text-[var(--ink-fg)]"
            >
              ×
            </button>
          )}
        </div>

        {/* 3 Hairline Preset Pills */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-[10.5px] tracking-[0.12em] text-[var(--ink-muted)]">
            快速试填
          </span>
          {SEARCH_PRESETS.map((preset) => {
            const active = query === preset;
            return (
              <button
                key={preset}
                type="button"
                aria-pressed={active}
                onClick={() => applyPreset(preset)}
                className="rounded-full border px-2.5 py-0.5 text-[11px] tracking-[0.04em] transition-colors"
                style={{
                  fontFamily: "var(--font-mono)",
                  backgroundColor: active ? "var(--ink-pill-active-bg)" : "transparent",
                  color: active ? "var(--ink-pill-active-fg)" : "var(--ink-secondary)",
                  borderColor: active ? "transparent" : "var(--ink-line)",
                }}
              >
                {preset}
              </button>
            );
          })}
        </div>

        {/* Live Result Area */}
        <div className="mt-1 flex min-h-[218px] flex-col justify-start">
          {mathResult !== null ? (
            <div className="flex flex-col gap-3 rounded-xl border border-[var(--ink-line)] p-4">
              <div className="flex items-center justify-between gap-2 border-b border-[var(--ink-line)] pb-2.5">
                <span className="text-[11px] tracking-[0.12em] text-[var(--ink-muted)]">
                  搜索框实时计算 · 全角符号自动归一
                </span>
                <span
                  className="text-[10.5px] text-[var(--ink-muted)]"
                  style={{ fontFamily: "var(--font-mono)" }}
                >
                  回车拷贝
                </span>
              </div>

              <div className="flex flex-wrap items-end justify-between gap-3 py-2">
                <div className="min-w-0">
                  <p
                    className="truncate text-[12px] text-[var(--ink-muted)]"
                    style={{ fontFamily: "var(--font-mono)" }}
                  >
                    {query}
                  </p>
                  <p
                    className="mt-1 text-[34px] leading-none font-medium tracking-tight text-[var(--ink-fg)] tabular-nums"
                    style={{ fontFamily: "var(--font-mono)" }}
                    data-testid="calculator-result"
                  >
                    {mathResult}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleCopyMath}
                  className="rounded-full border px-3.5 py-1.5 text-[11.5px] tracking-[0.06em] transition-colors"
                  style={{
                    backgroundColor:
                      copiedMath === mathResult ? "var(--ink-pill-active-bg)" : "transparent",
                    color:
                      copiedMath === mathResult ? "var(--ink-pill-active-fg)" : "var(--ink-fg)",
                    borderColor:
                      copiedMath === mathResult ? "transparent" : "var(--ink-line-strong)",
                  }}
                >
                  {copiedMath === mathResult ? "已拷贝结果" : "拷贝结果 ↵"}
                </button>
              </div>

              <p className="text-[11.5px] leading-relaxed text-[var(--ink-muted)]">
                直接输入如 <span style={{ fontFamily: "var(--font-mono)" }}>= (128+64)*3</span>、
                <span style={{ fontFamily: "var(--font-mono)" }}>＝（２＋３）×４</span> 或{" "}
                <span style={{ fontFamily: "var(--font-mono)" }}>2^3^2</span>，无需切换计算器应用。
              </p>
            </div>
          ) : isSlashMode ? (
            <div className="flex flex-col gap-2">
              <div className="divide-y divide-[var(--ink-line)] rounded-xl border border-[var(--ink-line)]">
                {matchedCommands.map((item) => {
                  const selected = confirmCmd?.id === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setConfirmCmd(item)}
                      className="flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left transition-colors hover:bg-[var(--ink-tag-bg)]"
                    >
                      <div className="min-w-0">
                        <div className="flex items-baseline gap-2">
                          <span
                            className="text-[13px] font-medium text-[var(--ink-fg)]"
                            style={{ fontFamily: "var(--font-mono)" }}
                          >
                            {item.cmd}
                          </span>
                          <span
                            className="text-[10.5px] text-[var(--ink-muted)]"
                            style={{ fontFamily: "var(--font-mono)" }}
                          >
                            /{item.alias}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-[11.5px] text-[var(--ink-secondary)]">
                          {item.desc}
                        </p>
                      </div>
                      <span
                        className="shrink-0 rounded-full border px-2 py-0.5 text-[10px] tracking-[0.06em]"
                        style={{
                          borderColor: selected ? "var(--ink-line-strong)" : "var(--ink-line)",
                          color: selected ? "var(--ink-fg)" : "var(--ink-muted)",
                        }}
                      >
                        {selected ? "待确认" : "二次确认"}
                      </span>
                    </button>
                  );
                })}
              </div>

              {confirmCmd ? (
                <div
                  className="flex flex-col gap-2 rounded-xl border border-[var(--ink-line-strong)] p-3"
                  style={{ backgroundColor: "var(--ink-surface-elevated, var(--ink-tag-bg))" }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[12px] font-medium text-[var(--ink-fg)]">
                      确认执行「{confirmCmd.cmd}」？
                    </span>
                    <span className="text-[10.5px] tracking-[0.06em] text-[var(--ink-muted)]">
                      执行前弹出确认，默认取消
                    </span>
                  </div>
                  <p className="text-[11.5px] leading-relaxed text-[var(--ink-secondary)]">
                    {confirmCmd.detail}
                  </p>
                  <div className="flex items-center justify-end gap-2 pt-0.5">
                    <button
                      type="button"
                      onClick={() => setConfirmCmd(null)}
                      className="rounded-full px-3 py-1 text-[11px] font-medium"
                      style={{
                        backgroundColor: "var(--ink-pill-active-bg)",
                        color: "var(--ink-pill-active-fg)",
                      }}
                    >
                      取消（默认）
                    </button>
                  </div>
                </div>
              ) : (
                <p className="px-1 text-[11px] leading-relaxed text-[var(--ink-muted)]">
                  执行前弹出确认，默认取消 · 支持{" "}
                  <span style={{ fontFamily: "var(--font-mono)" }}>/锁屏</span>、
                  <span style={{ fontFamily: "var(--font-mono)" }}>/休眠</span>、
                  <span style={{ fontFamily: "var(--font-mono)" }}>/清空废纸篓</span>
                </p>
              )}
            </div>
          ) : matchedApps.length > 0 ? (
            <div className="divide-y divide-[var(--ink-line)] rounded-xl border border-[var(--ink-line)]">
              {matchedApps.map((app, index) => {
                const isFirst = index === 0;
                return (
                  <button
                    key={app.id}
                    type="button"
                    onClick={() => setLaunchedName(app.name)}
                    className="flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left transition-colors hover:bg-[var(--ink-tag-bg)]"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border"
                        style={{
                          borderColor: isFirst ? "var(--ink-line-strong)" : "var(--ink-line)",
                          backgroundColor: isFirst
                            ? "var(--ink-pill-active-bg)"
                            : "var(--ink-tag-bg)",
                          color: isFirst ? "var(--ink-pill-active-fg)" : "var(--ink-fg)",
                        }}
                      >
                        <AppGlyph kind={app.glyph} size={15} />
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-baseline gap-2">
                          <span className="truncate text-[13px] font-medium text-[var(--ink-fg)]">
                            {app.name}
                          </span>
                          <span className="hidden truncate text-[11px] text-[var(--ink-muted)] sm:inline">
                            {app.en}
                          </span>
                        </div>
                        <p
                          className="truncate text-[10.5px] text-[var(--ink-muted)]"
                          style={{ fontFamily: "var(--font-mono)" }}
                        >
                          {lower ? `首字母 ${app.initials} · ${app.pinyin}` : `${app.category} · ${app.initials}`}
                        </p>
                      </div>
                    </div>

                    <span
                      className="shrink-0 rounded border border-[var(--ink-line)] px-1.5 py-0.5 text-[10.5px] text-[var(--ink-secondary)]"
                      style={{ fontFamily: "var(--font-mono)" }}
                    >
                      ⌘{index + 1}
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-[var(--ink-line)] px-4 py-8 text-center">
              <p className="text-[12.5px] text-[var(--ink-secondary)]">
                未在示例列表中匹配到「{trimmed}」
              </p>
              <p className="mt-1 text-[11px] text-[var(--ink-muted)]">
                试试上方快捷示例 wx、＝（２＋３）×４、/锁屏，或输入 zd / bwl
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Quiet Footer Cue */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--ink-line)] pt-3 text-[11px] text-[var(--ink-muted)]">
        <span>
          {launchedName
            ? `模拟启动：${launchedName}（实际使用按 ⌘1–⌘9 或回车直达）`
            : "⌘1–⌘9 键位速开前九项 · 支持空格键应用速览"}
        </span>
        <span style={{ fontFamily: "var(--font-mono)" }}>⌃⌥Space 呼出</span>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Stage 02: Forms — Fullscreen / Compact Window / 3D Globe Switcher          */
/* -------------------------------------------------------------------------- */

type FormMode = "fullscreen" | "compact" | "globe";

interface StageTile {
  readonly id: string;
  readonly label: string;
  readonly glyph: GlyphKind;
}

const FULLSCREEN_PAGES: readonly (readonly StageTile[])[] = [
  [
    { id: "f1", label: "访达", glyph: "finder" },
    { id: "f2", label: "Safari", glyph: "compass" },
    { id: "f3", label: "微信", glyph: "chat" },
    { id: "f4", label: "终端", glyph: "terminal" },
    { id: "f5", label: "备忘录", glyph: "notes" },
    { id: "f6", label: "邮件", glyph: "mail" },
    { id: "f7", label: "日历", glyph: "calendar" },
    { id: "f8", label: "音乐", glyph: "music" },
    { id: "f9", label: "预览", glyph: "preview" },
    { id: "f10", label: "计算器", glyph: "calc" },
    { id: "f11", label: "照片", glyph: "photo" },
    { id: "f12", label: "设置", glyph: "settings" },
  ],
  [
    { id: "p1", label: "无线诊断", glyph: "signal" },
    { id: "p2", label: "开发工具", glyph: "folder" },
    { id: "p3", label: "终端", glyph: "terminal" },
    { id: "p4", label: "备忘录", glyph: "notes" },
    { id: "p5", label: "预览", glyph: "preview" },
    { id: "p6", label: "照片", glyph: "photo" },
    { id: "p7", label: "计算器", glyph: "calc" },
    { id: "p8", label: "设置", glyph: "settings" },
  ],
];

const GLOBE_TILES: readonly StageTile[] = [
  { id: "g1", label: "微信", glyph: "chat" },
  { id: "g2", label: "Safari", glyph: "compass" },
  { id: "g3", label: "终端", glyph: "terminal" },
  { id: "g4", label: "备忘录", glyph: "notes" },
  { id: "g5", label: "访达", glyph: "finder" },
  { id: "g6", label: "音乐", glyph: "music" },
  { id: "g7", label: "邮件", glyph: "mail" },
  { id: "g8", label: "日历", glyph: "calendar" },
  { id: "g9", label: "预览", glyph: "preview" },
  { id: "g10", label: "设置", glyph: "settings" },
];

interface GlobePoint {
  readonly tile: StageTile;
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

// Staggered dual-tropic 10-node spherical antiprism (5 north + 5 south, 36° offset)
// Guarantees wide 2D separation with zero tile/label overlap across every rotation angle
const SPHERE_GLOBE: readonly GlobePoint[] = GLOBE_TILES.map((tile, i) => {
  const isNorth = i < 5;
  const ringIndex = isNorth ? i : i - 5;
  const lat = isNorth ? 0.56 : -0.56;
  const cosLat = Math.cos(lat);
  const theta = (ringIndex + (isNorth ? 0 : 0.5)) * ((2 * Math.PI) / 5);
  return {
    tile,
    x: Math.cos(theta) * cosLat,
    y: Math.sin(lat),
    z: Math.sin(theta) * cosLat,
  };
});

function FormsStage({ mode }: { mode: InkMode }): JSX.Element {
  const [formMode, setFormMode] = useState<FormMode>("globe");
  const [pageIndex, setPageIndex] = useState(0);
  const [compactWide, setCompactWide] = useState(false);

  const [globeAngles, setGlobeAngles] = useState({ yaw: 0.32, pitch: 0.14 });
  const containerRef = useRef<HTMLDivElement>(null);
  const inViewRef = useRef(true);
  const dragRef = useRef<{ active: boolean; lastX: number; lastY: number }>({
    active: false,
    lastX: 0,
    lastY: 0,
  });

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      (entries) => {
        inViewRef.current = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.05 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (formMode !== "globe") return;
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    let rafId = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!dragRef.current.active && !document.hidden && inViewRef.current) {
        setGlobeAngles((prev) => ({
          yaw: prev.yaw + dt * 0.28,
          pitch: prev.pitch,
        }));
      }
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [formMode]);

  const projectedGlobe = useMemo(() => {
    const cosY = Math.cos(globeAngles.yaw);
    const sinY = Math.sin(globeAngles.yaw);
    const cosP = Math.cos(globeAngles.pitch);
    const sinP = Math.sin(globeAngles.pitch);

    return SPHERE_GLOBE.map((pt) => {
      const x1 = pt.x * cosY - pt.z * sinY;
      const z1 = pt.x * sinY + pt.z * cosY;
      const y2 = pt.y * cosP - z1 * sinP;
      const z2 = pt.y * sinP + z1 * cosP;
      const perspective = 3.0 / (3.0 - z2);
      return {
        tile: pt.tile,
        sx: x1 * 108 * perspective,
        sy: y2 * 88 * perspective,
        z: z2,
        scale: 0.62 + (z2 + 1) * 0.21,
        opacity: z2 > 0.08 ? 0.56 + z2 * 0.44 : 0.18 + (z2 + 1) * 0.18,
      };
    }).sort((a, b) => a.z - b.z);
  }, [globeAngles]);

  const onGlobePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    dragRef.current = { active: true, lastX: e.clientX, lastY: e.clientY };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
  };

  const onGlobePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.lastX;
    const dy = e.clientY - dragRef.current.lastY;
    dragRef.current.lastX = e.clientX;
    dragRef.current.lastY = e.clientY;
    setGlobeAngles((prev) => ({
      yaw: prev.yaw + dx * 0.01,
      pitch: Math.max(-0.75, Math.min(0.75, prev.pitch - dy * 0.008)),
    }));
  };

  const onGlobePointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    dragRef.current.active = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    }
  };

  const tabs: ReadonlyArray<{ id: FormMode; label: string }> = [
    { id: "fullscreen", label: "全屏启动台" },
    { id: "compact", label: "桌面小窗" },
    { id: "globe", label: "3D 球体" },
  ];

  const tileSolidBg = mode === "obsidian" ? "rgba(22, 22, 22, 0.92)" : "rgba(250, 250, 250, 0.94)";

  return (
    <div ref={containerRef} className="flex flex-1 flex-col justify-between gap-4">
      {/* Segmented Monochrome Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          role="tablist"
          aria-label="Aplo 视窗形态切换"
          className="inline-flex items-center rounded-full border border-[var(--ink-line)] p-0.5"
          style={{ backgroundColor: "var(--ink-surface-elevated, var(--ink-tag-bg))" }}
        >
          {tabs.map((tab) => {
            const active = formMode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFormMode(tab.id)}
                className="rounded-full px-3 py-1 text-[11.5px] font-medium tracking-[0.04em] transition-colors"
                style={{
                  backgroundColor: active ? "var(--ink-pill-active-bg)" : "transparent",
                  color: active ? "var(--ink-pill-active-fg)" : "var(--ink-muted)",
                }}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <span
          className="text-[10.5px] tracking-[0.08em] text-[var(--ink-muted)]"
          style={{ fontFamily: "var(--font-mono)" }}
        >
          ⌃⌘F 切换
        </span>
      </div>

      {/* Interactive Spatial Preview Viewport */}
      {formMode === "globe" ? (
        <div className="flex flex-1 flex-col justify-between gap-3">
          <div
            onPointerDown={onGlobePointerDown}
            onPointerMove={onGlobePointerMove}
            onPointerUp={onGlobePointerUp}
            onPointerCancel={onGlobePointerUp}
            className="relative flex min-h-[248px] flex-1 cursor-grab items-center justify-center overflow-hidden rounded-xl border border-[var(--ink-line)] select-none active:cursor-grabbing"
            style={{ backgroundColor: "var(--ink-surface-elevated, var(--ink-tag-bg))" }}
          >
            {/* Subtle Spherical Wireframe Meridians (pure monochrome SVG) */}
            <svg
              viewBox="-150 -124 300 248"
              className="pointer-events-none absolute inset-0 h-full w-full text-[var(--ink-line)]"
              aria-hidden="true"
            >
              <circle cx="0" cy="0" r="106" fill="none" stroke="currentColor" strokeWidth="0.9" />
              <ellipse
                cx="0"
                cy="0"
                rx="106"
                ry="34"
                fill="none"
                stroke="currentColor"
                strokeDasharray="3 4"
                strokeWidth="0.8"
              />
              <ellipse
                cx="0"
                cy="0"
                rx="48"
                ry="106"
                fill="none"
                stroke="currentColor"
                strokeDasharray="3 4"
                strokeWidth="0.8"
              />
            </svg>

            {/* 3D Projected Monochrome Tiles */}
            <div className="pointer-events-none relative h-[228px] w-[272px]">
              {projectedGlobe.map((node) => {
                const isFront = node.z > 0.26;
                const showLabel = node.z > 0.08;
                return (
                  <div
                    key={node.tile.id}
                    className="absolute top-1/2 left-1/2 flex flex-col items-center gap-1"
                    style={{
                      transform: `translate(-50%, -50%) translate3d(${node.sx.toFixed(1)}px, ${node.sy.toFixed(1)}px, 0) scale(${node.scale.toFixed(3)})`,
                      opacity: node.opacity,
                    }}
                  >
                    <div
                      className="flex h-8 w-8 items-center justify-center rounded-lg border"
                      style={{
                        backgroundColor: isFront ? "var(--ink-pill-active-bg)" : tileSolidBg,
                        color: isFront ? "var(--ink-pill-active-fg)" : "var(--ink-fg)",
                        borderColor: isFront ? "transparent" : "var(--ink-line)",
                      }}
                    >
                      <AppGlyph kind={node.tile.glyph} size={14} />
                    </div>
                    {showLabel && (
                      <span className="text-[9.5px] tracking-[0.04em] whitespace-nowrap text-[var(--ink-secondary)]">
                        {node.tile.label}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Directional Nudge Controls */}
            <div
              className="absolute right-3 bottom-3 flex items-center gap-1"
              onPointerDown={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                aria-label="向左旋转 3D 球体"
                onClick={() => setGlobeAngles((p) => ({ ...p, yaw: p.yaw - 0.55 }))}
                className="flex h-6 w-6 items-center justify-center rounded-full border border-[var(--ink-line)] text-[11px] text-[var(--ink-secondary)] transition-colors hover:border-[var(--ink-line-strong)] hover:text-[var(--ink-fg)]"
                style={{ backgroundColor: tileSolidBg }}
              >
                ←
              </button>
              <button
                type="button"
                aria-label="向右旋转 3D 球体"
                onClick={() => setGlobeAngles((p) => ({ ...p, yaw: p.yaw + 0.55 }))}
                className="flex h-6 w-6 items-center justify-center rounded-full border border-[var(--ink-line)] text-[11px] text-[var(--ink-secondary)] transition-colors hover:border-[var(--ink-line-strong)] hover:text-[var(--ink-fg)]"
                style={{ backgroundColor: tileSolidBg }}
              >
                →
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--ink-line)] pt-3 text-[11px] text-[var(--ink-muted)]">
            <span>无边框 3D 球体 · 触控板 / 方向键旋览</span>
            <span>拖拽或点按箭头旋览</span>
          </div>
        </div>
      ) : formMode === "fullscreen" ? (
        <div className="flex flex-1 flex-col justify-between gap-3">
          <div
            className="flex min-h-[248px] flex-1 flex-col justify-between rounded-xl border border-[var(--ink-line)] p-4"
            style={{ backgroundColor: "var(--ink-surface-elevated, var(--ink-tag-bg))" }}
          >
            {/* Minimal Fullscreen Search Capsule */}
            <div className="mx-auto flex w-44 items-center justify-center rounded-full border border-[var(--ink-line)] px-3 py-1 text-[10.5px] text-[var(--ink-muted)]">
              搜索应用、拼音或算式
            </div>

            {/* 4x3 Architectural Monochrome Grid */}
            <div className="grid grid-cols-4 gap-x-2 gap-y-3 py-3">
              {FULLSCREEN_PAGES[pageIndex].map((tile) => (
                <div key={tile.id} className="flex flex-col items-center gap-1">
                  <div
                    className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--ink-line)] text-[var(--ink-fg)] transition-transform duration-200 hover:-translate-y-0.5 hover:border-[var(--ink-line-strong)]"
                    style={{ backgroundColor: tileSolidBg }}
                  >
                    <AppGlyph kind={tile.glyph} size={15} />
                  </div>
                  <span className="truncate text-[10px] text-[var(--ink-secondary)]">
                    {tile.label}
                  </span>
                </div>
              ))}
            </div>

            {/* Interactive Page Dots */}
            <div className="flex items-center justify-center gap-2">
              {FULLSCREEN_PAGES.map((_, idx) => {
                const active = idx === pageIndex;
                return (
                  <button
                    key={idx}
                    type="button"
                    aria-label={`切换到第 ${idx + 1} 页`}
                    aria-pressed={active}
                    onClick={() => setPageIndex(idx)}
                    className="h-1.5 rounded-full transition-all"
                    style={{
                      width: active ? "18px" : "6px",
                      backgroundColor: active ? "var(--ink-fg)" : "var(--ink-line)",
                    }}
                  />
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--ink-line)] pt-3 text-[11px] text-[var(--ink-muted)]">
            <span>独立排布 · 隐藏程序坞</span>
            <span>全屏与小窗行列独立保存</span>
          </div>
        </div>
      ) : (
        <div className="flex flex-1 flex-col justify-between gap-3">
          {/* Monochrome macOS Desktop Wireframe with Floating Resizable Compact Panel */}
          <div
            className="relative flex min-h-[248px] flex-1 flex-col justify-between overflow-hidden rounded-xl border border-[var(--ink-line)]"
            style={{ backgroundColor: "var(--ink-surface-elevated, var(--ink-tag-bg))" }}
          >
            {/* Minimal Desktop Menu Bar */}
            <div className="flex items-center justify-between border-b border-[var(--ink-line)] px-3 py-1 text-[9.5px] text-[var(--ink-muted)]">
              <div className="flex items-center gap-2.5">
                <span className="font-medium text-[var(--ink-fg)]">Aplo</span>
                <span>访达</span>
                <span className="hidden sm:inline">文件</span>
              </div>
              <span style={{ fontFamily: "var(--font-mono)" }}>屏幕热角 · 0.35s</span>
            </div>

            {/* Floating Compact Panel */}
            <div className="flex flex-1 items-center justify-center p-3">
              <div
                className={`rounded-xl border border-[var(--ink-line-strong)] p-3 transition-all duration-300 ${
                  compactWide ? "w-full max-w-[332px]" : "w-full max-w-[248px]"
                }`}
                style={{ backgroundColor: tileSolidBg }}
              >
                <div className="mb-2.5 flex items-center justify-between gap-2 border-b border-[var(--ink-line)] pb-2">
                  <span className="text-[10.5px] text-[var(--ink-muted)]">
                    桌面小窗 · {compactWide ? "4×2" : "3×2"}
                  </span>
                  <button
                    type="button"
                    onClick={() => setCompactWide((prev) => !prev)}
                    className="rounded-full border border-[var(--ink-line)] px-2 py-0.5 text-[10px] text-[var(--ink-secondary)] transition-colors hover:border-[var(--ink-line-strong)] hover:text-[var(--ink-fg)]"
                  >
                    {compactWide ? "收窄尺寸" : "拉宽演示"}
                  </button>
                </div>

                <div
                  className={`grid gap-2.5 ${compactWide ? "grid-cols-4" : "grid-cols-3"}`}
                >
                  {FULLSCREEN_PAGES[0].slice(0, compactWide ? 8 : 6).map((tile) => (
                    <div key={tile.id} className="flex flex-col items-center gap-1">
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--ink-line)] text-[var(--ink-fg)]">
                        <AppGlyph kind={tile.glyph} size={14} />
                      </div>
                      <span className="truncate text-[9.5px] text-[var(--ink-secondary)]">
                        {tile.label}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Minimal Monochrome Desktop Dock */}
            <div className="flex justify-center pb-2">
              <div className="flex items-center gap-2 rounded-full border border-[var(--ink-line)] px-3 py-1">
                {([0, 1, 2, 3, 4] as const).map((dot) => (
                  <span
                    key={dot}
                    className="h-2.5 w-2.5 rounded-[3px] border border-[var(--ink-line)]"
                    style={{
                      backgroundColor: dot === 2 ? "var(--ink-fg)" : "transparent",
                    }}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--ink-line)] pt-3 text-[11px] text-[var(--ink-muted)]">
            <span>独立排布 · 可自由拖拽缩放</span>
            <span>不自动改写系统程序坞</span>
          </div>
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Stage 03: Order — Old Launchpad Migration + Live Undo/Redo & Snapshots     */
/* -------------------------------------------------------------------------- */

interface OrderTile {
  readonly id: string;
  readonly name: string;
  readonly glyph: GlyphKind;
  readonly isFolder?: boolean;
  readonly folderCount?: number;
}

interface OrderSnapshot {
  readonly items: readonly OrderTile[];
  readonly actionLabel: string;
  readonly highlightId: string | null;
}

const INITIAL_ORDER_TILES: readonly OrderTile[] = [
  { id: "finder", name: "访达", glyph: "finder" },
  { id: "safari", name: "Safari", glyph: "compass" },
  { id: "wechat", name: "微信", glyph: "chat" },
  { id: "terminal", name: "终端", glyph: "terminal" },
  { id: "notes", name: "备忘录", glyph: "notes" },
  { id: "folder-work", name: "效率工具", glyph: "folder", isFolder: true, folderCount: 4 },
];

const LEGACY_LAUNCHPAD_TILES: readonly OrderTile[] = [
  { id: "safari", name: "Safari", glyph: "compass" },
  { id: "notes", name: "备忘录", glyph: "notes" },
  { id: "finder", name: "访达", glyph: "finder" },
  { id: "folder-work", name: "其他（旧版）", glyph: "folder", isFolder: true, folderCount: 6 },
  { id: "wechat", name: "微信", glyph: "chat" },
  { id: "terminal", name: "终端", glyph: "terminal" },
];

function OrderStage({ mode }: { mode: InkMode }): JSX.Element {
  const [history, setHistory] = useState<readonly OrderSnapshot[]>([
    {
      items: INITIAL_ORDER_TILES,
      actionLabel: "当前网格布局（可点击操作体验 50 步撤销）",
      highlightId: null,
    },
  ]);
  const [historyIndex, setHistoryIndex] = useState(0);
  const [moveCursor, setMoveCursor] = useState(0);

  const current = history[historyIndex];
  const canUndo = historyIndex > 0;
  const canRedo = historyIndex < history.length - 1;

  const pushSnapshot = (next: OrderSnapshot) => {
    setHistory((prev) => {
      const sliced = prev.slice(0, historyIndex + 1);
      const updated = [...sliced, next];
      if (updated.length > 51) {
        return updated.slice(updated.length - 51);
      }
      return updated;
    });
    setHistoryIndex((prev) => Math.min(50, prev + 1));
  };

  const handleImportLegacy = () => {
    pushSnapshot({
      items: LEGACY_LAUNCHPAD_TILES,
      actionLabel: "已导入旧版 Launchpad SQLite 布局（导入前自动备份）",
      highlightId: "folder-work",
    });
  };

  const handleSampleMove = () => {
    const items = [...current.items];
    const stepKind = moveCursor % 3;
    setMoveCursor((c) => c + 1);

    if (stepKind === 0) {
      // Promote Terminal to slot 0
      const idx = items.findIndex((t) => t.id === "terminal");
      if (idx > 0) {
        const [moved] = items.splice(idx, 1);
        items.unshift(moved);
        pushSnapshot({
          items,
          actionLabel: "移动「终端」至首位",
          highlightId: "terminal",
        });
        return;
      }
    } else if (stepKind === 1) {
      // Move WeChat into folder count increment / reorder
      const idx = items.findIndex((t) => t.id === "folder-work");
      if (idx >= 0) {
        const folder = items[idx];
        items[idx] = { ...folder, folderCount: (folder.folderCount ?? 4) + 1 };
        // Swap slot 1 and slot 2 to visually reflect batch organize
        const tmp = items[1];
        items[1] = items[2];
        items[2] = tmp;
        pushSnapshot({
          items,
          actionLabel: `多选归入「${folder.name}」（共 ${items[idx].folderCount} 项）`,
          highlightId: "folder-work",
        });
        return;
      }
    }

    // Fallback: rotate first 4 tiles cleanly
    const [first] = items.splice(0, 1);
    items.splice(3, 0, first);
    pushSnapshot({
      items,
      actionLabel: `调整「${first.name}」至第 4 位`,
      highlightId: first.id,
    });
  };

  const handleTileClick = (tileIndex: number) => {
    const items = [...current.items];
    const targetIdx = tileIndex === 0 ? 1 : tileIndex - 1;
    const clicked = items[tileIndex];
    const swapped = items[targetIdx];
    items[tileIndex] = swapped;
    items[targetIdx] = clicked;
    pushSnapshot({
      items,
      actionLabel: `将「${clicked.name}」与「${swapped.name}」互换位置`,
      highlightId: clicked.id,
    });
  };

  const handleUndo = () => {
    if (!canUndo) return;
    setHistoryIndex((i) => Math.max(0, i - 1));
  };

  const handleRedo = () => {
    if (!canRedo) return;
    setHistoryIndex((i) => Math.min(history.length - 1, i + 1));
  };

  const tileBg = mode === "obsidian" ? "rgba(22, 22, 22, 0.88)" : "rgba(250, 250, 250, 0.90)";

  return (
    <div className="flex flex-1 flex-col justify-between gap-4">
      <div className="flex flex-col gap-3">
        {/* Top Action Bar */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={handleImportLegacy}
            className="rounded-full border border-[var(--ink-line)] px-2.5 py-1 text-[11px] text-[var(--ink-fg)] transition-colors hover:border-[var(--ink-line-strong)] hover:bg-[var(--ink-tag-bg)]"
          >
            导入旧版 Launchpad
          </button>
          <button
            type="button"
            onClick={handleSampleMove}
            className="rounded-full px-2.5 py-1 text-[11px] font-medium transition-opacity hover:opacity-85"
            style={{
              backgroundColor: "var(--ink-pill-active-bg)",
              color: "var(--ink-pill-active-fg)",
            }}
          >
            移动示例项
          </button>
          <button
            type="button"
            disabled={!canUndo}
            onClick={handleUndo}
            className="rounded-full border border-[var(--ink-line)] px-2.5 py-1 text-[11px] transition-colors disabled:cursor-not-allowed disabled:opacity-35 hover:enabled:border-[var(--ink-line-strong)] hover:enabled:text-[var(--ink-fg)]"
            style={{
              fontFamily: "var(--font-mono)",
              color: "var(--ink-secondary)",
            }}
          >
            ⌘Z 撤销
          </button>
          <button
            type="button"
            disabled={!canRedo}
            onClick={handleRedo}
            className="rounded-full border border-[var(--ink-line)] px-2.5 py-1 text-[11px] transition-colors disabled:cursor-not-allowed disabled:opacity-35 hover:enabled:border-[var(--ink-line-strong)] hover:enabled:text-[var(--ink-fg)]"
            style={{
              fontFamily: "var(--font-mono)",
              color: "var(--ink-secondary)",
            }}
          >
            ⇧⌘Z 重做
          </button>
        </div>

        {/* History Stack Readout */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-y border-[var(--ink-line)] py-2 text-[11px]">
          <span className="truncate text-[var(--ink-secondary)]">{current.actionLabel}</span>
          <span
            className="shrink-0 text-[var(--ink-muted)] tabular-nums"
            style={{ fontFamily: "var(--font-mono)" }}
          >
            历史 {historyIndex} / 50
          </span>
        </div>

        {/* Interactive Monochrome 3x2 Grid + Folder */}
        <div className="grid grid-cols-3 gap-2.5">
          {current.items.map((tile, idx) => {
            const highlighted = current.highlightId === tile.id;
            return (
              <button
                key={tile.id}
                type="button"
                onClick={() => handleTileClick(idx)}
                className="group flex flex-col items-start justify-between gap-2.5 rounded-xl border p-3 text-left transition-all duration-200 hover:border-[var(--ink-line-strong)]"
                style={{
                  backgroundColor: tileBg,
                  borderColor: highlighted ? "var(--ink-line-strong)" : "var(--ink-line)",
                }}
              >
                <div className="flex w-full items-center justify-between">
                  {tile.isFolder ? (
                    <span className="grid h-7 w-7 grid-cols-2 gap-0.5 rounded-md border border-[var(--ink-line)] p-1">
                      <span className="rounded-[1.5px] bg-[var(--ink-fg)] opacity-80" />
                      <span className="rounded-[1.5px] bg-[var(--ink-fg)] opacity-45" />
                      <span className="rounded-[1.5px] bg-[var(--ink-fg)] opacity-35" />
                      <span className="rounded-[1.5px] bg-[var(--ink-fg)] opacity-65" />
                    </span>
                  ) : (
                    <span className="flex h-7 w-7 items-center justify-center rounded-md border border-[var(--ink-line)] text-[var(--ink-fg)]">
                      <AppGlyph kind={tile.glyph} size={14} />
                    </span>
                  )}
                  <span
                    className="text-[10px] text-[var(--ink-muted)] tabular-nums"
                    style={{ fontFamily: "var(--font-mono)" }}
                  >
                    0{idx + 1}
                  </span>
                </div>

                <div className="w-full min-w-0">
                  <p className="truncate text-[12px] font-medium text-[var(--ink-fg)]">
                    {tile.name}
                  </p>
                  <p className="truncate text-[10px] text-[var(--ink-muted)]">
                    {tile.isFolder ? `文件夹 · ${tile.folderCount ?? 4} 项` : "点按移位"}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Bottom Quiet Snapshot Strip */}
      <div className="flex flex-col gap-1 border-t border-[var(--ink-line)] pt-3 text-[11px] text-[var(--ink-muted)]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[var(--ink-secondary)]">
            最近 20 份自动备份 + 手动快照 · 支持双布局预览恢复
          </span>
          <span style={{ fontFamily: "var(--font-mono)" }}>SQLite · .lmy · .zip</span>
        </div>
        <span>旧版导入仅读取系统旧版 Launchpad 数据库（不支持 LaunchNext Data.store）</span>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Stage 04: Purity — Native Swift & Zero-Permission Architectural Spec       */
/* -------------------------------------------------------------------------- */

interface SpecRow {
  readonly label: string;
  readonly value: string;
  readonly mono?: boolean;
}

const ARCHITECTURAL_SPECS: readonly SpecRow[] = [
  {
    label: "架构",
    value: "原生 Swift · SwiftUI / AppKit（非 Electron）",
  },
  {
    label: "内存回收",
    value: "收起待机自动收缩可重建图标与 3D 缓存",
  },
  {
    label: "系统权限",
    value: "0 项（不索要辅助功能、不索要完全磁盘访问）",
  },
  {
    label: "后台与联网",
    value: "不添开机自启 · 仅手动检查更新时访问 GitHub",
  },
  {
    label: "数据位置",
    value: "~/Library/Application Support/简启/layout.json",
    mono: true,
  },
];

function PurityStage(): JSX.Element {
  return (
    <div className="flex flex-1 flex-col justify-between gap-5">
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] tracking-[0.16em] text-[var(--ink-muted)]">
            原生边界与隐私承诺
          </span>
          <span
            className="text-[10.5px] tracking-[0.08em] text-[var(--ink-muted)]"
            style={{ fontFamily: "var(--font-mono)" }}
          >
            ZERO TELEMETRY
          </span>
        </div>

        <dl className="divide-y divide-[var(--ink-line)] border-y border-[var(--ink-line)]">
          {ARCHITECTURAL_SPECS.map((row) => (
            <div
              key={row.label}
              className="grid grid-cols-1 gap-1 py-3.5 sm:grid-cols-[100px_minmax(0,1fr)] sm:items-baseline sm:gap-4"
            >
              <dt className="text-[11.5px] tracking-[0.08em] text-[var(--ink-muted)]">
                {row.label}
              </dt>
              <dd
                className={`text-[13px] leading-[1.6] text-[var(--ink-fg)] ${
                  row.mono ? "break-all text-[12px]" : ""
                }`}
                style={row.mono ? { fontFamily: "var(--font-mono)" } : undefined}
              >
                {row.value}
              </dd>
            </div>
          ))}
        </dl>
      </div>

      {/* Calm Monochrome Architectural Metadata Footer */}
      <div className="grid grid-cols-1 gap-2.5 border-t border-[var(--ink-line)] pt-3.5 text-[11px] sm:grid-cols-3 sm:gap-4">
        <div className="min-w-0">
          <p className="text-[10px] tracking-[0.12em] text-[var(--ink-muted)]">偏好域</p>
          <p
            className="mt-0.5 truncate text-[11px] text-[var(--ink-secondary)]"
            style={{ fontFamily: "var(--font-mono)" }}
          >
            local.jianqi.SimpleLauncher
          </p>
        </div>
        <div className="min-w-0 sm:border-l sm:border-[var(--ink-line)] sm:pl-4">
          <p className="text-[10px] tracking-[0.12em] text-[var(--ink-muted)]">目录监听</p>
          <p className="mt-0.5 text-[11px] text-[var(--ink-secondary)]">
            FSEvents + 20s 限频扫描
          </p>
        </div>
        <div className="min-w-0 sm:border-l sm:border-[var(--ink-line)] sm:pl-4">
          <p className="text-[10px] tracking-[0.12em] text-[var(--ink-muted)]">搜索隐私</p>
          <p className="mt-0.5 text-[11px] text-[var(--ink-secondary)]">
            不记录搜索 · 不上传本机偏好
          </p>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Unified Monochrome macOS Glass Instrument Stage                            */
/* -------------------------------------------------------------------------- */

export function MonochromeStage({
  activeIndex,
  mode,
}: {
  activeIndex: number;
  mode: InkMode;
}): JSX.Element {
  const safeIndex = Math.max(0, Math.min(HIGHLIGHTS.length - 1, activeIndex));
  const chapter = HIGHLIGHTS[safeIndex];

  const stageShadow =
    mode === "obsidian"
      ? "var(--ink-shadow, 0 28px 72px -34px rgba(0, 0, 0, 0.85), inset 0 1px 0 rgba(255, 255, 255, 0.08))"
      : "var(--ink-shadow, 0 24px 64px -32px rgba(0, 0, 0, 0.14), inset 0 1px 0 rgba(255, 255, 255, 0.65))";

  return (
    <div
      data-ink-mode={mode}
      data-stage-index={safeIndex}
      className="flex min-h-[420px] w-full flex-col overflow-hidden rounded-2xl border border-[var(--ink-line)] sm:min-h-[460px]"
      style={{
        backgroundColor: "var(--ink-surface-bg, var(--ink-pill-bg))",
        boxShadow: stageShadow,
      }}
    >
      {/* Monochrome macOS Instrument Title Bar */}
      <div className="flex items-center justify-between gap-3 border-b border-[var(--ink-line)] px-4 py-3 sm:px-5">
        <div className="flex items-center gap-1.5" aria-hidden="true">
          <span
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: "var(--ink-fg)", opacity: 0.34 }}
          />
          <span
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: "var(--ink-fg)", opacity: 0.2 }}
          />
          <span
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: "var(--ink-fg)", opacity: 0.1 }}
          />
        </div>

        <div className="flex min-w-0 items-baseline gap-2">
          <span
            className="shrink-0 text-[10.5px] tracking-[0.12em] text-[var(--ink-muted)]"
            style={{ fontFamily: "var(--font-mono)" }}
          >
            {chapter.num}
          </span>
          <span
            className="shrink-0 text-[12px] font-medium tracking-[0.1em] text-[var(--ink-fg)]"
            style={{ fontFamily: "var(--font-serif)" }}
          >
            {chapter.seal}
          </span>
          <span className="hidden h-2.5 w-px shrink-0 bg-[var(--ink-line)] sm:inline-block" aria-hidden="true" />
          <span className="hidden truncate text-[12px] text-[var(--ink-secondary)] sm:inline">
            {chapter.title}
          </span>
        </div>

        <span
          className="shrink-0 text-[10px] tracking-[0.14em] text-[var(--ink-muted)]"
          style={{ fontFamily: "var(--font-mono)" }}
        >
          APLO
        </span>
      </div>

      {/* Active Monochrome Interactive Interior */}
      <div className="flex flex-1 flex-col p-4 sm:p-6">
        {safeIndex === 0 && <SpeedStage />}
        {safeIndex === 1 && <FormsStage mode={mode} />}
        {safeIndex === 2 && <OrderStage mode={mode} />}
        {safeIndex === 3 && <PurityStage />}
      </div>
    </div>
  );
}
