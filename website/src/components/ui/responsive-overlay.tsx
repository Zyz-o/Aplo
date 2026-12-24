import type { ReactNode } from "react";
import { useIsMobile } from "@/hooks/use-media-query";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "./dialog";
import { Drawer, DrawerSheet } from "./drawer";

export interface ResponsiveOverlayProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title?: ReactNode;
  description?: ReactNode;
  footer?: ReactNode;
  closeLabel?: string;
  desktopClassName?: string;
  mobileClassName?: string;
  children: ReactNode;
}

/**
 * Adaptive Single-Source-of-Truth Overlay:
 * Renders a centered Base UI Dialog on Desktop (>= 768px) and automatically switches
 * to a touch-swipeable Base UI Bottom Drawer Sheet on Mobile (< 768px).
 */
export function ResponsiveOverlay({
  open,
  onOpenChange,
  title,
  description,
  footer,
  closeLabel = "Close",
  desktopClassName,
  mobileClassName,
  children,
}: ResponsiveOverlayProps) {
  const isMobile = useIsMobile();

  if (isMobile) {
    return (
      <Drawer open={open} onOpenChange={onOpenChange} swipeDirection="down">
        <DrawerSheet
          title={title}
          description={description}
          footer={footer}
          closeLabel={closeLabel}
          className={mobileClassName}
        >
          {children}
        </DrawerSheet>
      </Drawer>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent closeLabel={closeLabel} className={desktopClassName}>
        {(title || description) && (
          <div className="mb-4 pr-10 space-y-1">
            {title && (
              <DialogTitle className="text-lg font-semibold leading-snug text-[var(--fg-primary)]">
                {title}
              </DialogTitle>
            )}
            {description && (
              <DialogDescription className="text-sm text-[var(--fg-secondary)]">
                {description}
              </DialogDescription>
            )}
          </div>
        )}
        <div>{children}</div>
        {footer && (
          <div className="mt-5 flex items-center justify-end gap-2 border-t border-[var(--border-subtle)] pt-4">
            {footer}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
