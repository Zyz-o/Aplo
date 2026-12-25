import { Select as BaseSelect } from "@base-ui/react/select";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export interface SelectOption<T extends string> {
  value: T;
  label: string;
}

export interface SelectProps<T extends string> {
  value: T;
  onValueChange: (next: T) => void;
  options: SelectOption<T>[];
  ariaLabel: string;
  className?: string;
}

export function Select<T extends string>({
  value,
  onValueChange,
  options,
  ariaLabel,
  className,
}: SelectProps<T>) {
  const currentLabel = options.find((opt) => opt.value === value)?.label ?? value;

  return (
    <BaseSelect.Root
      value={value}
      onValueChange={(next) => {
        if (next) onValueChange(next as T);
      }}
    >
      <BaseSelect.Trigger
        aria-label={ariaLabel}
        data-continuous-corner="true"
        className={cn(
          "btn-tactile-neutral inline-flex h-9 min-w-[144px] items-center justify-between gap-2 rounded-[8px] px-3 text-xs font-semibold text-[var(--fg-primary)]",
          className
        )}
      >
        <BaseSelect.Value>{currentLabel}</BaseSelect.Value>
        <BaseSelect.Icon>
          <ChevronDown className="h-3.5 w-3.5 opacity-65" />
        </BaseSelect.Icon>
      </BaseSelect.Trigger>

      <BaseSelect.Portal>
        <BaseSelect.Positioner sideOffset={6} className="z-50">
          <BaseSelect.Popup
            data-continuous-corner="true"
            className={cn(
              "min-w-[168px] rounded-[12px] p-1",
              "bg-[var(--bg-surface)] text-[var(--fg-primary)]",
              "border border-[var(--border-strong)] shadow-[var(--shadow-elevated)]",
              "origin-[var(--transform-origin)]",
              "transition-[opacity,transform] duration-[160ms] ease-[var(--ease-out)]",
              "data-[starting-style]:opacity-0 data-[starting-style]:scale-[0.96]",
              "data-[ending-style]:opacity-0 data-[ending-style]:scale-[0.97] data-[ending-style]:duration-[110ms] data-[ending-style]:ease-[var(--ease-out)] data-[ending-style]:pointer-events-none"
            )}
          >
            <BaseSelect.List className="flex flex-col gap-0.5">
              {options.map((opt) => (
                <BaseSelect.Item
                  key={opt.value}
                  value={opt.value}
                  data-continuous-corner="true"
                  className={cn(
                    "flex min-h-[36px] items-center justify-between gap-3 rounded-[8px] px-2.5 py-1.5 text-xs font-medium",
                    "cursor-pointer select-none outline-none",
                    "data-[highlighted]:bg-[var(--bg-recessed)]"
                  )}
                >
                  <BaseSelect.ItemText>{opt.label}</BaseSelect.ItemText>
                  <BaseSelect.ItemIndicator>
                    <Check className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                  </BaseSelect.ItemIndicator>
                </BaseSelect.Item>
              ))}
            </BaseSelect.List>
          </BaseSelect.Popup>
        </BaseSelect.Positioner>
      </BaseSelect.Portal>
    </BaseSelect.Root>
  );
}
