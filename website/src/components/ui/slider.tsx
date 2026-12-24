import { Slider as BaseSlider } from "@base-ui/react/slider";
import { cn } from "@/lib/utils";

export interface SliderProps {
  value: number;
  onValueChange: (val: number) => void;
  min: number;
  max: number;
  step?: number;
  ariaLabel: string;
  className?: string;
}

export function Slider({
  value,
  onValueChange,
  min,
  max,
  step = 1,
  ariaLabel,
  className,
}: SliderProps) {
  return (
    <BaseSlider.Root
      value={value}
      onValueChange={(next) => {
        if (typeof next === "number") onValueChange(next);
        else if (Array.isArray(next) && typeof next[0] === "number") onValueChange(next[0]);
      }}
      min={min}
      max={max}
      step={step}
      className={cn("w-full touch-none select-none", className)}
    >
      <BaseSlider.Control className="flex h-7 w-full items-center cursor-pointer">
        <BaseSlider.Track className="relative h-2 w-full rounded-full bg-[var(--bg-recessed)] border border-[var(--border-subtle)]">
          <BaseSlider.Indicator className="h-full rounded-full bg-[var(--accent-primary)]" />
          <BaseSlider.Thumb
            aria-label={ariaLabel}
            className={cn(
              "h-5 w-5 rounded-full bg-[var(--bg-surface)] border-2 border-[var(--accent-primary)]",
              "shadow-[var(--shadow-button)] transition-transform duration-[140ms] ease-[var(--ease-snap)]",
              "hover:scale-110 active:scale-95 focus-visible:outline-none focus-visible:shadow-[var(--ring-focus)]"
            )}
          />
        </BaseSlider.Track>
      </BaseSlider.Control>
    </BaseSlider.Root>
  );
}
