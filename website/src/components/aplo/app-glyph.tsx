import type { MockApp } from "@/lib/apps-data";
import { cn } from "@/lib/utils";

/**
 * Hidden global SVG clipPath defining a true Apple G2 continuous superellipse
 * (curvature exponent ~5) so app tiles have silky continuous corners in all browsers.
 */
export function SquircleClipDefs() {
  return (
    <svg width="0" height="0" className="pointer-events-none fixed" aria-hidden="true">
      <defs>
        <clipPath id="aplo-squircle-mask" clipPathUnits="objectBoundingBox">
          <path d="M 0.5,0 C 0.855,0 1,0.145 1,0.5 C 1,0.855 0.855,1 0.5,1 C 0.145,1 0,0.855 0,0.5 C 0,0.145 0.145,0 0.5,0 Z" />
        </clipPath>
      </defs>
    </svg>
  );
}

function GlyphSvg({ glyph }: { glyph: MockApp["glyph"] }) {
  switch (glyph) {
    case "finder":
      return (
        <svg viewBox="0 0 32 32" className="h-[58%] w-[58%]" fill="none">
          <rect x="5" y="6" width="22" height="20" rx="5" fill="rgba(255,255,255,0.20)" />
          <path d="M16 6c-1.8 5-2 10-.5 20" stroke="#fff" strokeWidth="2.1" strokeLinecap="round" />
          <circle cx="11.5" cy="13.5" r="1.5" fill="#fff" />
          <circle cx="20.5" cy="13.5" r="1.5" fill="#fff" />
          <path d="M11 19.5c2.8 2.4 7.2 2.4 10 0" stroke="#fff" strokeWidth="2.1" strokeLinecap="round" />
        </svg>
      );
    case "notes":
      return (
        <svg viewBox="0 0 32 32" className="h-[58%] w-[58%]" fill="none">
          <rect x="6" y="5" width="20" height="22" rx="4.5" fill="rgba(255,255,255,0.94)" />
          <path d="M6 9.5A4.5 4.5 0 0110.5 5h11A4.5 4.5 0 0126 9.5V11H6V9.5z" fill="#D97706" />
          <path d="M10 15.5h12M10 19.5h12M10 23.5h8" stroke="#94A3B8" strokeWidth="1.9" strokeLinecap="round" />
        </svg>
      );
    case "terminal":
      return (
        <svg viewBox="0 0 32 32" className="h-[58%] w-[58%]" fill="none" stroke="#fff" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
          <rect x="4" y="6" width="24" height="20" rx="4.5" fill="rgba(255,255,255,0.08)" stroke="rgba(255,255,255,0.46)" />
          <path d="M9.5 13l4 3.5-4 3.5" />
          <path d="M16.5 20h6" stroke="#34D399" />
        </svg>
      );
    case "safari":
      return (
        <svg viewBox="0 0 32 32" className="h-[58%] w-[58%]" fill="none" stroke="#fff" strokeWidth="2">
          <circle cx="16" cy="16" r="11" fill="rgba(255,255,255,0.16)" />
          <polygon points="20,12 17.4,17.4 12,20 14.6,14.6" fill="#fff" stroke="none" />
          <circle cx="16" cy="16" r="1.5" fill="#0284C7" stroke="none" />
        </svg>
      );
    case "xcode":
      return (
        <svg viewBox="0 0 32 32" className="h-[58%] w-[58%]" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="4" y="6" width="24" height="20" rx="4.5" fill="rgba(255,255,255,0.16)" />
          <path d="M11 13l-3 3 3 3M21 13l3 3-3 3M17.5 11.5l-3 9" />
        </svg>
      );
    case "calendar":
      return (
        <svg viewBox="0 0 32 32" className="h-[58%] w-[58%]" fill="none">
          <rect x="5" y="6" width="22" height="21" rx="4.5" fill="#fff" />
          <path d="M5 10.5A4.5 4.5 0 019.5 6h13A4.5 4.5 0 0127 10.5V12H5v-1.5z" fill="#E11D48" />
          <text x="16" y="23.5" textAnchor="middle" fill="#111827" fontSize="11" fontWeight="800">24</text>
        </svg>
      );
    case "mail":
      return (
        <svg viewBox="0 0 32 32" className="h-[58%] w-[58%]" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinejoin="round">
          <rect x="4" y="7.5" width="24" height="17" rx="4" fill="rgba(255,255,255,0.18)" />
          <path d="M5.5 9.5L16 17.5 26.5 9.5" />
        </svg>
      );
    case "reminders":
      return (
        <svg viewBox="0 0 32 32" className="h-[58%] w-[58%]" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round">
          <circle cx="10.5" cy="11.5" r="2" fill="#fff" stroke="none" />
          <path d="M15.5 11.5h9" />
          <circle cx="10.5" cy="20.5" r="2" fill="#fff" stroke="none" />
          <path d="M15.5 20.5h9" />
        </svg>
      );
    case "messages":
      return (
        <svg viewBox="0 0 32 32" className="h-[58%] w-[58%]" fill="none">
          <path d="M16 6.5c-5.8 0-10.5 4-10.5 9 0 2.3 1 4.4 2.7 6l-1.3 4 4.3-1.6c1.5.5 3.1.8 4.8.8 5.8 0 10.5-4 10.5-9.2s-4.7-9-10.5-9z" fill="#fff" />
        </svg>
      );
    case "canvas":
      return (
        <svg viewBox="0 0 32 32" className="h-[58%] w-[58%]" fill="none" stroke="#fff" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
          <path d="M16 6l9 18-9-4-9 4 9-18z" fill="rgba(255,255,255,0.22)" />
          <circle cx="16" cy="15" r="2" fill="#fff" />
        </svg>
      );
    case "music":
      return (
        <svg viewBox="0 0 32 32" className="h-[58%] w-[58%]" fill="none" stroke="#fff" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
          <path d="M13 22V9l11-2.5V19.5" />
          <circle cx="10" cy="22.5" r="3" fill="#fff" />
          <circle cx="21" cy="20" r="3" fill="#fff" />
        </svg>
      );
    case "git":
      return (
        <svg viewBox="0 0 32 32" className="h-[58%] w-[58%]" fill="none" stroke="#fff" strokeWidth="2.3" strokeLinecap="round">
          <circle cx="11" cy="9.5" r="2.5" fill="#fff" />
          <circle cx="11" cy="22.5" r="2.5" fill="#fff" />
          <circle cx="21" cy="14" r="2.5" fill="#fff" />
          <path d="M11 12v8M21 16.5c0 3.5-4 3.5-10 3.5" />
        </svg>
      );
    case "monitor":
      return (
        <svg viewBox="0 0 32 32" className="h-[58%] w-[58%]" fill="none" stroke="#34D399" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
          <rect x="4" y="6" width="24" height="20" rx="4.5" stroke="rgba(255,255,255,0.45)" fill="rgba(0,0,0,0.28)" />
          <path d="M7 17h4l2.5-6 4 11 2.5-5H25" />
        </svg>
      );
    case "photos":
      return (
        <svg viewBox="0 0 32 32" className="h-[58%] w-[58%]" fill="none">
          <circle cx="16" cy="11" r="4.8" fill="#FB7185" opacity="0.92" />
          <circle cx="20.6" cy="15.5" r="4.8" fill="#FBBF24" opacity="0.92" />
          <circle cx="18.6" cy="20.6" r="4.8" fill="#34D399" opacity="0.92" />
          <circle cx="13.2" cy="20.6" r="4.8" fill="#38BDF8" opacity="0.92" />
          <circle cx="11.4" cy="15.5" r="4.8" fill="#A78BFA" opacity="0.92" />
        </svg>
      );
    case "settings":
      return (
        <svg viewBox="0 0 32 32" className="h-[58%] w-[58%]" fill="none" stroke="#fff" strokeWidth="2.1" strokeLinecap="round">
          <circle cx="16" cy="16" r="4.5" fill="rgba(255,255,255,0.22)" />
          <path d="M16 6v3M16 23v3M6 16h3M23 16h3M8.9 8.9l2.1 2.1M21 21l2.1 2.1M23.1 8.9L21 11M11 21l-2.1 2.1" />
        </svg>
      );
  }
}

export function AppGlyph({
  app,
  size = "md",
  className,
}: {
  app: MockApp;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const dims =
    size === "sm" ? "h-8 w-8" : size === "lg" ? "h-14 w-14" : "h-12 w-12";

  return (
    <div
      className={cn(
        "aplo-squircle-clip relative flex shrink-0 items-center justify-center overflow-hidden shadow-md",
        dims,
        className
      )}
      style={{
        background: `linear-gradient(145deg, ${app.gradient[0]} 0%, ${app.gradient[1]} 100%)`,
      }}
    >
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "linear-gradient(180deg, rgba(255,255,255,0.28) 0%, rgba(255,255,255,0) 52%)",
        }}
      />
      <GlyphSvg glyph={app.glyph} />
    </div>
  );
}
