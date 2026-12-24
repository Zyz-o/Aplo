import type { HTMLAttributes } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold leading-none tracking-tight tabular-nums continuous-corner",
  {
    variants: {
      variant: {
        neutral:
          "bg-[var(--bg-recessed)] text-[var(--fg-secondary)] border border-[var(--border-subtle)]",
        accent:
          "bg-[var(--accent-soft)] text-[var(--accent-primary)] border border-[var(--accent-border)]",
        cobalt:
          "bg-[var(--accent-secondary-soft)] text-[var(--accent-secondary)] border border-[color-mix(in_oklch,var(--accent-secondary)_32%,transparent)]",
        emerald:
          "bg-[color-mix(in_oklch,var(--accent-emerald)_14%,transparent)] text-[var(--accent-emerald)] border border-[color-mix(in_oklch,var(--accent-emerald)_32%,transparent)]",
      },
      size: {
        sm: "px-2 py-1 rounded-[8px]",
        md: "px-2.5 py-1.5 rounded-[8px]",
        pill: "px-3 py-1.5 rounded-full",
      },
    },
    defaultVariants: {
      variant: "neutral",
      size: "sm",
    },
  }
);

export interface BadgeProps
  extends HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, size, ...props }: BadgeProps) {
  return (
    <span
      data-continuous-corner={size === "pill" ? undefined : "true"}
      className={cn(badgeVariants({ variant, size }), className)}
      {...props}
    />
  );
}
