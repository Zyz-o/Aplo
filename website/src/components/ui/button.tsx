import { forwardRef, useCallback, useEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { Check, Copy } from "lucide-react";
import { useConcentricRadius } from "./surface";
import { cn } from "@/lib/utils";

export const buttonVariants = cva(
  [
    "inline-flex items-center justify-center gap-2 whitespace-nowrap font-medium select-none",
    "focus-visible:outline-none focus-visible:shadow-[var(--ring-focus)]",
    "disabled:pointer-events-none disabled:opacity-45",
    "continuous-corner",
  ].join(" "),
  {
    variants: {
      variant: {
        accent: "btn-tactile-accent",
        tactile: "btn-tactile-neutral text-[var(--fg-primary)]",
        glass:
          "liquid-glass text-[var(--fg-primary)] [@media(hover:hover)_and_(pointer:fine)]:hover:border-[var(--border-strong)] active:scale-[0.97] transition-[transform,border-color] duration-[160ms] ease-[var(--ease-out)]",
        outline:
          "border border-[var(--border-strong)] bg-transparent text-[var(--fg-primary)] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[var(--bg-recessed)] active:scale-[0.97] transition-[transform,background-color,border-color] duration-[160ms] ease-[var(--ease-out)]",
        ghost:
          "bg-transparent text-[var(--fg-secondary)] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[var(--bg-recessed)] [@media(hover:hover)_and_(pointer:fine)]:hover:text-[var(--fg-primary)] active:scale-[0.97] transition-[transform,background-color,color] duration-[160ms] ease-[var(--ease-out)]",
        subtle:
          "bg-[var(--bg-recessed)] text-[var(--fg-primary)] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[var(--bg-recessed-hover)] active:scale-[0.97] transition-[transform,background-color] duration-[160ms] ease-[var(--ease-out)]",
        destructive:
          "bg-red-600 text-white border border-red-700 shadow-sm [@media(hover:hover)_and_(pointer:fine)]:hover:bg-red-500 active:scale-[0.97] transition-[transform,background-color] duration-[160ms] ease-[var(--ease-out)]",
      },
      size: {
        xs: "h-7 px-2 text-xs",
        sm: "h-8 px-3 text-xs",
        md: "h-10 px-4 text-sm",
        lg: "h-11 px-5 text-sm font-semibold",
        icon: "h-9 w-9 p-0",
        "icon-touch": "h-11 w-11 p-0",
      },
      pill: {
        true: "!rounded-full",
        false: "",
      },
    },
    defaultVariants: {
      variant: "tactile",
      size: "md",
      pill: false,
    },
  }
);

export interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  /** Override concentric corner radius if needed */
  radiusPx?: number;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant, size, pill, radiusPx, style, type = "button", ...props },
  ref
) {
  const autoRadius = useConcentricRadius(12);
  const resolvedRadius = pill ? undefined : (radiusPx ?? Math.min(autoRadius, 12));

  return (
    <button
      ref={ref}
      type={type}
      data-continuous-corner={pill ? undefined : "true"}
      className={cn(buttonVariants({ variant, size, pill }), className)}
      style={resolvedRadius !== undefined ? { borderRadius: `${resolvedRadius}px`, ...style } : style}
      {...props}
    />
  );
});

export interface CopyButtonProps extends Omit<ButtonProps, "onClick" | "children"> {
  value: string;
  label: string;
  copiedLabel: string;
  leadingIcon?: ReactNode;
}

/**
 * Vibe Design Tips #028 (Zero Layout Shift) + #011 (Overshoot confirmation micro-pop):
 * Locks the button's rendered width on press so switching from "Copy" to "Copied"
 * never nudges neighboring buttons or shifts layout.
 */
export function CopyButton({
  value,
  label,
  copiedLabel,
  leadingIcon,
  className,
  style,
  ...rest
}: CopyButtonProps) {
  const [copied, setCopied] = useState(false);
  const [lockedWidth, setLockedWidth] = useState<number | undefined>(undefined);
  const btnRef = useRef<HTMLButtonElement>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const handleCopy = useCallback(() => {
    if (btnRef.current) {
      setLockedWidth(Math.ceil(btnRef.current.getBoundingClientRect().width));
    }
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(value).catch(() => {});
    }
    setCopied(true);
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      setCopied(false);
      setLockedWidth(undefined);
    }, 1700);
  }, [value]);

  return (
    <Button
      ref={btnRef}
      onClick={handleCopy}
      className={cn("tabular-nums", className)}
      style={{
        minWidth: lockedWidth ? `${lockedWidth}px` : undefined,
        ...style,
      }}
      {...rest}
    >
      {copied ? (
        <span className="inline-flex items-center gap-1.5 text-[var(--accent-emerald)] animate-overshoot">
          <Check className="h-3.5 w-3.5 shrink-0" strokeWidth={2.4} />
          <span>{copiedLabel}</span>
        </span>
      ) : (
        <span className="inline-flex items-center gap-1.5">
          {leadingIcon ?? <Copy className="h-3.5 w-3.5 shrink-0 opacity-75" />}
          <span>{label}</span>
        </span>
      )}
    </Button>
  );
}
