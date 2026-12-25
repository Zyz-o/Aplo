import { useCallback, useEffect, useLayoutEffect, useRef } from "react";
import { Download } from "lucide-react";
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
import { Button } from "@/components/ui";
import { AppGlyph } from "./app-glyph";
import { VectorAppIcon } from "./mini-icons";

// 16-degree terrestrial obliquity for a mounted desk-globe posture
const AXIAL_TILT_RAD = (16 * Math.PI) / 180;
const COS_TILT = Math.cos(AXIAL_TILT_RAD);
const SIN_TILT = Math.sin(AXIAL_TILT_RAD);

function GlobeNodeTile({ node }: { node: GlobeAppNode }) {
  const dimClass = "h-10 w-10 sm:h-11 sm:w-11 lg:h-12 lg:w-12";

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
    return <AppGlyph app={mockApp} className={dimClass} />;
  }

  return (
    <div className={cn("shrink-0", dimClass)}>
      <VectorAppIcon
        icon={node.vectorIcon ?? "star"}
        bg={node.vectorBg ?? "linear-gradient(145deg, #334155, #0F172A)"}
      />
    </div>
  );
}

/**
 * Taste-Skill Compliant Landing Hero:
 * - Offer and next step clear within 3 seconds (grouped H1, >=18px lead, max 2 actions, 1 plain fact line)
 * - Zero eyebrows, zero uppercase mono tags, zero badges, zero decorative lines/crosshairs, zero colored glow
 * - Frameless sculptural 3D rotating obsidian app globe grounded with single upper-left light + offset contact shadow
 * - All controls, search, and detailed settings live cleanly below on first scroll
 */
export function HeroGlobe({
  onSummon,
}: {
  onSummon: (initialQuery?: string) => void;
}) {
  const { locale, t } = useI18n();
  const { theme } = useTheme();

  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const nodeRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const labelRefs = useRef<Array<HTMLSpanElement | null>>([]);

  // Start angled cleanly toward Finder / Notes / Terminal on the front hemisphere
  const initialRot = getTargetRotationForNode(GLOBE_NODES[1]);

  const simRef = useRef({
    rotY: initialRot.rotY - 0.16,
    rotX: 0.22,
    velY: 0,
    velX: 0,
    dragging: false,
    pointerId: -1,
    lastX: 0,
    lastY: 0,
    movedPx: 0,
    hovered: false,
    width: 600,
    height: 560,
  });

  const themeRef = useRef(theme);
  const paintRef = useRef<() => void>(() => {});

  const paintGlobe = useCallback(() => {
    const sim = simRef.current;
    const isDark = themeRef.current === "dark";

    const w = sim.width;
    const h = sim.height;
    const cx = w / 2;
    const cy = h * 0.47;
    const radius = Math.min(w, h) * (w < 460 ? 0.40 : 0.415);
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

    // 1. Project all 28 macOS app nodes cleanly in 3D space (zero React state churn)
    for (let i = 0; i < GLOBE_NODES.length; i++) {
      const node = GLOBE_NODES[i];
      const el = nodeRefs.current[i];
      if (!el) continue;

      const { sx, sy, z } = projectPoint(node.x, node.y, node.z);
      const depthNorm = (z + 1) / 2;
      const scale = (w < 460 ? 0.52 : 0.56) + depthNorm * (w < 460 ? 0.46 : 0.56);

      const opacity = z < -0.04 ? 0.11 + Math.max(0, (z + 1) * 0.18) : 0.48 + z * 0.52;
      const zIndex = z < -0.04 ? Math.round((z + 1) * 20) : 42 + Math.round(z * 54);

      const visibleFront = z >= -0.04;
      const focusableFront = z >= 0.25;
      el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -50%) scale(${scale.toFixed(3)})`;
      el.style.opacity = opacity.toFixed(3);
      el.style.zIndex = String(zIndex);
      el.style.pointerEvents = visibleFront ? "auto" : "none";
      el.style.filter = !visibleFront ? "saturate(0.3) brightness(0.66)" : "none";
      el.tabIndex = focusableFront ? 0 : -1;
      el.setAttribute("aria-hidden", focusableFront ? "false" : "true");

      const labelEl = labelRefs.current[i];
      if (labelEl) {
        labelEl.style.opacity = z > 0.52 ? Math.min(1, (z - 0.46) * 2.1).toFixed(2) : "0";
      }
    }

    // 2. Render Matte Obsidian Sphere (Upper-Left Key Light, 3 Tones, Contact + Ambient Shadow)
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!ctx) return;

    ctx.clearRect(0, 0, w, h);

    // 2a. Grounded dual shadow offset down-right (away from upper-left key light)
    const shadowX = cx + radius * 0.08;
    const shadowY = cy + radius * 1.15;

    // Wide ambient ground shadow
    const ambientGrad = ctx.createRadialGradient(
      shadowX,
      shadowY,
      radius * 0.06,
      shadowX,
      shadowY,
      radius * 0.88
    );
    if (isDark) {
      ambientGrad.addColorStop(0, "rgba(0, 0, 0, 0.88)");
      ambientGrad.addColorStop(0.52, "rgba(0, 0, 0, 0.34)");
      ambientGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
    } else {
      ambientGrad.addColorStop(0, "rgba(11, 12, 15, 0.20)");
      ambientGrad.addColorStop(0.55, "rgba(11, 12, 15, 0.06)");
      ambientGrad.addColorStop(1, "rgba(11, 12, 15, 0)");
    }
    ctx.save();
    ctx.translate(shadowX, shadowY);
    ctx.scale(1, 0.16);
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.88, 0, Math.PI * 2);
    ctx.fillStyle = ambientGrad;
    ctx.fill();
    ctx.restore();

    // Tight contact shadow directly beneath the meridian stand base
    const contactGrad = ctx.createRadialGradient(
      shadowX,
      shadowY,
      radius * 0.02,
      shadowX,
      shadowY,
      radius * 0.34
    );
    if (isDark) {
      contactGrad.addColorStop(0, "rgba(0, 0, 0, 0.95)");
      contactGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
    } else {
      contactGrad.addColorStop(0, "rgba(11, 12, 15, 0.36)");
      contactGrad.addColorStop(1, "rgba(11, 12, 15, 0)");
    }
    ctx.save();
    ctx.translate(shadowX, shadowY);
    ctx.scale(1, 0.14);
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.34, 0, Math.PI * 2);
    ctx.fillStyle = contactGrad;
    ctx.fill();
    ctx.restore();

    // 2b. Tilted Machined Titanium Half-Meridian Desk Globe Cradle & Polar Pivot Pins
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(AXIAL_TILT_RAD);

    ctx.beginPath();
    ctx.arc(0, 0, radius * 1.11, 0, Math.PI * 2);
    ctx.strokeStyle = isDark ? "rgba(255, 255, 255, 0.06)" : "rgba(11, 12, 15, 0.08)";
    ctx.lineWidth = 1;
    ctx.stroke();

    // Sculpted half-meridian arc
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

    // North & South axis pins
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(0, dir * radius * 1.0);
      ctx.lineTo(0, dir * radius * 1.13);
      ctx.strokeStyle = isDark ? "rgba(255, 255, 255, 0.42)" : "rgba(11, 12, 15, 0.42)";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, dir * radius * 1.11, 2.5, 0, Math.PI * 2);
      ctx.fillStyle = isDark ? "rgba(244, 244, 246, 0.85)" : "rgba(11, 12, 15, 0.72)";
      ctx.fill();
    }
    ctx.restore();

    // 2c. Three-Tone Matte Obsidian Sphere Core (Lit upper-left -> Mid -> Deep core shadow)
    const sphereGrad = ctx.createRadialGradient(
      cx - radius * 0.36,
      cy - radius * 0.38,
      radius * 0.04,
      cx,
      cy,
      radius * 1.01
    );
    if (isDark) {
      sphereGrad.addColorStop(0, "rgba(52, 56, 66, 0.82)");
      sphereGrad.addColorStop(0.28, "rgba(22, 24, 29, 0.86)");
      sphereGrad.addColorStop(0.74, "rgba(8, 9, 12, 0.90)");
      sphereGrad.addColorStop(0.94, "rgba(18, 20, 26, 0.88)");
      sphereGrad.addColorStop(1, "rgba(255, 255, 255, 0.18)");
    } else {
      sphereGrad.addColorStop(0, "rgba(255, 255, 255, 0.88)");
      sphereGrad.addColorStop(0.45, "rgba(232, 234, 240, 0.82)");
      sphereGrad.addColorStop(0.84, "rgba(202, 206, 215, 0.86)");
      sphereGrad.addColorStop(1, "rgba(11, 12, 15, 0.16)");
    }

    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fillStyle = sphereGrad;
    ctx.fill();

    // 2d. 3D Geodesic Latitude Parallels & Longitude Meridians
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

    // Subtle equatorial intersection pips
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

    // 2e. 1.25px Directional Rim Light (brighter on upper-left lit edge, dark on far edge)
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    const rimStroke = ctx.createLinearGradient(
      cx - radius,
      cy - radius,
      cx + radius,
      cy + radius
    );
    if (isDark) {
      rimStroke.addColorStop(0, "rgba(255, 255, 255, 0.46)");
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
  }, []);

  paintRef.current = paintGlobe;

  useEffect(() => {
    themeRef.current = theme;
    paintRef.current();
  }, [theme]);

  // Synchronous Frame-0 layout & Retina canvas sizing (never flashes empty or stacked)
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

  // Smooth 60/120fps planetary rotation & inertia loop:
  // Pauses automatically when scrolled out of view, tab hidden, or prefers-reduced-motion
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

    const tick = () => {
      const sim = simRef.current;
      const pageVisible = typeof document === "undefined" || !document.hidden;

      if (inViewport && pageVisible && !sim.dragging) {
        if (Math.abs(sim.velY) > 0.0001 || Math.abs(sim.velX) > 0.0001) {
          sim.rotY += sim.velY;
          sim.rotX = Math.max(-0.98, Math.min(0.98, sim.rotX + sim.velX));
          sim.velY *= 0.945;
          sim.velX *= 0.92;
          paintRef.current();
        } else if (!sim.hovered && !reducedMotion) {
          sim.rotY += 0.0024;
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
    simRef.current.dragging = true;
    simRef.current.pointerId = e.pointerId;
    simRef.current.lastX = e.clientX;
    simRef.current.lastY = e.clientY;
    simRef.current.movedPx = 0;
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
      onSummon("");
    }
  };

  return (
    <section
      id="top"
      className="obsidian-stage-bg relative flex min-h-[min(100svh,880px)] items-center overflow-hidden pt-20 pb-8 sm:pt-24 sm:pb-12"
    >
      {/* Subtle 5% matte grain on dark ground */}
      <div className="etched-grain pointer-events-none absolute inset-0 z-0" aria-hidden="true" />

      <div className="relative z-10 mx-auto grid w-full max-w-[1240px] items-center gap-8 px-4 sm:px-6 lg:grid-cols-12 lg:gap-6">
        {/* LEFT: One tight, 3-second readable copy & action stack (<=32 words, >=18px lead, max 2 actions) */}
        <div className="flex flex-col items-start gap-6 lg:col-span-5">
          <div className="space-y-4">
            <h1 className="text-[40px] font-bold leading-[1.06] tracking-[-0.038em] text-[var(--fg-primary)] sm:text-[52px] lg:text-[58px]">
              {t.hero.headline}
            </h1>
            <p className="max-w-[44ch] text-[18px] leading-[1.58] text-[var(--fg-secondary)] sm:text-[19px]">
              {t.hero.lead}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <a href={GITHUB_RELEASES_URL} target="_blank" rel="noopener noreferrer">
              <Button variant="accent" size="lg" radiusPx={12} className="h-12 px-6 text-[15px]">
                <Download className="h-4 w-4" />
                <span>{t.hero.download}</span>
              </Button>
            </a>
            <Button
              variant="tactile"
              size="lg"
              radiusPx={12}
              onClick={() => onSummon("")}
              className="h-12 px-5 text-[15px]"
            >
              {t.hero.openLauncher}
            </Button>
          </div>

          <p className="text-sm text-[var(--fg-muted)] tabular-nums">
            Aplo {APP_VERSION} · {APP_MIN_OS} · {APP_ARCH} · GPL-3.0
          </p>
        </div>

        {/* RIGHT: Frameless Sculptural 3D Rotating Obsidian App Globe */}
        <div className="lg:col-span-7">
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
            className="relative mx-auto h-[350px] w-full max-w-[680px] cursor-grab touch-none select-none rounded-[24px] active:cursor-grabbing sm:h-[480px] lg:h-[580px]"
          >
            {/* Smoked Obsidian Sphere & Geodesic Meridians Canvas (z-30 between back & front nodes) */}
            <canvas
              ref={canvasRef}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-30 block h-full w-full"
            />

            {/* 28 Draggable & Clickable 3D-Projected macOS App Icons */}
            {GLOBE_NODES.map((node, index) => {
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
                    onSummon(node.initials);
                  }}
                  aria-label={`${t.hero.openAppPrefix} ${title}`}
                  className="group absolute top-0 left-0 flex flex-col items-center gap-1 rounded-[16px] p-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--fg-primary)]"
                >
                  <span className="relative flex items-center justify-center rounded-[14px] p-[2px] group-hover:ring-1 group-hover:ring-[var(--fg-primary)]/45">
                    <GlobeNodeTile node={node} />
                  </span>
                  <span
                    ref={(el) => {
                      labelRefs.current[index] = el;
                    }}
                    className="pointer-events-none max-w-[84px] truncate rounded-[6px] bg-[var(--bg-canvas)]/84 px-1.5 py-0.5 text-xs font-medium leading-tight text-[var(--fg-primary)]"
                  >
                    {title}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
