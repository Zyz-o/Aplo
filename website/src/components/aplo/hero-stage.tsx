import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Calculator,
  Check,
  Download,
  FolderOpen,
  Play,
  Search,
} from "lucide-react";
import { useI18n } from "@/i18n/context";
import { useTheme } from "@/theme/context";
import { APP_ARCH, APP_MIN_OS, APP_VERSION, GITHUB_RELEASES_URL } from "@/lib/constants";
import { type MockApp } from "@/lib/apps-data";
import {
  GLOBE_NODES,
  getTargetRotationForNode,
  type GlobeAppNode,
} from "@/lib/globe-nodes";
import { cn } from "@/lib/utils";
import { Button, Tabs, TabsList, TabsTrigger } from "@/components/ui";
import { AppGlyph } from "./app-glyph";
import { VectorAppIcon } from "./mini-icons";

type ShowcaseTab = "globe" | "search" | "layouts" | "folders";

const AXIAL_TILT_RAD = (16 * Math.PI) / 180;
const COS_TILT = Math.cos(AXIAL_TILT_RAD);
const SIN_TILT = Math.sin(AXIAL_TILT_RAD);

function NodeIcon({ node, size = "md" }: { node: GlobeAppNode; size?: "sm" | "md" | "lg" }) {
  const dim =
    size === "sm"
      ? "h-8 w-8"
      : size === "lg"
        ? "h-12 w-12"
        : "h-10 w-10 sm:h-11 sm:w-11";

  if (node.glyph && node.gradient) {
    const mockApp: MockApp = {
      id: node.id,
      zh: node.zh,
      en: node.en,
      pinyin: node.pinyin,
      initials: node.initials,
      category: node.category,
      version: node.version,
      arch: node.arch,
      sizeMB: node.sizeMB,
      gradient: node.gradient,
      glyph: node.glyph,
    };
    return <AppGlyph app={mockApp} className={dim} />;
  }

  return (
    <div className={cn("shrink-0", dim)}>
      <VectorAppIcon
        icon={node.vectorIcon ?? "star"}
        bg={node.vectorBg ?? "linear-gradient(145deg, #334155, #0F172A)"}
      />
    </div>
  );
}

/**
 * Interactive 3D Rotating Obsidian App Globe Canvas + Projected App Nodes
 * Lives cleanly inside the centerpiece macOS showcase stage.
 */
function EmbeddedGlobe({
  selectedId,
  onSelectNode,
  onOpenLauncher,
}: {
  selectedId: string;
  onSelectNode: (node: GlobeAppNode) => void;
  onOpenLauncher: () => void;
}) {
  const { locale, t } = useI18n();
  const { theme } = useTheme();

  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const nodeRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const labelRefs = useRef<Array<HTMLSpanElement | null>>([]);

  const initialRot = useMemo(() => getTargetRotationForNode(GLOBE_NODES[1]), []);

  const simRef = useRef({
    rotY: initialRot.rotY - 0.16,
    rotX: 0.22,
    velY: 0,
    velX: 0,
    targetY: null as number | null,
    targetX: null as number | null,
    dragging: false,
    pointerId: -1,
    lastX: 0,
    lastY: 0,
    movedPx: 0,
    hovered: false,
    width: 900,
    height: 480,
  });

  const flagsRef = useRef({ theme, selectedId });
  const paintRef = useRef<() => void>(() => {});

  const paintGlobe = useCallback(() => {
    const sim = simRef.current;
    const isDark = flagsRef.current.theme === "dark";
    const activeId = flagsRef.current.selectedId;

    const w = sim.width;
    const h = sim.height;
    // Offset sphere center slightly left on wide screens to balance the floating foreground card
    const cx = w >= 820 ? w * 0.44 : w * 0.5;
    const cy = h * 0.48;
    const radius = Math.min(w, h) * (w < 460 ? 0.39 : 0.415);
    const fov = radius * 3.15;

    const cosY = Math.cos(sim.rotY);
    const sinY = Math.sin(sim.rotY);
    const cosX = Math.cos(sim.rotX);
    const sinX = Math.sin(sim.rotX);

    const projectPoint = (x0: number, y0: number, z0: number) => {
      const x1 = x0 * cosY + z0 * sinY;
      const y1 = y0;
      const z1 = -x0 * sinY + z0 * cosY;

      const x2 = x1;
      const y2 = y1 * cosX - z1 * sinX;
      const z2 = y1 * sinX + z1 * cosX;

      const xt = x2 * COS_TILT - y2 * SIN_TILT;
      const yt = x2 * SIN_TILT + y2 * COS_TILT;

      const persp = fov / (fov - z2 * radius);
      return {
        sx: cx + xt * radius * persp,
        sy: cy + yt * radius * persp,
        z: z2,
      };
    };

    let focusedPt: { sx: number; sy: number; z: number } | null = null;

    for (let i = 0; i < GLOBE_NODES.length; i++) {
      const node = GLOBE_NODES[i];
      const el = nodeRefs.current[i];
      if (!el) continue;

      const { sx, sy, z } = projectPoint(node.x, node.y, node.z);
      const isSelected = node.id === activeId;
      if (isSelected) focusedPt = { sx, sy, z };

      const depthNorm = (z + 1) / 2;
      const baseScale = (w < 460 ? 0.52 : 0.56) + depthNorm * (w < 460 ? 0.44 : 0.54);
      const scale = isSelected && z > 0.2 ? baseScale * 1.1 : baseScale;

      const opacity = z < -0.04 ? 0.11 + Math.max(0, (z + 1) * 0.18) : 0.48 + z * 0.52;
      const zIndex = z < -0.04 ? Math.round((z + 1) * 20) : 42 + Math.round(z * 54);
      const visibleFront = z >= -0.04;
      const focusableFront = z >= 0.25;

      el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -50%) scale(${scale.toFixed(3)})`;
      el.style.opacity = opacity.toFixed(3);
      el.style.zIndex = String(zIndex);
      el.style.pointerEvents = visibleFront ? "auto" : "none";
      el.tabIndex = focusableFront ? 0 : -1;
      el.setAttribute("aria-hidden", focusableFront ? "false" : "true");

      const labelEl = labelRefs.current[i];
      if (labelEl) {
        const showLabel = z > 0.48 || (isSelected && z > 0.12);
        labelEl.style.opacity = showLabel
          ? isSelected
            ? "1"
            : Math.min(1, (z - 0.42) * 1.9).toFixed(2)
          : "0";
      }
    }

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!ctx) return;

    ctx.clearRect(0, 0, w, h);

    // Offset ground shadows (away from upper-left key light)
    const shadowX = cx + radius * 0.08;
    const shadowY = cy + radius * 1.13;

    const ambientGrad = ctx.createRadialGradient(
      shadowX,
      shadowY,
      radius * 0.05,
      shadowX,
      shadowY,
      radius * 0.84
    );
    if (isDark) {
      ambientGrad.addColorStop(0, "rgba(0, 0, 0, 0.88)");
      ambientGrad.addColorStop(0.55, "rgba(0, 0, 0, 0.30)");
      ambientGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
    } else {
      ambientGrad.addColorStop(0, "rgba(11, 12, 15, 0.18)");
      ambientGrad.addColorStop(0.55, "rgba(11, 12, 15, 0.05)");
      ambientGrad.addColorStop(1, "rgba(11, 12, 15, 0)");
    }
    ctx.save();
    ctx.translate(shadowX, shadowY);
    ctx.scale(1, 0.16);
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.84, 0, Math.PI * 2);
    ctx.fillStyle = ambientGrad;
    ctx.fill();
    ctx.restore();

    // Tilted Machined Titanium Half-Meridian Desk Globe Cradle
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(AXIAL_TILT_RAD);

    ctx.beginPath();
    ctx.arc(0, 0, radius * 1.11, 0, Math.PI * 2);
    ctx.strokeStyle = isDark ? "rgba(255, 255, 255, 0.06)" : "rgba(11, 12, 15, 0.08)";
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, radius * 1.11, -Math.PI * 0.5, Math.PI * 0.5);
    ctx.strokeStyle = isDark ? "rgba(255, 255, 255, 0.24)" : "rgba(11, 12, 15, 0.26)";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    for (let deg = -75; deg <= 75; deg += 15) {
      const rad = (deg * Math.PI) / 180;
      const major = deg % 30 === 0;
      const rIn = radius * (major ? 1.078 : 1.092);
      const rOut = radius * 1.11;
      ctx.beginPath();
      ctx.moveTo(Math.cos(rad) * rIn, Math.sin(rad) * rIn);
      ctx.lineTo(Math.cos(rad) * rOut, Math.sin(rad) * rOut);
      ctx.strokeStyle = major
        ? isDark
          ? "rgba(255, 255, 255, 0.34)"
          : "rgba(11, 12, 15, 0.34)"
        : isDark
          ? "rgba(255, 255, 255, 0.13)"
          : "rgba(11, 12, 15, 0.13)";
      ctx.lineWidth = major ? 1.2 : 0.8;
      ctx.stroke();
    }

    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(0, dir * radius * 1.0);
      ctx.lineTo(0, dir * radius * 1.13);
      ctx.strokeStyle = isDark ? "rgba(255, 255, 255, 0.42)" : "rgba(11, 12, 15, 0.42)";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, dir * radius * 1.11, 2.4, 0, Math.PI * 2);
      ctx.fillStyle = isDark ? "rgba(244, 244, 246, 0.86)" : "rgba(11, 12, 15, 0.72)";
      ctx.fill();
    }
    ctx.restore();

    // Softened Brushed Slate-Obsidian Sphere Core (balanced lightness, not pitch black)
    const sphereGrad = ctx.createRadialGradient(
      cx - radius * 0.36,
      cy - radius * 0.38,
      radius * 0.04,
      cx,
      cy,
      radius * 1.01
    );
    if (isDark) {
      sphereGrad.addColorStop(0, "rgba(92, 102, 122, 0.72)");
      sphereGrad.addColorStop(0.30, "rgba(42, 48, 60, 0.78)");
      sphereGrad.addColorStop(0.74, "rgba(22, 26, 35, 0.84)");
      sphereGrad.addColorStop(0.94, "rgba(34, 40, 52, 0.82)");
      sphereGrad.addColorStop(1, "rgba(255, 255, 255, 0.24)");
    } else {
      sphereGrad.addColorStop(0, "rgba(255, 255, 255, 0.90)");
      sphereGrad.addColorStop(0.45, "rgba(232, 236, 243, 0.84)");
      sphereGrad.addColorStop(0.84, "rgba(202, 208, 219, 0.86)");
      sphereGrad.addColorStop(1, "rgba(11, 12, 15, 0.16)");
    }

    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fillStyle = sphereGrad;
    ctx.fill();

    // Geodesic Latitude Parallels & Longitude Meridians
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.clip();

    const drawCurve = (
      points: Array<{ sx: number; sy: number; z: number }>,
      isEquator: boolean
    ) => {
      for (let p = 0; p < points.length - 1; p++) {
        const a = points[p];
        const b = points[p + 1];
        const front = (a.z + b.z) * 0.5 >= 0;

        ctx.beginPath();
        ctx.moveTo(a.sx, a.sy);
        ctx.lineTo(b.sx, b.sy);

        if (isDark) {
          ctx.strokeStyle = isEquator
            ? front
              ? "rgba(255, 255, 255, 0.28)"
              : "rgba(255, 255, 255, 0.05)"
            : front
              ? "rgba(255, 255, 255, 0.13)"
              : "rgba(255, 255, 255, 0.03)";
        } else {
          ctx.strokeStyle = isEquator
            ? front
              ? "rgba(11, 12, 15, 0.28)"
              : "rgba(11, 12, 15, 0.05)"
            : front
              ? "rgba(11, 12, 15, 0.13)"
              : "rgba(11, 12, 15, 0.03)";
        }
        ctx.lineWidth = isEquator ? (front ? 1.2 : 0.7) : front ? 0.85 : 0.6;
        ctx.stroke();
      }
    };

    for (const lat of [-60, -30, 0, 30, 60]) {
      const latRad = (lat * Math.PI) / 180;
      const y0 = -Math.sin(latRad);
      const rLat = Math.cos(latRad);
      const pts: Array<{ sx: number; sy: number; z: number }> = [];
      for (let s = 0; s <= 48; s++) {
        const lon = (s / 48) * Math.PI * 2;
        pts.push(projectPoint(Math.cos(lon) * rLat, y0, Math.sin(lon) * rLat));
      }
      drawCurve(pts, lat === 0);
    }

    for (let m = 0; m < 12; m++) {
      const lon = (m * 30 * Math.PI) / 180;
      const cosL = Math.cos(lon);
      const sinL = Math.sin(lon);
      const pts: Array<{ sx: number; sy: number; z: number }> = [];
      for (let s = 0; s <= 36; s++) {
        const phi = -Math.PI / 2 + (s / 36) * Math.PI;
        const rPhi = Math.cos(phi);
        pts.push(projectPoint(cosL * rPhi, -Math.sin(phi), sinL * rPhi));
      }
      drawCurve(pts, false);
    }

    for (let m = 0; m < 24; m++) {
      const lon = (m * 15 * Math.PI) / 180;
      const pt = projectPoint(Math.cos(lon), 0, Math.sin(lon));
      if (pt.z > 0.05) {
        ctx.beginPath();
        ctx.arc(pt.sx, pt.sy, m % 6 === 0 ? 1.9 : 1.0, 0, Math.PI * 2);
        ctx.fillStyle = isDark
          ? `rgba(255, 255, 255, ${(0.18 + pt.z * 0.36).toFixed(2)})`
          : `rgba(11, 12, 15, ${(0.16 + pt.z * 0.32).toFixed(2)})`;
        ctx.fill();
      }
    }
    ctx.restore();

    // Directional Rim Light
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    const rimStroke = ctx.createLinearGradient(
      cx - radius,
      cy - radius,
      cx + radius,
      cy + radius
    );
    if (isDark) {
      rimStroke.addColorStop(0, "rgba(255, 255, 255, 0.44)");
      rimStroke.addColorStop(0.32, "rgba(255, 255, 255, 0.14)");
      rimStroke.addColorStop(0.7, "rgba(0, 0, 0, 0.44)");
      rimStroke.addColorStop(1, "rgba(255, 255, 255, 0.14)");
    } else {
      rimStroke.addColorStop(0, "rgba(255, 255, 255, 0.96)");
      rimStroke.addColorStop(0.45, "rgba(11, 12, 15, 0.16)");
      rimStroke.addColorStop(1, "rgba(11, 12, 15, 0.28)");
    }
    ctx.strokeStyle = rimStroke;
    ctx.lineWidth = 1.35;
    ctx.stroke();

    // Delicate Central Precision Crosshair Locator (十字定位)
    ctx.save();
    const hairGap = 14;
    const hairEnd = radius * 0.94;
    ctx.strokeStyle = isDark ? "rgba(243, 245, 248, 0.15)" : "rgba(11, 12, 15, 0.15)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    // Horizontal crosshair segments
    ctx.moveTo(cx - hairEnd, cy);
    ctx.lineTo(cx - hairGap, cy);
    ctx.moveTo(cx + hairGap, cy);
    ctx.lineTo(cx + hairEnd, cy);
    // Vertical crosshair segments
    ctx.moveTo(cx, cy - hairEnd);
    ctx.lineTo(cx, cy - hairGap);
    ctx.moveTo(cx, cy + hairGap);
    ctx.lineTo(cx, cy + hairEnd);
    ctx.stroke();

    // Central open precision reticle ring + 4 cardinal ticks
    ctx.strokeStyle = isDark ? "rgba(243, 245, 248, 0.34)" : "rgba(11, 12, 15, 0.32)";
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(cx, cy, 9, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    for (const [dx, dy] of [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ] as const) {
      ctx.moveTo(cx + dx * 6, cy + dy * 6);
      ctx.lineTo(cx + dx * 12, cy + dy * 12);
    }
    ctx.stroke();
    ctx.restore();

    // Subtle targeting crosshair reticle around the currently focused node on front hemisphere
    if (focusedPt && focusedPt.z > 0.15) {
      ctx.save();
      const r = 34;
      ctx.beginPath();
      ctx.arc(focusedPt.sx, focusedPt.sy, r, 0, Math.PI * 2);
      ctx.strokeStyle = isDark ? "rgba(243, 245, 248, 0.42)" : "rgba(11, 12, 15, 0.36)";
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.stroke();

      ctx.setLineDash([]);
      ctx.strokeStyle = isDark ? "rgba(243, 245, 248, 0.62)" : "rgba(11, 12, 15, 0.52)";
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      for (const [dx, dy] of [
        [-1, 0],
        [1, 0],
        [0, -1],
        [0, 1],
      ] as const) {
        ctx.moveTo(focusedPt.sx + dx * (r - 3), focusedPt.sy + dy * (r - 3));
        ctx.lineTo(focusedPt.sx + dx * (r + 5), focusedPt.sy + dy * (r + 5));
      }
      ctx.stroke();
      ctx.restore();
    }
  }, []);

  paintRef.current = paintGlobe;

  useEffect(() => {
    flagsRef.current = { theme, selectedId };
    paintRef.current();
  }, [selectedId, theme]);

  useLayoutEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!stage || !canvas) return;

    const syncSize = () => {
      const rect = stage.getBoundingClientRect();
      const w = Math.max(280, Math.round(rect.width));
      const h = Math.max(280, Math.round(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      simRef.current.width = w;
      simRef.current.height = h;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      const ctx = canvas.getContext("2d");
      if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      paintRef.current();
    };

    syncSize();
    const ro = new ResizeObserver(syncSize);
    ro.observe(stage);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    let rafId = 0;
    let inViewport = true;
    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const clearDrag = () => {
      simRef.current.dragging = false;
      simRef.current.pointerId = -1;
    };

    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const step60 = dt * 60;
      const sim = simRef.current;
      const pageVisible = typeof document === "undefined" || !document.hidden;

      if (inViewport && pageVisible && !sim.dragging) {
        if (sim.targetY !== null && sim.targetX !== null) {
          const dY = Math.atan2(
            Math.sin(sim.targetY - sim.rotY),
            Math.cos(sim.targetY - sim.rotY)
          );
          const dX = sim.targetX - sim.rotX;
          const alpha = 1 - Math.exp(-dt * 7.8);
          sim.rotY += dY * alpha;
          sim.rotX += dX * alpha;
          if (Math.abs(dY) < 0.004 && Math.abs(dX) < 0.004) {
            sim.rotY = sim.targetY;
            sim.rotX = sim.targetX;
            sim.targetY = null;
            sim.targetX = null;
          }
          paintRef.current();
        } else if (Math.abs(sim.velY) > 0.0001 || Math.abs(sim.velX) > 0.0001) {
          sim.rotY += sim.velY * step60;
          sim.rotX = Math.max(-0.98, Math.min(0.98, sim.rotX + sim.velX * step60));
          sim.velY *= Math.pow(0.945, step60);
          sim.velX *= Math.pow(0.92, step60);
          paintRef.current();
        } else if (!sim.hovered && !reducedMotion) {
          sim.rotY += 0.0024 * step60;
          paintRef.current();
        }
      }
      rafId = window.requestAnimationFrame(tick);
    };

    const stage = stageRef.current;
    let io: IntersectionObserver | null = null;
    if (stage && typeof IntersectionObserver !== "undefined") {
      io = new IntersectionObserver(
        (entries) => {
          inViewport = entries[0]?.isIntersecting ?? true;
        },
        { threshold: 0.05 }
      );
      io.observe(stage);
    }

    window.addEventListener("blur", clearDrag);
    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("blur", clearDrag);
      io?.disconnect();
    };
  }, []);

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (simRef.current.dragging) return;
    simRef.current.dragging = true;
    simRef.current.pointerId = e.pointerId;
    simRef.current.lastX = e.clientX;
    simRef.current.lastY = e.clientY;
    simRef.current.movedPx = 0;
    simRef.current.targetY = null;
    simRef.current.targetX = null;
    simRef.current.velY = 0;
    simRef.current.velX = 0;
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const sim = simRef.current;
    if (!sim.dragging || sim.pointerId !== e.pointerId) return;

    const dx = e.clientX - sim.lastX;
    const dy = e.clientY - sim.lastY;
    sim.lastX = e.clientX;
    sim.lastY = e.clientY;
    sim.movedPx += Math.hypot(dx, dy);

    if (sim.movedPx > 4 && !e.currentTarget.hasPointerCapture(e.pointerId)) {
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    }

    const sensitivity = sim.width < 460 ? 0.008 : 0.006;
    sim.rotY += dx * sensitivity;
    sim.rotX = Math.max(-0.98, Math.min(0.98, sim.rotX - dy * sensitivity));
    sim.velY = dx * sensitivity * 0.72;
    sim.velX = -dy * sensitivity * 0.72;
    paintRef.current();
  };

  const onPointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    const sim = simRef.current;
    if (sim.pointerId !== e.pointerId) return;
    sim.dragging = false;
    sim.pointerId = -1;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    }
  };

  const onGlobeKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return;
    const step = 0.24;
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      simRef.current.rotY -= step;
      paintRef.current();
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      simRef.current.rotY += step;
      paintRef.current();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      simRef.current.rotX = Math.max(-0.98, simRef.current.rotX - step * 0.7);
      paintRef.current();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      simRef.current.rotX = Math.min(0.98, simRef.current.rotX + step * 0.7);
      paintRef.current();
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onOpenLauncher();
    }
  };

  return (
    <div
      ref={stageRef}
      role="region"
      tabIndex={0}
      aria-label={t.hero.globeAria}
      onKeyDown={onGlobeKeyDown}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerEnd}
      onPointerCancel={onPointerEnd}
      onLostPointerCapture={onPointerEnd}
      onMouseEnter={() => {
        simRef.current.hovered = true;
      }}
      onMouseLeave={() => {
        simRef.current.hovered = false;
      }}
      className="relative h-[340px] w-full cursor-grab touch-none select-none overflow-hidden active:cursor-grabbing sm:h-[440px] lg:h-[500px]"
    >
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-30 block h-full w-full"
      />

      {GLOBE_NODES.map((node, index) => {
        const isSelected = node.id === selectedId;
        const title = locale === "zh" ? node.zh : node.en;
        return (
          <button
            key={node.id}
            ref={(el) => {
              nodeRefs.current[index] = el;
            }}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              if (simRef.current.movedPx > 6) return;
              const { rotY, rotX } = getTargetRotationForNode(node);
              simRef.current.targetY = rotY;
              simRef.current.targetX = rotX;
              onSelectNode(node);
            }}
            aria-label={`${t.hero.openAppPrefix} ${title}`}
            className="group absolute top-0 left-0 flex flex-col items-center gap-1 rounded-[16px] p-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--fg-primary)]"
          >
            <span
              className={cn(
                "relative flex items-center justify-center rounded-[14px] p-[2px]",
                isSelected
                  ? "ring-1 ring-[var(--fg-primary)]/75"
                  : "group-hover:ring-1 group-hover:ring-[var(--fg-primary)]/40"
              )}
            >
              <NodeIcon node={node} />
            </span>
            <span
              ref={(el) => {
                labelRefs.current[index] = el;
              }}
              className={cn(
                "pointer-events-none max-w-[84px] truncate rounded-[6px] px-1.5 py-0.5 text-xs font-medium leading-tight",
                isSelected
                  ? "bg-[var(--fg-primary)] text-[var(--bg-canvas)] font-semibold"
                  : "bg-[var(--bg-canvas)]/84 text-[var(--fg-primary)]"
              )}
            >
              {title}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/**
 * Centered Hero + Monumental macOS Showcase Stage (MemoDock rhythm on Textured Obsidian Black)
 */
export function HeroStage({
  onSummon,
}: {
  onSummon: (initialQuery?: string) => void;
}) {
  const { locale, t } = useI18n();
  const [activeTab, setActiveTab] = useState<ShowcaseTab>("globe");
  const [selectedNode, setSelectedNode] = useState<GlobeAppNode>(GLOBE_NODES[1]); // Notes (bwl)
  const [layoutPreview, setLayoutPreview] = useState<"compact" | "full">("compact");

  const tabCaptions: Record<ShowcaseTab, string> = {
    globe: t.stage.captionGlobe,
    search: t.stage.captionSearch,
    layouts: t.stage.captionLayouts,
    folders: t.stage.captionFolders,
  };

  return (
    <section
      id="top"
      className="obsidian-stage-bg relative overflow-hidden pt-12 pb-16 sm:pt-20 sm:pb-24"
    >
      <div className="etched-grain pointer-events-none absolute inset-0 z-0" aria-hidden="true" />

      <div className="relative z-10 mx-auto max-w-[1120px] px-4 sm:px-6">
        {/* Centered Commanding Opening Stack */}
        <div className="mx-auto flex max-w-[740px] flex-col items-center text-center">
          <h1 className="text-[38px] font-bold leading-[1.15] tracking-[-0.042em] text-[var(--fg-primary)] sm:text-[56px] lg:text-[64px]">
            {t.hero.headline}
          </h1>

          <p className="mt-5 max-w-[58ch] text-[18px] leading-[1.72] text-[var(--fg-secondary)] sm:text-[19px]">
            {t.hero.lead}
          </p>

          {/* Dual Crisp Rounded-Rect CTAs */}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <a href={GITHUB_RELEASES_URL} target="_blank" rel="noopener noreferrer">
              <Button variant="accent" size="lg" radiusPx={10} className="h-[46px] px-7 text-[15px] font-semibold">
                <Download className="h-4 w-4" />
                <span>{t.hero.download}</span>
              </Button>
            </a>
            <Button
              variant="tactile"
              size="lg"
              radiusPx={10}
              onClick={() => onSummon("")}
              className="h-[46px] px-6 text-[15px] font-medium"
            >
              {t.hero.openLauncher}
            </Button>
          </div>

          {/* Quiet De-Risking Fact Line (clean spaced items, zero middle dots) */}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-sm text-[var(--fg-muted)] tabular-nums">
            {t.hero.trustLine.split(/\s*·\s*/).map((part) => (
              <span key={part}>{part}</span>
            ))}
            <span>v{APP_VERSION}</span>
            <span>
              {APP_MIN_OS} {APP_ARCH}
            </span>
          </div>
        </div>

        {/* Centerpiece macOS Pro Showcase Window + Single Floating Foreground Story Card */}
        <div className="relative mx-auto mt-12 max-w-[1000px] sm:mt-14">
          <div
            data-continuous-corner="true"
            className={cn(
              "showcase-window overflow-hidden rounded-[16px]",
              activeTab === "globe" ? "lg:w-[92%]" : "w-full"
            )}
          >
            {/* Native macOS Titlebar */}
            <div className="flex h-11 items-center justify-between border-b border-[var(--border-subtle)] px-4">
              <div className="flex items-center gap-2" aria-hidden="true">
                <span className="h-3 w-3 rounded-full bg-[#ff5f57]" />
                <span className="h-3 w-3 rounded-full bg-[#febc2e]" />
                <span className="h-3 w-3 rounded-full bg-[#28c840]" />
              </div>

              <span className="text-[13px] font-medium text-[var(--fg-muted)]">Aplo</span>

              <button
                type="button"
                onClick={() => onSummon("")}
                aria-label={t.hero.openLauncher}
                className="inline-flex h-11 w-11 -mr-2 items-center justify-center rounded-[8px] text-[var(--fg-muted)] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[var(--bg-recessed)] [@media(hover:hover)_and_(pointer:fine)]:hover:text-[var(--fg-primary)] active:scale-[0.97] transition-[transform,background-color,color] duration-[160ms] ease-[var(--ease-out)]"
              >
                <ArrowUpRight className="h-4 w-4" />
              </button>
            </div>

            {/* Active Showcase Canvas */}
            {activeTab === "globe" && (
              <EmbeddedGlobe
                selectedId={selectedNode.id}
                onSelectNode={setSelectedNode}
                onOpenLauncher={() => onSummon(selectedNode.initials)}
              />
            )}

            {activeTab === "search" && (
              <div className="flex min-h-[340px] flex-col justify-center gap-6 px-5 py-8 sm:min-h-[440px] sm:px-12 lg:min-h-[500px]">
                <div className="mx-auto w-full max-w-[640px] space-y-4">
                  <div className="flex h-13 items-center gap-3 rounded-[14px] border border-[var(--border-strong)] bg-[var(--bg-recessed)] px-4">
                    <Search className="h-4 w-4 shrink-0 text-[var(--fg-secondary)]" />
                    <span className="font-mono text-[15px] text-[var(--fg-primary)]">
                      = (128 + 64) * 3
                    </span>
                    <span className="ml-auto font-mono text-sm font-semibold text-[var(--accent-emerald)] tabular-nums">
                      = 576
                    </span>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="flex items-center gap-3.5 rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-recessed)] p-4">
                      <NodeIcon node={GLOBE_NODES[1]} />
                      <div className="min-w-0">
                        <div className="font-mono text-xs text-[var(--fg-muted)]">bwl →</div>
                        <div className="truncate text-[15px] font-semibold text-[var(--fg-primary)]">
                          {locale === "zh" ? "备忘录" : "Notes"}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3.5 rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-recessed)] p-4">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] bg-[var(--accent-soft)] text-[var(--fg-primary)]">
                        <Calculator className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="font-mono text-xs text-[var(--fg-muted)]">＝０．５ × ４</div>
                        <div className="truncate font-mono text-[15px] font-semibold tabular-nums text-[var(--fg-primary)]">
                          = 2
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-recessed)] px-4 py-3.5 text-sm">
                    <div className="flex items-center gap-3 font-mono text-[var(--fg-primary)]">
                      <span>/sleep</span>
                      <span>/lock</span>
                      <span>/trash</span>
                    </div>
                    <span className="text-[var(--fg-secondary)]">{t.stage.safeCancelInline}</span>
                  </div>
                </div>
              </div>
            )}

            {activeTab === "layouts" && (
              <div className="flex min-h-[340px] flex-col items-center justify-center gap-6 px-5 py-8 sm:min-h-[440px] sm:px-10 lg:min-h-[500px]">
                <div className="inline-flex items-center gap-1 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-recessed)] p-1">
                  {(["compact", "full"] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setLayoutPreview(m)}
                      className={cn(
                        "rounded-[8px] px-4 py-1.5 text-xs font-semibold transition-colors duration-[160ms] ease-[var(--ease-out)]",
                        layoutPreview === m
                          ? "bg-[var(--accent-primary)] text-[var(--fg-on-accent)]"
                          : "text-[var(--fg-secondary)] hover:text-[var(--fg-primary)]"
                      )}
                    >
                      {m === "compact" ? t.morph.compact : t.morph.full}
                    </button>
                  ))}
                </div>

                <div
                  className={cn(
                    "mx-auto rounded-[14px] border border-[var(--border-strong)] bg-[var(--bg-recessed)] p-5",
                    layoutPreview === "compact" ? "w-full max-w-[440px]" : "w-full max-w-[760px]"
                  )}
                >
                  <div
                    className={cn(
                      "grid place-items-center gap-y-4 gap-x-3",
                      layoutPreview === "compact" ? "grid-cols-4 sm:grid-cols-5" : "grid-cols-4 sm:grid-cols-7"
                    )}
                  >
                    {GLOBE_NODES.slice(0, layoutPreview === "compact" ? 10 : 14).map((node) => (
                      <div key={node.id} className="flex flex-col items-center gap-1.5 min-w-0">
                        <NodeIcon node={node} size="sm" />
                        <span className="max-w-[68px] truncate text-xs text-[var(--fg-secondary)]">
                          {locale === "zh" ? node.zh : node.en}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {activeTab === "folders" && (
              <div className="flex min-h-[340px] flex-col items-center justify-center px-5 py-8 sm:min-h-[440px] sm:px-12 lg:min-h-[500px]">
                <div className="mx-auto w-full max-w-[540px] space-y-5">
                  <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3.5">
                    <div className="flex items-center gap-2.5 text-[15px] font-semibold text-[var(--fg-primary)]">
                      <FolderOpen className="h-4 w-4 text-[var(--fg-secondary)]" />
                      <span>{t.stage.folderSampleTitle}</span>
                    </div>
                    <span className="font-mono text-xs text-[var(--fg-secondary)] tabular-nums">
                      50 {t.instrument.steps}
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-4 pt-1">
                    {GLOBE_NODES.slice(4, 12).map((node) => (
                      <div key={node.id} className="flex flex-col items-center gap-1.5">
                        <NodeIcon node={node} />
                        <span className="max-w-[72px] truncate text-xs text-[var(--fg-secondary)]">
                          {locale === "zh" ? node.zh : node.en}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Foreground Overlapping Story Card (Visible on 3D Globe Tab) */}
          {activeTab === "globe" && (
            <aside
              aria-label={t.stage.floatingCardAria}
              data-continuous-corner="true"
              className="floating-story-card mt-4 rounded-[14px] p-4 sm:p-5 lg:absolute lg:right-0 lg:bottom-8 lg:z-40 lg:mt-0 lg:w-[300px]"
            >
              <div className="flex items-center justify-between gap-2 text-xs text-[var(--fg-muted)]">
                <span className="inline-flex items-center gap-1.5 font-mono font-semibold text-[var(--fg-primary)]">
                  <span>{selectedNode.initials}</span>
                  <ArrowRight className="h-3 w-3 opacity-60" />
                  <span className="font-sans">
                    {locale === "zh" ? selectedNode.zh : selectedNode.en}
                  </span>
                </span>
                <span className="font-mono tabular-nums">v{selectedNode.version}</span>
              </div>

              <div className="mt-3.5 flex items-center gap-3.5">
                <NodeIcon node={selectedNode} size="lg" />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[16px] font-bold text-[var(--fg-primary)]">
                    {locale === "zh" ? selectedNode.zh : selectedNode.en}
                  </div>
                  <div className="mt-0.5 flex items-center gap-2.5 text-xs text-[var(--fg-secondary)] tabular-nums">
                    <span>{selectedNode.arch}</span>
                    <span>{selectedNode.sizeMB} MB</span>
                  </div>
                </div>
                <Button
                  variant="tactile"
                  size="xs"
                  radiusPx={8}
                  onClick={() => onSummon(selectedNode.initials)}
                  className="shrink-0 px-3"
                >
                  {t.stage.tryAppBtn}
                </Button>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-[var(--border-subtle)] pt-3 text-xs">
                <span className="inline-flex items-center gap-1.5 font-medium text-[var(--accent-emerald)]">
                  <Check className="h-3.5 w-3.5" />
                  <span>{t.stage.floatingStatus}</span>
                </span>
                <span className="text-[var(--fg-muted)]">{t.stage.floatingHint}</span>
              </div>
            </aside>
          )}
        </div>

        {/* 4-Tab Concentric Switcher + Concise Caption + Full Demo Trigger */}
        <div className="mt-7 flex flex-col items-center gap-4 text-center">
          <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as ShowcaseTab)}>
            <TabsList className="p-1">
              <TabsTrigger value="globe" className="px-4 text-[14px]">
                {t.stage.tabGlobe}
              </TabsTrigger>
              <TabsTrigger value="search" className="px-4 text-[14px]">
                {t.stage.tabSearch}
              </TabsTrigger>
              <TabsTrigger value="layouts" className="px-4 text-[14px]">
                {t.stage.tabLayouts}
              </TabsTrigger>
              <TabsTrigger value="folders" className="px-4 text-[14px]">
                {t.stage.tabFolders}
              </TabsTrigger>
            </TabsList>
          </Tabs>

          <p className="max-w-[52ch] text-[15px] text-[var(--fg-secondary)]">
            {tabCaptions[activeTab]}
          </p>

          <button
            type="button"
            onClick={() => onSummon("")}
            data-continuous-corner="true"
            className="inline-flex items-center gap-2 rounded-[10px] border border-[var(--border-strong)] bg-[var(--accent-soft)] px-4.5 py-2.5 text-[14px] font-semibold text-[var(--fg-primary)] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[var(--bg-recessed-hover)] active:scale-[0.97] transition-[transform,background-color] duration-[160ms] ease-[var(--ease-out)]"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            <span>{t.stage.launchFullDemo}</span>
          </button>
        </div>
      </div>
    </section>
  );
}
