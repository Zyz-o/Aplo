import { Accordion as BaseAccordion } from "@base-ui/react/accordion";
import { Plus } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface AccordionEntry {
  value: string;
  title: ReactNode;
  content: ReactNode;
}

/**
 * Editorial Hairline Accordion (MemoDock-inspired minimal single-column FAQ):
 * Clean 1px bottom dividers with zero card boxes around each question and a rotating + / - cue.
 */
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
      className={cn("divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)]", className)}
    >
      {items.map((item) => (
        <BaseAccordion.Item key={item.value} value={item.value} className="overflow-hidden">
          <BaseAccordion.Header className="m-0">
            <BaseAccordion.Trigger
              className={cn(
                "group flex w-full min-h-[56px] items-center justify-between gap-4 py-5 text-left text-[17px] font-semibold text-[var(--fg-primary)]",
                "[@media(hover:hover)_and_(pointer:fine)]:hover:opacity-85 transition-opacity duration-[150ms]"
              )}
            >
              <span className="min-w-0 leading-snug">{item.title}</span>
              <Plus className="h-4 w-4 shrink-0 text-[var(--fg-muted)] transition-transform duration-[200ms] ease-[var(--ease-out)] group-data-[panel-open]:rotate-45 group-data-[panel-open]:text-[var(--fg-primary)]" />
            </BaseAccordion.Trigger>
          </BaseAccordion.Header>
          <BaseAccordion.Panel
            className={cn(
              "overflow-hidden text-[15px] leading-[1.75] text-[var(--fg-secondary)]",
              "h-[var(--accordion-panel-height)] transition-[height,opacity] duration-[200ms] ease-[var(--ease-out)]",
              "data-[starting-style]:h-0 data-[starting-style]:opacity-0",
              "data-[ending-style]:h-0 data-[ending-style]:opacity-0"
            )}
          >
            <div className="pb-5 pr-8">{item.content}</div>
          </BaseAccordion.Panel>
        </BaseAccordion.Item>
      ))}
    </BaseAccordion.Root>
  );
}
