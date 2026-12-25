import { Drawer as BaseDrawer } from "@base-ui/react/drawer";
import { X } from "lucide-react";
import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Mobile-First Swipeable Bottom Sheet powered by @base-ui/react/drawer
 * Implements Vibe Design Tips #009, #026 & #036:
 * - Continuous 28px top corners flush against bottom viewport boundary
 * - Tactile drag handle + native Base UI swipe physics (--drawer-swipe-movement-y)
 * - Sticky header & safe-area bottom padding with >= 44px touch targets
 */
export const Drawer = BaseDrawer.Root;
export const DrawerTrigger = BaseDrawer.Trigger;
export const DrawerClose = BaseDrawer.Close;
export const DrawerTitle = BaseDrawer.Title;
export const DrawerDescription = BaseDrawer.Description;

export interface DrawerSheetProps
  extends Omit<ComponentPropsWithoutRef<typeof BaseDrawer.Popup>, "title"> {
  children: ReactNode;
  title?: ReactNode;
  description?: ReactNode;
  footer?: ReactNode;
  closeLabel?: string;
}

export function DrawerSheet({
  className,
  children,
  title,
  description,
  footer,
  closeLabel = "Close",
  ...props
}: DrawerSheetProps) {
  return (
    <BaseDrawer.Portal>
      <BaseDrawer.Backdrop
        className={cn(
          "fixed inset-0 z-50 bg-[var(--bg-overlay-scrim)] backdrop-blur-[6px]",
          "transition-opacity duration-[220ms] ease-[var(--ease-out)]",
          "data-[starting-style]:opacity-0",
          "data-[ending-style]:opacity-0 data-[ending-style]:duration-[160ms] data-[ending-style]:pointer-events-none"
        )}
      />
      <BaseDrawer.Viewport className="fixed inset-0 z-50 flex items-end justify-center">
        <BaseDrawer.Popup
          data-continuous-corner="true"
          className={cn(
            "relative flex max-h-[88dvh] w-full max-w-2xl flex-col overflow-hidden",
            "rounded-t-[20px] rounded-b-none",
            "bg-[var(--bg-surface)] text-[var(--fg-primary)]",
            "border-t border-x border-[var(--border-strong)] shadow-[var(--shadow-elevated)]",
            "transition-transform duration-[280ms] ease-[var(--ease-drawer)]",
            "[transform:translateY(var(--drawer-swipe-movement-y,0px))]",
            "data-[swiping]:transition-none",
            "data-[starting-style]:[transform:translateY(100%)]",
            "data-[ending-style]:[transform:translateY(100%)] data-[ending-style]:duration-[200ms] data-[ending-style]:ease-[var(--ease-drawer)] data-[ending-style]:pointer-events-none",
            className
          )}
          {...props}
        >
          {/* Swipe Handle Bar */}
          <div className="flex shrink-0 justify-center pt-3 pb-2">
            <span className="h-1 w-10 rounded-full bg-[var(--border-strong)]" aria-hidden="true" />
          </div>

          {/* Sticky Header (Vibe Design Tips #036) */}
          {(title || description) && (
            <div className="flex shrink-0 items-start justify-between gap-3 border-b border-[var(--border-subtle)] px-4 pb-3">
              <div className="min-w-0 space-y-1">
                {title && (
                  <BaseDrawer.Title className="text-base font-semibold leading-snug text-[var(--fg-primary)]">
                    {title}
                  </BaseDrawer.Title>
                )}
                {description && (
                  <BaseDrawer.Description className="text-xs text-[var(--fg-secondary)]">
                    {description}
                  </BaseDrawer.Description>
                )}
              </div>
              <BaseDrawer.Close
                aria-label={closeLabel}
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] bg-[var(--bg-recessed)] text-[var(--fg-secondary)] active:scale-[0.97] transition-transform duration-[160ms] ease-[var(--ease-out)]"
              >
                <X className="h-4 w-4" />
              </BaseDrawer.Close>
            </div>
          )}

          {/* Scrollable Body */}
          <BaseDrawer.Content className="flex-1 overflow-y-auto overscroll-contain p-4">
            {children}
          </BaseDrawer.Content>

          {/* Sticky Footer with iOS Safe Area */}
          {footer ? (
            <div className="shrink-0 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 pt-3 pb-[calc(12px+env(safe-area-inset-bottom,0px))]">
              {footer}
            </div>
          ) : (
            <div className="h-[env(safe-area-inset-bottom,0px)] shrink-0" />
          )}
        </BaseDrawer.Popup>
      </BaseDrawer.Viewport>
    </BaseDrawer.Portal>
  );
}
