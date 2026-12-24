import { createContext, useContext, type CSSProperties, type HTMLAttributes, type ReactNode } from "react";
import { computeConcentricRadius, type SpaceStep } from "@/tokens";
import { cn } from "@/lib/utils";

interface SurfaceContextValue {
  radiusPx: number;
  paddingPx: number;
  depth: number;
}

const SurfaceContext = createContext<SurfaceContextValue | null>(null);

export function useConcentricRadius(fallback = 12): number {
  const parent = useContext(SurfaceContext);
  if (!parent) return fallback;
  return computeConcentricRadius(parent.radiusPx, parent.paddingPx);
}

export function useSurfaceDepth(): number {
  return useContext(SurfaceContext)?.depth ?? 0;
}

export type SurfaceVariant = "card" | "elevated" | "recessed" | "glass" | "terminal" | "plain";

export interface SurfaceProps extends HTMLAttributes<HTMLDivElement> {
  /** Outer radius on 4px grid. Omit when nested to auto-derive R_inner = max(4, R_outer - p_outer). */
  radius?: 4 | 8 | 12 | 16 | 20 | 24 | 28 | 32;
  /** Equidistant padding step on 4px scale (0, 1=4px, 2=8px, 3=12px, 4=16px, 5=20px, 6=24px). */
  paddingStep?: Extract<SpaceStep, 0 | 1 | 2 | 3 | 4 | 5 | 6>;
  variant?: SurfaceVariant;
  /** Show concentric metadata badge when X-Ray mode is enabled. */
  inspectable?: boolean;
  children?: ReactNode;
}

const VARIANT_CLASSES: Record<SurfaceVariant, string> = {
  card: "bg-[var(--bg-surface)] border border-[var(--border-subtle)] shadow-[var(--shadow-card)]",
  elevated:
    "bg-[var(--bg-surface-elevated)] border border-[var(--border-strong)] shadow-[var(--shadow-elevated)]",
  recessed:
    "bg-[var(--bg-recessed)] border border-[var(--border-subtle)] shadow-[inset_0_1px_2px_rgba(0,0,0,0.06)]",
  glass: "liquid-glass",
  terminal:
    "bg-[var(--bg-terminal)] text-[var(--fg-on-terminal)] border border-white/12 shadow-[var(--shadow-elevated)]",
  plain: "",
};

/**
 * Single-Source-of-Truth Concentric Container
 * Enforces equidistant 4px-grid padding on all 4 sides and automatically propagates
 * r_inner = max(4px, R_outer - p) to every nested Surface or UI control.
 */
export function Surface({
  radius,
  paddingStep = 4,
  variant = "card",
  inspectable = true,
  className,
  style,
  children,
  ...props
}: SurfaceProps) {
  const parent = useContext(SurfaceContext);
  const depth = parent ? parent.depth + 1 : 0;
  const paddingPx = paddingStep * 4;
  const resolvedRadius =
    radius !== undefined
      ? radius
      : parent
        ? computeConcentricRadius(parent.radiusPx, parent.paddingPx)
        : 24;
  const childRadius = computeConcentricRadius(resolvedRadius, paddingPx);

  const mergedStyle: CSSProperties = {
    borderRadius: `${resolvedRadius}px`,
    padding: `${paddingPx}px`,
    ...style,
  };

  return (
    <SurfaceContext.Provider value={{ radiusPx: resolvedRadius, paddingPx, depth }}>
      <div
        data-continuous-corner="true"
        data-surface-depth={depth}
        data-concentric-meta={
          inspectable ? `R${resolvedRadius} · p${paddingPx} → r${childRadius}` : undefined
        }
        className={cn("relative min-w-0", VARIANT_CLASSES[variant], className)}
        style={mergedStyle}
        {...props}
      >
        {children}
      </div>
    </SurfaceContext.Provider>
  );
}
