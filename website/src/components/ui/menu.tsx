import { Menu as BaseMenu } from "@base-ui/react/menu";
import { ChevronRight } from "lucide-react";
import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Powered by @base-ui/react/menu with built-in safe-triangle submenu intent
 * (Vibe Design Tips #002 & #025).
 */
export const Menu = BaseMenu.Root;
export const MenuTrigger = BaseMenu.Trigger;
export const MenuSub = BaseMenu.SubmenuRoot;

export function MenuContent({
  side = "bottom",
  align = "end",
  sideOffset = 8,
  className,
  children,
  ...props
}: ComponentPropsWithoutRef<typeof BaseMenu.Popup> & {
  side?: "top" | "bottom" | "left" | "right";
  align?: "start" | "center" | "end";
  sideOffset?: number;
}) {
  return (
    <BaseMenu.Portal>
      <BaseMenu.Positioner side={side} align={align} sideOffset={sideOffset} className="z-50">
        <BaseMenu.Popup
          data-continuous-corner="true"
          className={cn(
            "min-w-[208px] rounded-[12px] p-1.5",
            "bg-[var(--bg-surface)] text-[var(--fg-primary)]",
            "border border-[var(--border-strong)] shadow-[var(--shadow-elevated)]",
            "origin-[var(--transform-origin)]",
            "transition-[opacity,transform] duration-[170ms] ease-[var(--ease-out)]",
            "data-[starting-style]:opacity-0 data-[starting-style]:scale-[0.96]",
            "data-[ending-style]:opacity-0 data-[ending-style]:scale-[0.97] data-[ending-style]:duration-[110ms] data-[ending-style]:ease-[var(--ease-out)] data-[ending-style]:pointer-events-none",
            className
          )}
          {...props}
        >
          {children}
        </BaseMenu.Popup>
      </BaseMenu.Positioner>
    </BaseMenu.Portal>
  );
}

export function MenuItem({
  className,
  ...props
}: ComponentPropsWithoutRef<typeof BaseMenu.Item>) {
  return (
    <BaseMenu.Item
      data-continuous-corner="true"
      className={cn(
        "flex min-h-[36px] items-center justify-between gap-3 rounded-[10px] px-2.5 py-2 text-xs font-medium",
        "text-[var(--fg-primary)] outline-none select-none cursor-pointer",
        "data-[highlighted]:bg-[var(--bg-recessed)] transition-colors duration-[120ms]",
        className
      )}
      {...props}
    />
  );
}

export function MenuSubTrigger({
  className,
  children,
  ...props
}: ComponentPropsWithoutRef<typeof BaseMenu.SubmenuTrigger> & { children: ReactNode }) {
  return (
    <BaseMenu.SubmenuTrigger
      data-continuous-corner="true"
      className={cn(
        "flex min-h-[36px] items-center justify-between gap-3 rounded-[10px] px-2.5 py-2 text-xs font-medium",
        "text-[var(--fg-primary)] outline-none select-none cursor-pointer",
        "data-[highlighted]:bg-[var(--bg-recessed)] data-[popup-open]:bg-[var(--bg-recessed)]",
        className
      )}
      {...props}
    >
      <span className="inline-flex items-center gap-2">{children}</span>
      <ChevronRight className="h-3.5 w-3.5 opacity-60" />
    </BaseMenu.SubmenuTrigger>
  );
}

export function MenuSeparator({ className }: { className?: string }) {
  return <BaseMenu.Separator className={cn("my-1 h-px bg-[var(--border-subtle)]", className)} />;
}
