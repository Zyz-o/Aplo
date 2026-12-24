import { Accordion as BaseAccordion } from "@base-ui/react/accordion";
import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface AccordionEntry {
  value: string;
  title: ReactNode;
  content: ReactNode;
}

export function Accordion({
  items,
  defaultValue,
  className,
}: {
  items: AccordionEntry[];
  defaultValue?: string[];
  className?: string;
}) {
  return (
    <BaseAccordion.Root
      defaultValue={defaultValue}
      className={cn("flex flex-col gap-2", className)}
    >
      {items.map((item) => (
        <BaseAccordion.Item
          key={item.value}
          value={item.value}
          data-continuous-corner="true"
          className="overflow-hidden rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
        >
          <BaseAccordion.Header className="m-0">
            <BaseAccordion.Trigger
              className={cn(
                "group flex w-full min-h-[44px] items-center justify-between gap-3 px-4 py-3 text-left text-sm font-semibold text-[var(--fg-primary)]",
                "hover:bg-[var(--bg-recessed)]/60 transition-colors duration-[150ms]"
              )}
            >
              <span className="min-w-0">{item.title}</span>
              <ChevronDown className="h-4 w-4 shrink-0 text-[var(--fg-muted)] transition-transform duration-[220ms] ease-[var(--ease-move)] group-data-[panel-open]:rotate-180" />
            </BaseAccordion.Trigger>
          </BaseAccordion.Header>
          <BaseAccordion.Panel
            className={cn(
              "overflow-hidden text-sm leading-relaxed text-[var(--fg-secondary)]",
              "h-[var(--accordion-panel-height)] transition-[height,opacity] duration-[240ms] ease-[var(--ease-move)]",
              "data-[starting-style]:h-0 data-[starting-style]:opacity-0",
              "data-[ending-style]:h-0 data-[ending-style]:opacity-0"
            )}
          >
            <div className="border-t border-[var(--border-subtle)] px-4 py-3">{item.content}</div>
          </BaseAccordion.Panel>
        </BaseAccordion.Item>
      ))}
    </BaseAccordion.Root>
  );
}
