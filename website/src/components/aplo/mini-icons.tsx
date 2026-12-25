import { cn } from "@/lib/utils";

export type VectorIconId =
  | "cal"
  | "remind"
  | "mail"
  | "docs"
  | "sheet"
  | "key"
  | "free"
  | "dict"
  | "wechat"
  | "spark"
  | "meet"
  | "paperplane"
  | "hash"
  | "voice"
  | "podcast"
  | "play"
  | "scissors"
  | "film"
  | "radio"
  | "wave"
  | "rec"
  | "code"
  | "xcode"
  | "git"
  | "container"
  | "braces"
  | "arc"
  | "pulse"
  | "calc"
  | "shot"
  | "archive"
  | "cloud"
  | "keychain"
  | "clock"
  | "settings"
  | "map"
  | "weather"
  | "watch"
  | "book"
  | "home"
  | "mic"
  | "photos"
  | "chess"
  | "star";

interface PaletteDef {
  bg: string;
  glyph: (id: VectorIconId) => React.ReactNode;
}

function renderGlyph(id: VectorIconId) {
  switch (id) {
    case "cal":
      return (
        <svg viewBox="0 0 24 24" className="h-[68%] w-[68%]" fill="none">
          <rect x="3" y="4" width="18" height="17" rx="4" fill="#FFFFFF" />
          <path d="M3 8a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4v1.5H3V8Z" fill="#E11D48" />
          <text x="12" y="17.8" textAnchor="middle" fill="#0F172A" fontSize="9" fontWeight="800" fontFamily="ui-sans-serif,-apple-system,sans-serif">
            25
          </text>
        </svg>
      );
    case "remind":
      return (
        <svg viewBox="0 0 24 24" className="h-[62%] w-[62%]" fill="none" stroke="#fff" strokeWidth="2.1" strokeLinecap="round">
          <circle cx="6.5" cy="7.5" r="1.4" fill="#fff" stroke="none" />
          <path d="M10.5 7.5h8" />
          <circle cx="6.5" cy="12" r="1.4" fill="#fff" stroke="none" />
          <path d="M10.5 12h8" />
          <circle cx="6.5" cy="16.5" r="1.4" fill="#fff" stroke="none" />
          <path d="M10.5 16.5h6" />
        </svg>
      );
    case "mail":
    case "spark":
      return (
        <svg viewBox="0 0 24 24" className="h-[60%] w-[60%]" fill="none" stroke="#fff" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3.2" y="5.5" width="17.6" height="13" rx="3" fill="rgba(255,255,255,0.16)" />
          <path d="M4.2 7.2 12 13l7.8-5.8" />
        </svg>
      );
    case "docs":
      return (
        <svg viewBox="0 0 24 24" className="h-[62%] w-[62%]" fill="none">
          <rect x="5" y="3.5" width="14" height="17" rx="3" fill="rgba(255,255,255,0.94)" />
          <path d="M8.5 9h7M8.5 12.5h7M8.5 16h4.5" stroke="#B45309" strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      );
    case "sheet":
      return (
        <svg viewBox="0 0 24 24" className="h-[62%] w-[62%]" fill="none">
          <rect x="4.5" y="5" width="3.5" height="14" rx="1.4" fill="rgba(255,255,255,0.65)" />
          <rect x="10.2" y="9" width="3.5" height="10" rx="1.4" fill="rgba(255,255,255,0.85)" />
          <rect x="16" y="4" width="3.5" height="15" rx="1.4" fill="#FFFFFF" />
        </svg>
      );
    case "key":
      return (
        <svg viewBox="0 0 24 24" className="h-[62%] w-[62%]" fill="none" stroke="#fff" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3.5" y="4.5" width="17" height="11.5" rx="2.5" fill="rgba(255,255,255,0.16)" />
          <path d="M12 16v3.5M8.5 19.5h7" />
          <path d="m8 11.5 2.5-2.5 2.5 2 3-3" />
        </svg>
      );
    case "free":
      return (
        <svg viewBox="0 0 24 24" className="h-[62%] w-[62%]" fill="none" stroke="#fff" strokeWidth="2.1" strokeLinecap="round">
          <path d="M5 14c1.5-5 5-7 7.5-3.5s5.5 2 6.5-2.5" />
          <circle cx="5.5" cy="14" r="1.6" fill="#fff" stroke="none" />
          <circle cx="19" cy="8" r="1.6" fill="#fff" stroke="none" />
        </svg>
      );
    case "dict":
      return (
        <svg viewBox="0 0 24 24" className="h-[62%] w-[62%]" fill="none">
          <path d="M5 5.2A2.2 2.2 0 0 1 7.2 3H18v18H7.2A2.2 2.2 0 0 1 5 18.8V5.2Z" fill="rgba(255,255,255,0.92)" />
          <path d="M5 17.5h13" stroke="#9F1239" strokeWidth="1.5" />
          <path d="M10.5 7.5 8.5 13h1.4l.4-1.3h2.4l.4 1.3h1.4l-2-5.5h-2Z" fill="#9F1239" />
        </svg>
      );
    case "wechat":
      return (
        <svg viewBox="0 0 24 24" className="h-[64%] w-[64%]" fill="none">
          <path d="M9.5 5.5c-3.4 0-6 2.1-6 4.8 0 1.4.7 2.6 1.9 3.5l-.5 1.8 1.9-.9c.8.3 1.7.4 2.7.4 3.4 0 6-2.1 6-4.8s-2.6-4.8-6-4.8Z" fill="rgba(255,255,255,0.92)" />
          <path d="M15.2 10.8c-2.6 0-4.7 1.7-4.7 3.7 0 2.1 2.1 3.7 4.7 3.7.7 0 1.4-.1 2-.3l1.5.7-.4-1.4c.9-.7 1.5-1.7 1.5-2.7 0-2-2.1-3.7-4.6-3.7Z" fill="#FFFFFF" opacity="0.96" />
        </svg>
      );
    case "meet":
      return (
        <svg viewBox="0 0 24 24" className="h-[60%] w-[60%]" fill="none">
          <rect x="3.5" y="7" width="11.5" height="10" rx="2.8" fill="#fff" />
          <path d="M16.2 10.5 20.5 8v8l-4.3-2.5v-3Z" fill="rgba(255,255,255,0.9)" />
        </svg>
      );
    case "paperplane":
      return (
        <svg viewBox="0 0 24 24" className="h-[58%] w-[58%]" fill="none">
          <path d="M20.2 4.8 3.6 11.4l6 2.1 2.1 6 8.5-14.7Z" fill="#fff" />
          <path d="m9.6 13.5 10.6-8.7" stroke="#0369A1" strokeWidth="1.2" opacity="0.4" />
        </svg>
      );
    case "hash":
      return (
        <svg viewBox="0 0 24 24" className="h-[56%] w-[56%]" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round">
          <path d="M9.5 4.5 7.5 19.5M16.5 4.5l-2 15M4.5 9h15M3.5 15h15" />
        </svg>
      );
    case "voice":
      return (
        <svg viewBox="0 0 24 24" className="h-[60%] w-[60%]" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round">
          <circle cx="12" cy="12" r="3" fill="#fff" stroke="none" />
          <path d="M7.2 8.2a6.4 6.4 0 0 0 0 7.6M16.8 8.2a6.4 6.4 0 0 1 0 7.6" />
        </svg>
      );
    case "podcast":
      return (
        <svg viewBox="0 0 24 24" className="h-[62%] w-[62%]" fill="none" stroke="#fff" strokeWidth="1.9" strokeLinecap="round">
          <circle cx="12" cy="10.5" r="2.1" fill="#fff" stroke="none" />
          <path d="M12 13v6.5" />
          <path d="M7.8 14a5.5 5.5 0 1 1 8.4 0" opacity="0.88" />
          <path d="M5.2 16a8.2 8.2 0 1 1 13.6 0" opacity="0.45" />
        </svg>
      );
    case "play":
      return (
        <svg viewBox="0 0 24 24" className="h-[54%] w-[54%]" fill="none">
          <path d="M8.5 6.3a1 1 0 0 1 1.5-.86l8.6 5.7a1 1 0 0 1 0 1.72l-8.6 5.7A1 1 0 0 1 8.5 17.7V6.3Z" fill="#fff" />
        </svg>
      );
    case "scissors":
      return (
        <svg viewBox="0 0 24 24" className="h-[58%] w-[58%]" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round">
          <circle cx="7" cy="7.5" r="2.5" />
          <circle cx="7" cy="16.5" r="2.5" />
          <path d="M9.2 9.2 19 16.5M9.2 14.8 19 7.5" />
        </svg>
      );
    case "film":
      return (
        <svg viewBox="0 0 24 24" className="h-[60%] w-[60%]" fill="none" stroke="#fff" strokeWidth="1.9" strokeLinejoin="round">
          <rect x="4" y="5" width="16" height="14" rx="2.8" fill="rgba(255,255,255,0.16)" />
          <path d="M8 5v14M16 5v14M4 12h16" opacity="0.85" />
        </svg>
      );
    case "radio":
    case "wave":
      return (
        <svg viewBox="0 0 24 24" className="h-[60%] w-[60%]" fill="none" stroke="#fff" strokeWidth="2.1" strokeLinecap="round">
          <path d="M4.5 12v0M8 8.5v7M12 5.5v13M16 9v6M19.5 12v0" />
        </svg>
      );
    case "rec":
      return (
        <svg viewBox="0 0 24 24" className="h-[60%] w-[60%]" fill="none">
          <circle cx="12" cy="12" r="7.5" stroke="#fff" strokeWidth="1.8" opacity="0.55" />
          <circle cx="12" cy="12" r="4.2" fill="#F43F5E" />
        </svg>
      );
    case "code":
      return (
        <svg viewBox="0 0 24 24" className="h-[62%] w-[62%]" fill="none" stroke="#fff" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
          <path d="m8.5 8-4 4 4 4M15.5 8l4 4-4 4M13.2 6.5l-2.4 11" />
        </svg>
      );
    case "xcode":
      return (
        <svg viewBox="0 0 24 24" className="h-[60%] w-[60%]" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="m14.5 6.5 3 3-8.5 8.5-3-3 8.5-8.5Z" fill="rgba(255,255,255,0.22)" />
          <path d="m12.5 4.5 7 7" />
        </svg>
      );
    case "git":
      return (
        <svg viewBox="0 0 24 24" className="h-[58%] w-[58%]" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round">
          <circle cx="7.5" cy="6.5" r="2" fill="#fff" />
          <circle cx="7.5" cy="17.5" r="2" fill="#fff" />
          <circle cx="16.5" cy="10.5" r="2" fill="#fff" />
          <path d="M7.5 8.5v7M16.5 12.5c0 2.8-2.8 3-7 3" />
        </svg>
      );
    case "container":
      return (
        <svg viewBox="0 0 24 24" className="h-[60%] w-[60%]" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinejoin="round">
          <path d="M12 4 4.5 8.2v7.6L12 20l7.5-4.2V8.2L12 4Z" fill="rgba(255,255,255,0.16)" />
          <path d="M4.5 8.2 12 12.4l7.5-4.2M12 12.4V20" />
        </svg>
      );
    case "braces":
      return (
        <svg viewBox="0 0 24 24" className="h-[58%] w-[58%]" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M9 5.5c-2 0-2 2-2 4 0 1.4-1 2.5-2 2.5 1 0 2 1.1 2 2.5 0 2 0 4 2 4M15 5.5c2 0 2 2 2 4 0 1.4 1 2.5 2 2.5-1 0-2 1.1-2 2.5 0 2 0 4-2 4" />
        </svg>
      );
    case "arc":
      return (
        <svg viewBox="0 0 24 24" className="h-[62%] w-[62%]" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round">
          <path d="M6.5 17.5C7 10 9.5 6 12 6s5 4 5.5 11.5" />
          <path d="M8.5 14h7" opacity="0.85" />
        </svg>
      );
    case "pulse":
      return (
        <svg viewBox="0 0 24 24" className="h-[62%] w-[62%]" fill="none" stroke="#34D399" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 12h3.5l2.2-5 3.6 10 2.5-5H21" />
        </svg>
      );
    case "calc":
      return (
        <svg viewBox="0 0 24 24" className="h-[62%] w-[62%]" fill="none">
          <rect x="4" y="3.5" width="16" height="17" rx="3.2" fill="rgba(255,255,255,0.16)" stroke="rgba(255,255,255,0.6)" strokeWidth="1.4" />
          <path d="M7.5 8h9" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="8.5" cy="12.5" r="1.1" fill="#fff" />
          <circle cx="12" cy="12.5" r="1.1" fill="#fff" />
          <circle cx="15.5" cy="12.5" r="1.1" fill="#FBBF24" />
          <circle cx="8.5" cy="16" r="1.1" fill="#fff" />
          <circle cx="12" cy="16" r="1.1" fill="#fff" />
          <rect x="14.4" y="14.9" width="2.2" height="2.2" rx="0.6" fill="#FBBF24" />
        </svg>
      );
    case "shot":
      return (
        <svg viewBox="0 0 24 24" className="h-[60%] w-[60%]" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round">
          <path d="M5 9V6.5A1.5 1.5 0 0 1 6.5 5H9M15 5h2.5A1.5 1.5 0 0 1 19 6.5V9M19 15v2.5a1.5 1.5 0 0 1-1.5 1.5H15M9 19H6.5A1.5 1.5 0 0 1 5 17.5V15" />
          <circle cx="12" cy="12" r="2.2" fill="#fff" stroke="none" />
        </svg>
      );
    case "archive":
      return (
        <svg viewBox="0 0 24 24" className="h-[60%] w-[60%]" fill="none" stroke="#fff" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <rect x="4" y="5" width="16" height="4" rx="1.2" fill="rgba(255,255,255,0.22)" />
          <path d="M5.5 9v8.5A2 2 0 0 0 7.5 19.5h9a2 2 0 0 0 2-2V9M10 13h4" />
        </svg>
      );
    case "cloud":
      return (
        <svg viewBox="0 0 24 24" className="h-[62%] w-[62%]" fill="none">
          <path d="M7.5 17.5h9.2a3.8 3.8 0 0 0 .5-7.6A5.2 5.2 0 0 0 7.1 9a3.9 3.9 0 0 0 .4 8.5Z" fill="#fff" />
        </svg>
      );
    case "keychain":
      return (
        <svg viewBox="0 0 24 24" className="h-[58%] w-[58%]" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round">
          <circle cx="9" cy="12" r="3.8" />
          <path d="M12.8 12h7.2M17.5 12v3" />
        </svg>
      );
    case "clock":
    case "watch":
      return (
        <svg viewBox="0 0 24 24" className="h-[62%] w-[62%]" fill="none" stroke="#fff" strokeWidth="1.9" strokeLinecap="round">
          <circle cx="12" cy="12" r="7.5" fill="rgba(255,255,255,0.12)" />
          <path d="M12 8v4l2.8 2" />
        </svg>
      );
    case "settings":
      return (
        <svg viewBox="0 0 24 24" className="h-[62%] w-[62%]" fill="none" stroke="#fff" strokeWidth="1.9" strokeLinecap="round">
          <circle cx="12" cy="12" r="3.5" fill="rgba(255,255,255,0.22)" />
          <path d="M12 4v2.2M12 17.8V20M4 12h2.2M17.8 12H20M6.3 6.3l1.6 1.6M16.1 16.1l1.6 1.6M17.7 6.3l-1.6 1.6M7.9 16.1l-1.6 1.6" />
        </svg>
      );
    case "map":
      return (
        <svg viewBox="0 0 24 24" className="h-[60%] w-[60%]" fill="none" stroke="#fff" strokeWidth="1.9" strokeLinejoin="round">
          <path d="M4 6.5 9.5 4.5l5 2 5.5-2v13l-5.5 2-5-2-5.5 2v-13Z" fill="rgba(255,255,255,0.16)" />
          <path d="M9.5 4.5v13M14.5 6.5v13" />
        </svg>
      );
    case "weather":
      return (
        <svg viewBox="0 0 24 24" className="h-[64%] w-[64%]" fill="none">
          <circle cx="14.5" cy="9" r="3.8" fill="#FDE047" />
          <path d="M6.8 17.5h8.7a3.2 3.2 0 0 0 .3-6.4 4.4 4.4 0 0 0-8.4-.7 3.5 3.5 0 0 0-.6 7.1Z" fill="#fff" />
        </svg>
      );
    case "book":
      return (
        <svg viewBox="0 0 24 24" className="h-[60%] w-[60%]" fill="none" stroke="#fff" strokeWidth="1.9" strokeLinejoin="round">
          <path d="M12 6.5c-2.2-1.5-5-1.5-7.5 0v11.5c2.5-1.2 5.3-1.2 7.5 0 2.2-1.2 5-1.2 7.5 0V6.5c-2.5-1.5-5.3-1.5-7.5 0ZM12 6.5V18" fill="rgba(255,255,255,0.16)" />
        </svg>
      );
    case "home":
      return (
        <svg viewBox="0 0 24 24" className="h-[60%] w-[60%]" fill="none" stroke="#fff" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4.5 11.2 12 4.8l7.5 6.4V19a1.5 1.5 0 0 1-1.5 1.5h-12A1.5 1.5 0 0 1 4.5 19v-7.8Z" fill="rgba(255,255,255,0.18)" />
          <path d="M9.8 20.5v-5.5h4.4v5.5" />
        </svg>
      );
    case "mic":
      return (
        <svg viewBox="0 0 24 24" className="h-[60%] w-[60%]" fill="none" stroke="#fff" strokeWidth="1.9" strokeLinecap="round">
          <rect x="9" y="4.5" width="6" height="10" rx="3" fill="rgba(255,255,255,0.28)" />
          <path d="M6.5 11.5a5.5 5.5 0 0 0 11 0M12 17v3" />
        </svg>
      );
    case "photos":
      return (
        <svg viewBox="0 0 24 24" className="h-[72%] w-[72%]" fill="none">
          <ellipse cx="12" cy="7.6" rx="3.1" ry="4.4" fill="#F97316" opacity="0.88" />
          <ellipse cx="15.8" cy="10.4" rx="3.1" ry="4.4" transform="rotate(60 15.8 10.4)" fill="#EAB308" opacity="0.86" />
          <ellipse cx="15.2" cy="14.7" rx="3.1" ry="4.4" transform="rotate(120 15.2 14.7)" fill="#22C55E" opacity="0.86" />
          <ellipse cx="12" cy="16.4" rx="3.1" ry="4.4" fill="#06B6D4" opacity="0.86" />
          <ellipse cx="8.8" cy="14.7" rx="3.1" ry="4.4" transform="rotate(-120 8.8 14.7)" fill="#6366F1" opacity="0.86" />
          <ellipse cx="8.2" cy="10.4" rx="3.1" ry="4.4" transform="rotate(-60 8.2 10.4)" fill="#EC4899" opacity="0.88" />
        </svg>
      );
    case "chess":
      return (
        <svg viewBox="0 0 24 24" className="h-[60%] w-[60%]" fill="none" stroke="#fff" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 4.5 9 9l1.8 1.5L8 16h8l-2.8-5.5L15 9l-3-4.5Z" fill="rgba(255,255,255,0.22)" />
          <path d="M6.5 19.5h11" />
        </svg>
      );
    case "star":
      return (
        <svg viewBox="0 0 24 24" className="h-[58%] w-[58%]" fill="none">
          <path d="m12 4.2 2.3 4.8 5.2.7-3.8 3.7.9 5.2L12 16.1l-4.6 2.5.9-5.2-3.8-3.7 5.2-.7L12 4.2Z" fill="#fff" />
        </svg>
      );
  }
}

const DEFAULT_PALETTE: PaletteDef = {
  bg: "linear-gradient(145deg, #475569, #1E293B)",
  glyph: renderGlyph,
};

export function VectorAppIcon({
  icon,
  bg,
  large = false,
  className,
}: {
  icon: VectorIconId;
  bg: string;
  large?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "aplo-squircle-clip relative flex items-center justify-center overflow-hidden select-none",
        large
          ? "h-12 w-12 sm:h-14 sm:w-14 shadow-[0_10px_22px_-6px_rgba(0,0,0,0.36),inset_0_1px_0_rgba(255,255,255,0.48)]"
          : "h-full w-full shadow-[0_3px_8px_rgba(0,0,0,0.28),inset_0_0.75px_0_rgba(255,255,255,0.48)]",
        className
      )}
      style={{ background: bg || DEFAULT_PALETTE.bg }}
    >
      {/* Subtle optical top glass sheen */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "linear-gradient(180deg, rgba(255,255,255,0.32) 0%, rgba(255,255,255,0.04) 44%, rgba(0,0,0,0.14) 100%)",
        }}
      />
      <span className="relative z-10 flex h-full w-full items-center justify-center">
        {renderGlyph(icon)}
      </span>
    </div>
  );
}
