import { Tooltip as BaseTooltip } from "@base-ui/react/tooltip";
import type { ReactNode } from "react";
import { MOTION_TIMING } from "@/tokens";
import { cn } from "@/lib/utils";

/**
 * Vibe Design Tips #025 — Human Hover Timing Provider:
 * First hover waits 350ms (filters accidental brush-bys); once warm, adjacent tooltips
 * switch in 0ms within the 300ms group window, with 180ms leave grace.
 */
export function TooltipProvider({ children }: { children: ReactNode }) {
  return (
    <BaseTooltip.Provider
      delay={MOTION_TIMING.hoverWarmDelayMs}
      closeDelay={MOTION_TIMING.hoverLeaveGraceMs}
      timeout={MOTION_TIMING.hoverGroupTimeoutMs}
    >
      {children}
    </BaseTooltip.Provider>
  );
}

export interface TooltipProps {
  content: ReactNode;
  children: ReactNode;
  side?: "top" | "bottom" | "left" | "right";
  sideOffset?: number;
}

export function Tooltip({ content, children, side = "bottom", sideOffset = 8 }: TooltipProps) {
  return (
    <BaseTooltip.Root>
      <BaseTooltip.Trigger
        render={<span className="inline-flex" />}
      >
        {children}
      </BaseTooltip.Trigger>
      <BaseTooltip.Portal>
        <BaseTooltip.Positioner side={side} sideOffset={sideOffset} className="z-50">
          <BaseTooltip.Popup
            data-continuous-corner="true"
            className={cn(
              "max-w-xs rounded-[8px] px-2.5 py-1.5 text-xs font-medium leading-snug",
              "bg-[var(--fg-primary)] text-[var(--bg-canvas)] shadow-[var(--shadow-card)]",
              "origin-[var(--transform-origin)]",
              "transition-[opacity,transform] duration-[125ms] ease-[var(--ease-out)]",
              "data-[starting-style]:opacity-0 data-[starting-style]:scale-[0.97]",
              "data-[ending-style]:opacity-0 data-[ending-style]:scale-[0.97] data-[ending-style]:duration-[100ms] data-[ending-style]:pointer-events-none",
              "data-[instant]:transition-none"
            )}
          >
            {content}
          </BaseTooltip.Popup>
        </BaseTooltip.Positioner>
      </BaseTooltip.Portal>
    </BaseTooltip.Root>
  );
}
