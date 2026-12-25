import { Switch as BaseSwitch } from "@base-ui/react/switch";
import { cn } from "@/lib/utils";

export interface SwitchProps {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  ariaLabel: string;
  className?: string;
}

export function Switch({ checked, onCheckedChange, ariaLabel, className }: SwitchProps) {
  return (
    <BaseSwitch.Root
      checked={checked}
      onCheckedChange={onCheckedChange}
      aria-label={ariaLabel}
      className={cn(
        "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 cursor-pointer",
        "border border-[var(--border-strong)] bg-[var(--bg-recessed)]",
        "data-[checked]:bg-[var(--accent-primary)] data-[checked]:border-[var(--accent-primary)]",
        "transition-colors duration-[180ms] ease-[var(--ease-snap)]",
        "focus-visible:outline-none focus-visible:shadow-[var(--ring-focus)]",
        className
      )}
    >
      <BaseSwitch.Thumb
        className={cn(
          "block h-5 w-5 rounded-full bg-[var(--fg-secondary)] shadow-[var(--shadow-contact)]",
          "transition-[transform,background-color] duration-[200ms] ease-[var(--ease-spring)]",
          "data-[checked]:translate-x-5 data-[checked]:bg-[var(--fg-on-accent)]"
        )}
      />
    </BaseSwitch.Root>
  );
}
