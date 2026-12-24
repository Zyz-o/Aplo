import { Popover as BasePopover } from "@base-ui/react/popover";
import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { cn } from "@/lib/utils";

export const Popover = BasePopover.Root;
export const PopoverTrigger = BasePopover.Trigger;
export const PopoverClose = BasePopover.Close;
export const PopoverTitle = BasePopover.Title;
export const PopoverDescription = BasePopover.Description;

export interface PopoverContentProps extends ComponentPropsWithoutRef<typeof BasePopover.Popup> {
  side?: "top" | "bottom" | "left" | "right";
  align?: "start" | "center" | "end";
  sideOffset?: number;
  children: ReactNode;
}

export function PopoverContent({
  side = "bottom",
  align = "center",
  sideOffset = 8,
  className,
  children,
  ...props
}: PopoverContentProps) {
  return (
    <BasePopover.Portal>
      <BasePopover.Positioner side={side} align={align} sideOffset={sideOffset} className="z-50">
        <BasePopover.Popup
          data-continuous-corner="true"
          className={cn(
            "w-80 max-w-[calc(100vw-32px)] rounded-[16px] p-4",
            "bg-[var(--bg-surface)] text-[var(--fg-primary)]",
            "border border-[var(--border-strong)] shadow-[var(--shadow-elevated)]",
            "transition-[opacity,transform] duration-[180ms] ease-[var(--ease-enter)]",
            "data-[starting-style]:opacity-0 data-[starting-style]:scale-[0.96]",
            "data-[ending-style]:opacity-0 data-[ending-style]:scale-[0.97] data-[ending-style]:duration-[120ms]",
            className
          )}
          {...props}
        >
          {children}
        </BasePopover.Popup>
      </BasePopover.Positioner>
    </BasePopover.Portal>
  );
}
