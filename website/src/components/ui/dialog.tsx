import { Dialog as BaseDialog } from "@base-ui/react/dialog";
import { X } from "lucide-react";
import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { cn } from "@/lib/utils";

export const Dialog = BaseDialog.Root;
export const DialogTrigger = BaseDialog.Trigger;
export const DialogClose = BaseDialog.Close;
export const DialogTitle = BaseDialog.Title;
export const DialogDescription = BaseDialog.Description;

export interface DialogContentProps extends ComponentPropsWithoutRef<typeof BaseDialog.Popup> {
  children: ReactNode;
  showCloseButton?: boolean;
  closeLabel?: string;
}

export function DialogContent({
  className,
  children,
  showCloseButton = true,
  closeLabel = "Close",
  ...props
}: DialogContentProps) {
  return (
    <BaseDialog.Portal>
      <BaseDialog.Backdrop
        className={cn(
          "fixed inset-0 z-50 bg-[var(--bg-overlay-scrim)] backdrop-blur-[6px]",
          "transition-opacity duration-[200ms] ease-[var(--ease-out)]",
          "data-[starting-style]:opacity-0",
          "data-[ending-style]:opacity-0 data-[ending-style]:duration-[140ms] data-[ending-style]:pointer-events-none"
        )}
      />
      <BaseDialog.Viewport className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <BaseDialog.Popup
          data-continuous-corner="true"
          className={cn(
            "relative w-full max-w-xl rounded-[18px] p-5",
            "bg-[var(--bg-surface)] text-[var(--fg-primary)]",
            "border border-[var(--border-strong)] shadow-[var(--shadow-elevated)]",
            "transition-[opacity,transform] duration-[200ms] ease-[var(--ease-out)]",
            "data-[starting-style]:opacity-0 data-[starting-style]:scale-[0.96] data-[starting-style]:translate-y-1",
            "data-[ending-style]:opacity-0 data-[ending-style]:scale-[0.97] data-[ending-style]:duration-[140ms] data-[ending-style]:ease-[var(--ease-out)] data-[ending-style]:pointer-events-none",
            className
          )}
          {...props}
        >
          {children}
          {showCloseButton && (
            <BaseDialog.Close
              aria-label={closeLabel}
              className={cn(
                "absolute top-4 right-4 inline-flex h-9 w-9 items-center justify-center rounded-[8px]",
                "bg-[var(--bg-recessed)] text-[var(--fg-secondary)] hover:text-[var(--fg-primary)]",
                "border border-[var(--border-subtle)] transition-colors duration-[140ms]"
              )}
            >
              <X className="h-4 w-4" />
            </BaseDialog.Close>
          )}
        </BaseDialog.Popup>
      </BaseDialog.Viewport>
    </BaseDialog.Portal>
  );
}
