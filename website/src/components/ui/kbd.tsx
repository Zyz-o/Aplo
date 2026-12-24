import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export interface KbdProps extends HTMLAttributes<HTMLElement> {
  active?: boolean;
  size?: "sm" | "md";
}

export function Kbd({ active = false, size = "md", className, ...props }: KbdProps) {
  return (
    <kbd
      data-active={active ? "true" : undefined}
      data-continuous-corner="true"
      className={cn(
        "keycap-3d inline-flex items-center justify-center font-mono font-semibold text-[var(--fg-primary)] select-none",
        size === "sm" ? "h-6 min-w-6 px-1.5 text-[11px] rounded-[6px]" : "h-8 min-w-8 px-2 text-xs rounded-[8px]",
        className
      )}
      {...props}
    />
  );
}
