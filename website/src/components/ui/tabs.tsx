import { Tabs as BaseTabs } from "@base-ui/react/tabs";
import type { ComponentPropsWithoutRef } from "react";
import { useConcentricRadius } from "./surface";
import { cn } from "@/lib/utils";

export const Tabs = BaseTabs.Root;

export function TabsList({
  className,
  children,
  ...props
}: ComponentPropsWithoutRef<typeof BaseTabs.List>) {
  const outerR = Math.min(useConcentricRadius(12), 16);
  const innerR = Math.max(4, outerR - 4);

  return (
    <BaseTabs.List
      data-continuous-corner="true"
      style={{
        borderRadius: `${outerR}px`,
        ["--tab-indicator-r" as string]: `${innerR}px`,
      }}
      className={cn(
        "relative inline-flex max-w-full items-center gap-1 overflow-x-auto p-1",
        "bg-[var(--bg-recessed)] border border-[var(--border-subtle)]",
        "scrollbar-none",
        className
      )}
      {...props}
    >
      {children}
      <BaseTabs.Indicator
        data-continuous-corner="true"
        data-tab-indicator=""
        style={{
          borderRadius: "var(--tab-indicator-r, 8px)",
        }}
        className={cn(
          "pointer-events-none absolute top-1 left-0 z-0",
          "h-[var(--active-tab-height)] w-[var(--active-tab-width)]",
          "translate-x-[var(--active-tab-left)]",
          "bg-[var(--bg-surface)] border border-[var(--border-subtle)] shadow-[var(--shadow-contact)]",
          "transition-[transform,width] duration-[220ms] ease-[var(--ease-move)]"
        )}
      />
    </BaseTabs.List>
  );
}

export function TabsTrigger({
  className,
  ...props
}: ComponentPropsWithoutRef<typeof BaseTabs.Tab>) {
  return (
    <BaseTabs.Tab
      data-continuous-corner="true"
      className={cn(
        "relative z-10 inline-flex shrink-0 items-center justify-center gap-1.5",
        "h-8 sm:h-8 min-h-[36px] sm:min-h-[32px] px-3 text-xs font-semibold whitespace-nowrap select-none",
        "text-[var(--fg-secondary)] hover:text-[var(--fg-primary)]",
        "data-[active]:text-[var(--fg-primary)]",
        "transition-colors duration-[160ms] ease-[var(--ease-snap)]",
        "focus-visible:outline-none focus-visible:shadow-[var(--ring-focus)] rounded-[8px]",
        className
      )}
      {...props}
    />
  );
}

export function TabsPanel({
  className,
  ...props
}: ComponentPropsWithoutRef<typeof BaseTabs.Panel>) {
  return (
    <BaseTabs.Panel
      className={cn("mt-4 focus-visible:outline-none", className)}
      {...props}
    />
  );
}
