import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  Calculator,
  Check,
  ChevronRight,
  Compass,
  Download,
  ExternalLink,
  Play,
  RotateCcw,
  Search,
  ShieldAlert,
  Sparkles,
  X,
} from "lucide-react";
import { useI18n } from "@/i18n/context";
import { useTheme } from "@/theme/context";
import { APP_ARCH, APP_MIN_OS, APP_VERSION, GITHUB_RELEASES_URL } from "@/lib/constants";
import { calculate } from "@/lib/calculator";
import { SLASH_COMMANDS, type AppCategory, type MockApp, type SlashCommand } from "@/lib/apps-data";
import {
  GLOBE_NODES,
  getTargetRotationForNode,
  matchGlobeNode,
  type GlobeAppNode,
} from "@/lib/globe-nodes";
import { cn } from "@/lib/utils";
import {
  Badge,
  Button,
  CopyButton,
  Kbd,
  Surface,
  Switch,
  Tabs,
  TabsList,
  TabsTrigger,
} from "@/components/ui";
import { AppGlyph } from "./app-glyph";
import { VectorAppIcon } from "./mini-icons";

function GlobeIconVisual({ node, size = "md" }: { node: GlobeAppNode; size?: "sm" | "md" | "lg" }) {
  const dimClass =
    size === "sm"
      ? "h-8 w-8"
      : size === "lg"
        ? "h-14 w-14"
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

function formatCoord(deg: number, pos: string, neg: string) {
  const dir = deg >= 0 ? pos : neg;
  return `${dir} ${Math.abs(deg).toFixed(1).padStart(4, "0")}°`;
}

const FEATURED_SHORTCUT_IDS = [
  "finder",
  "terminal",
  "notes",
  "safari",
  "wechat",
  "music",
  "xcode",
  "vscode",
  "canvas",
] as const;
// Subtle terrestrial axial obliquity (16 deg) for authentic mounted desk-globe feel
const AXIAL_TILT_RAD = (16 * Math.PI) / 180;
const COS_TILT = Math.cos(AXIAL_TILT_RAD);
const SIN_TILT = Math.sin(AXIAL_TILT_RAD);

export function OrbitalGlobe({
  onSummon,
}: {
  onSummon: (initialQuery?: string) => void;
}) {
  const { locale, t } = useI18n();
  const { theme } = useTheme();

  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<"all" | AppCategory>("all");
  const [selectedId, setSelectedId] = useState<string>("notes");
  const [autoSpin, setAutoSpin] = useState(true);
  const [showGrid, setShowGrid] = useState(true);
  const [launchToast, setLaunchToast] = useState<string | null>(null);
  const [telemetry, setTelemetry] = useState({ lat: 14.2, lon: 38.6 });

  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const nodeRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const labelRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const toastTimerRef = useRef<number | null>(null);

  const mathResult = useMemo(() => calculate(query), [query]);

  const slashMatch = useMemo<SlashCommand | null>(() => {
    const q = query.trim().toLowerCase();
    if (!q.startsWith("/")) return null;
    const cmdText = q.slice(1);
    if (!cmdText) return SLASH_COMMANDS[0];
    return (
      SLASH_COMMANDS.find((c) => c.aliases.some((a) => a.toLowerCase().startsWith(cmdText))) ??
      null
    );
  }, [query]);

  const matchedIds = useMemo(() => {
    if (mathResult !== null || slashMatch !== null) {
      return new Set<string>(GLOBE_NODES.map((n) => n.id));
    }
    const set = new Set<string>();
    for (const node of GLOBE_NODES) {
      const catOk = category === "all" || node.category === category;
      const queryOk = matchGlobeNode(node, query);
      if (catOk && queryOk) set.add(node.id);
    }
    return set;
  }, [category, mathResult, query, slashMatch]);

  const selectedNode = useMemo(
    () => GLOBE_NODES.find((n) => n.id === selectedId) ?? GLOBE_NODES[1],
    [selectedId]
  );

  // Start facing Notes ("bwl") cleanly on the front hemisphere at Frame 0
  const initialRot = useMemo(() => getTargetRotationForNode(GLOBE_NODES[1]), []);

  const simRef = useRef({
    rotY: initialRot.rotY - 0.18,
    rotX: Math.max(-0.55, Math.min(0.55, initialRot.rotX * 0.5)),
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
    width: 720,
    height: 500,
    lastTelemetryMs: 0,
  });

  const flagsRef = useRef({
    autoSpin,
    showGrid,
    theme,
    selectedId,
    matchedIds,
    hasActiveFilter: false,
  });

  const drawFrameRef = useRef<() => void>(() => {});

  // Paint one exact 3D frame synchronously (used on Frame 0, Resize, State Change, and rAF loop)
  const paintGlobe = useCallback(() => {
    const sim = simRef.current;
    const flags = flagsRef.current;
    const isDark = flags.theme === "dark";

    const w = sim.width;
    const h = sim.height;
    const cx = w / 2;
    const cy = h / 2;
    const radius = Math.min(w, h) * (w < 460 ? 0.39 : 0.405);
    const fov = radius * 3.1;

    const cosY = Math.cos(sim.rotY);
    const sinY = Math.sin(sim.rotY);
    const cosX = Math.cos(sim.rotX);
    const sinX = Math.sin(sim.rotX);

    // Project a unit-sphere point with yaw (rotY), pitch (rotX), and subtle terrestrial axial tilt
    const projectPoint = (x0: number, y0: number, z0: number) => {
      const x1 = x0 * cosY + z0 * sinY;
      const y1 = y0;
      const z1 = -x0 * sinY + z0 * cosY;

      const x2 = x1;
      const y2 = y1 * cosX - z1 * sinX;
      const z2 = y1 * sinX + z1 * cosX;

      // Apply terrestrial 16-deg axial obliquity in screen XY plane
      const xt = x2 * COS_TILT - y2 * SIN_TILT;
      const yt = x2 * SIN_TILT + y2 * COS_TILT;

      const persp = fov / (fov - z2 * radius);
      return {
        sx: cx + xt * radius * persp,
        sy: cy + yt * radius * persp,
        z: z2,
        persp,
      };
    };

    // 1. Update all 28 DOM App Node transforms directly (zero React re-render overhead)
    let selectedProjected: { sx: number; sy: number; z: number } | null = null;

    for (let i = 0; i < GLOBE_NODES.length; i++) {
      const node = GLOBE_NODES[i];
      const el = nodeRefs.current[i];
      if (!el) continue;

      const { sx, sy, z } = projectPoint(node.x, node.y, node.z);
      const isSelected = node.id === flags.selectedId;
      const isMatched = flags.matchedIds.has(node.id);

      if (isSelected) {
        selectedProjected = { sx, sy, z };
      }

      const depthNorm = (z + 1) / 2;
      const baseScale = (w < 460 ? 0.54 : 0.58) + depthNorm * (w < 460 ? 0.46 : 0.54);
      const scale = isSelected && z > 0.2 ? baseScale * 1.1 : baseScale;

      let opacity: number;
      if (z < -0.04) {
        opacity = 0.12 + Math.max(0, (z + 1) * 0.19);
      } else {
        opacity = 0.46 + z * 0.54;
      }

      if (flags.hasActiveFilter && !isMatched) {
        opacity *= 0.2;
      }

      // Layer sandwich: back nodes (0..22) -> obsidian sphere canvas (30) -> front nodes (42..96)
      const zIndex = z < -0.04 ? Math.round((z + 1) * 20) : 42 + Math.round(z * 54);

      el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -50%) scale(${scale.toFixed(3)})`;
      el.style.opacity = opacity.toFixed(3);
      el.style.zIndex = String(zIndex);
      el.style.pointerEvents = z >= -0.04 ? "auto" : "none";
      el.style.filter =
        z < -0.04
          ? "saturate(0.32) brightness(0.68)"
          : flags.hasActiveFilter && !isMatched
            ? "saturate(0.22) brightness(0.65)"
            : "none";

      const labelEl = labelRefs.current[i];
      if (labelEl) {
        const showLabel =
          (z > 0.44 && (!flags.hasActiveFilter || isMatched)) || (isSelected && z > 0.08);
        labelEl.style.opacity = showLabel
          ? isSelected
            ? "1"
            : Math.min(1, (z - 0.36) * 1.65).toFixed(2)
          : "0";
      }
    }

    // 2. Render Sculpted Obsidian Terrestrial Globe & Machined Meridian Bezel on Canvas
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!ctx) return;

    ctx.clearRect(0, 0, w, h);

    // 2a. Soft ambient studio halo & floor shadow beneath the suspended obsidian globe
    if (isDark) {
      const aura = ctx.createRadialGradient(cx, cy, radius * 0.55, cx, cy, radius * 1.48);
      aura.addColorStop(0, "rgba(255, 255, 255, 0.042)");
      aura.addColorStop(0.6, "rgba(255, 255, 255, 0.014)");
      aura.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(cx, cy, radius * 1.48, 0, Math.PI * 2);
      ctx.fill();
    }

    const floorGrad = ctx.createRadialGradient(
      cx,
      cy + radius * 1.12,
      radius * 0.06,
      cx,
      cy + radius * 1.12,
      radius * 0.86
    );
    if (isDark) {
      floorGrad.addColorStop(0, "rgba(0, 0, 0, 0.85)");
      floorGrad.addColorStop(0.55, "rgba(0, 0, 0, 0.32)");
      floorGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
    } else {
      floorGrad.addColorStop(0, "rgba(11, 12, 15, 0.18)");
      floorGrad.addColorStop(0.55, "rgba(11, 12, 15, 0.05)");
      floorGrad.addColorStop(1, "rgba(11, 12, 15, 0)");
    }
    ctx.save();
    ctx.translate(cx, cy + radius * 1.12);
    ctx.scale(1, 0.18);
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.86, 0, Math.PI * 2);
    ctx.fillStyle = floorGrad;
    ctx.fill();
    ctx.restore();

    // 2b. Machined Titanium Half-Meridian Desk-Globe Cradle Arc (tilted 16 deg like a real globe!)
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(AXIAL_TILT_RAD);

    // Subtle full outer calibration ring (1.13 R)
    ctx.beginPath();
    ctx.arc(0, 0, radius * 1.13, 0, Math.PI * 2);
    ctx.strokeStyle = isDark ? "rgba(255, 255, 255, 0.07)" : "rgba(11, 12, 15, 0.09)";
    ctx.lineWidth = 1;
    ctx.stroke();

    // Sculpted right-side meridian cradle arc (top pole -> east -> bottom pole)
    ctx.beginPath();
    ctx.arc(0, 0, radius * 1.13, -Math.PI * 0.5, Math.PI * 0.5);
    ctx.strokeStyle = isDark ? "rgba(255, 255, 255, 0.24)" : "rgba(11, 12, 15, 0.26)";
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Degree tick marks along the cradle meridian every 15 deg
    for (let deg = -75; deg <= 75; deg += 15) {
      const rad = (deg * Math.PI) / 180;
      const major = deg % 30 === 0;
      const rIn = radius * (major ? 1.095 : 1.11);
      const rOut = radius * 1.13;
      ctx.beginPath();
      ctx.moveTo(Math.cos(rad) * rIn, Math.sin(rad) * rIn);
      ctx.lineTo(Math.cos(rad) * rOut, Math.sin(rad) * rOut);
      ctx.strokeStyle = major
        ? isDark
          ? "rgba(255, 255, 255, 0.34)"
          : "rgba(11, 12, 15, 0.34)"
        : isDark
          ? "rgba(255, 255, 255, 0.14)"
          : "rgba(11, 12, 15, 0.14)";
      ctx.lineWidth = major ? 1.2 : 0.8;
      ctx.stroke();
    }

    // North & South polar axis pivot pins connecting cradle to the obsidian sphere
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(0, dir * radius * 1.0);
      ctx.lineTo(0, dir * radius * 1.15);
      ctx.strokeStyle = isDark ? "rgba(255, 255, 255, 0.42)" : "rgba(11, 12, 15, 0.42)";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, dir * radius * 1.13, 2.6, 0, Math.PI * 2);
      ctx.fillStyle = isDark ? "rgba(244, 244, 246, 0.82)" : "rgba(11, 12, 15, 0.72)";
      ctx.fill();
    }
    ctx.restore();

    // 2c. Smoked Matte Obsidian Sphere Volume Core (semi-translucent dark crystal)
    const sphereGrad = ctx.createRadialGradient(
      cx - radius * 0.34,
      cy - radius * 0.36,
      radius * 0.04,
      cx,
      cy,
      radius * 1.01
    );
    if (isDark) {
      sphereGrad.addColorStop(0, "rgba(48, 52, 62, 0.78)");
      sphereGrad.addColorStop(0.28, "rgba(20, 22, 27, 0.83)");
      sphereGrad.addColorStop(0.72, "rgba(8, 9, 12, 0.88)");
      sphereGrad.addColorStop(0.94, "rgba(22, 24, 30, 0.86)");
      sphereGrad.addColorStop(1, "rgba(255, 255, 255, 0.22)");
    } else {
      sphereGrad.addColorStop(0, "rgba(255, 255, 255, 0.86)");
      sphereGrad.addColorStop(0.45, "rgba(232, 234, 240, 0.80)");
      sphereGrad.addColorStop(0.84, "rgba(202, 206, 215, 0.84)");
      sphereGrad.addColorStop(1, "rgba(11, 12, 15, 0.16)");
    }

    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fillStyle = sphereGrad;
    ctx.fill();

    // 2d. True 3D Geodesic Latitude Parallels & Longitude Meridians clipped to the sphere
    if (flags.showGrid) {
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
          const zMid = (a.z + b.z) * 0.5;
          const front = zMid >= 0;

          ctx.beginPath();
          ctx.moveTo(a.sx, a.sy);
          ctx.lineTo(b.sx, b.sy);

          if (isDark) {
            if (isEquator) {
              ctx.strokeStyle = front
                ? "rgba(255, 255, 255, 0.30)"
                : "rgba(255, 255, 255, 0.06)";
              ctx.lineWidth = front ? 1.25 : 0.75;
            } else {
              ctx.strokeStyle = front
                ? "rgba(255, 255, 255, 0.14)"
                : "rgba(255, 255, 255, 0.032)";
              ctx.lineWidth = front ? 0.9 : 0.65;
            }
          } else {
            if (isEquator) {
              ctx.strokeStyle = front
                ? "rgba(11, 12, 15, 0.30)"
                : "rgba(11, 12, 15, 0.06)";
              ctx.lineWidth = front ? 1.25 : 0.75;
            } else {
              ctx.strokeStyle = front
                ? "rgba(11, 12, 15, 0.14)"
                : "rgba(11, 12, 15, 0.035)";
              ctx.lineWidth = front ? 0.9 : 0.65;
            }
          }
          ctx.stroke();
        }
      };

      const lats = [-60, -30, 0, 30, 60];
      const segs = 48;
      for (const lat of lats) {
        const latRad = (lat * Math.PI) / 180;
        const y0 = -Math.sin(latRad);
        const rLat = Math.cos(latRad);
        const pts: Array<{ sx: number; sy: number; z: number }> = [];
        for (let s = 0; s <= segs; s++) {
          const lon = (s / segs) * Math.PI * 2;
          pts.push(projectPoint(Math.cos(lon) * rLat, y0, Math.sin(lon) * rLat));
        }
        drawCurve(pts, lat === 0);
      }

      // 12 Longitude meridians (every 30 deg)
      const lonSegs = 36;
      for (let m = 0; m < 12; m++) {
        const lon = (m * 30 * Math.PI) / 180;
        const cosL = Math.cos(lon);
        const sinL = Math.sin(lon);
        const pts: Array<{ sx: number; sy: number; z: number }> = [];
        for (let s = 0; s <= lonSegs; s++) {
          const phi = -Math.PI / 2 + (s / lonSegs) * Math.PI;
          const rPhi = Math.cos(phi);
          pts.push(projectPoint(cosL * rPhi, -Math.sin(phi), sinL * rPhi));
        }
        drawCurve(pts, false);
      }

      // Equatorial micro-dot intersections (front hemisphere)
      for (let m = 0; m < 24; m++) {
        const lon = (m * 15 * Math.PI) / 180;
        const pt = projectPoint(Math.cos(lon), 0, Math.sin(lon));
        if (pt.z > 0.05) {
          ctx.beginPath();
          ctx.arc(pt.sx, pt.sy, m % 6 === 0 ? 2 : 1.1, 0, Math.PI * 2);
          ctx.fillStyle = isDark
            ? `rgba(255, 255, 255, ${(0.18 + pt.z * 0.38).toFixed(2)})`
            : `rgba(11, 12, 15, ${(0.16 + pt.z * 0.34).toFixed(2)})`;
          ctx.fill();
        }
      }

      ctx.restore();
    }

    // 2e. Precision Obsidian Rim Bevel & Studio Fresnel Crescent Highlight
    ctx.save();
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
      rimStroke.addColorStop(0.28, "rgba(255, 255, 255, 0.16)");
      rimStroke.addColorStop(0.68, "rgba(255, 255, 255, 0.05)");
      rimStroke.addColorStop(1, "rgba(255, 255, 255, 0.22)");
    } else {
      rimStroke.addColorStop(0, "rgba(255, 255, 255, 0.98)");
      rimStroke.addColorStop(0.45, "rgba(11, 12, 15, 0.16)");
      rimStroke.addColorStop(1, "rgba(11, 12, 15, 0.26)");
    }
    ctx.strokeStyle = rimStroke;
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // 2f. Targeting Reticle Halo around the currently focused front-hemisphere app
    if (selectedProjected && selectedProjected.z > 0.1) {
      const { sx, sy, z } = selectedProjected;
      const reticleAlpha = Math.min(0.9, z * 0.98);
      ctx.beginPath();
      ctx.arc(sx, sy, 36, 0, Math.PI * 2);
      ctx.strokeStyle = isDark
        ? `rgba(255, 255, 255, ${(reticleAlpha * 0.44).toFixed(2)})`
        : `rgba(11, 12, 15, ${(reticleAlpha * 0.38).toFixed(2)})`;
      ctx.lineWidth = 1.1;
      ctx.setLineDash([4, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();
  }, []);

  drawFrameRef.current = paintGlobe;

  useEffect(() => {
    flagsRef.current = {
      autoSpin,
      showGrid,
      theme,
      selectedId,
      matchedIds,
      hasActiveFilter:
        (query.trim().length > 0 && mathResult === null && slashMatch === null) ||
        category !== "all",
    };
    drawFrameRef.current();
  }, [autoSpin, category, matchedIds, mathResult, query, selectedId, showGrid, slashMatch, theme]);

  const flashToast = useCallback((msg: string) => {
    setLaunchToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setLaunchToast(null), 2200);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const focusNode = useCallback((node: GlobeAppNode) => {
    setSelectedId(node.id);
    const { rotY, rotX } = getTargetRotationForNode(node);
    simRef.current.targetY = rotY;
    simRef.current.targetX = rotX;
    simRef.current.velY = 0;
    simRef.current.velX = 0;
    drawFrameRef.current();
  }, []);

  useEffect(() => {
    if (mathResult !== null || slashMatch !== null) return;
    if (query.trim().length > 0) {
      const firstMatch = GLOBE_NODES.find((n) => matchedIds.has(n.id));
      if (firstMatch) {
        focusNode(firstMatch);
      }
    }
  }, [focusNode, matchedIds, mathResult, query, slashMatch]);

  const handleCategoryChange = useCallback(
    (next: string) => {
      const cat = next as "all" | AppCategory;
      setCategory(cat);
      if (cat !== "all") {
        const firstInCat = GLOBE_NODES.find((n) => n.category === cat);
        if (firstInCat) focusNode(firstInCat);
      }
    },
    [focusNode]
  );

  const resetAxis = useCallback(() => {
    setQuery("");
    setCategory("all");
    simRef.current.targetY = initialRot.rotY - 0.18;
    simRef.current.targetX = Math.max(-0.55, Math.min(0.55, initialRot.rotX * 0.5));
    simRef.current.velY = 0;
    simRef.current.velX = 0;
    setAutoSpin(true);
    drawFrameRef.current();
  }, [initialRot.rotX, initialRot.rotY]);

  // Synchronous Retina Canvas sizing + immediate Frame-0 paint BEFORE first browser paint
  useLayoutEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!stage || !canvas) return;

    const syncSize = () => {
      const rect = stage.getBoundingClientRect();
      const w = Math.max(260, Math.round(rect.width));
      const h = Math.max(260, Math.round(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      simRef.current.width = w;
      simRef.current.height = h;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      const ctx = canvas.getContext("2d");
      if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawFrameRef.current();
    };

    syncSize();
    const ro = new ResizeObserver(syncSize);
    ro.observe(stage);
    return () => ro.disconnect();
  }, []);

  // Continuous 60/120fps Planetary Spin, Drag Inertia & Slew Animation Loop
  useEffect(() => {
    let rafId = 0;
    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const step = (now: number) => {
      const sim = simRef.current;
      const flags = flagsRef.current;

      if (!sim.dragging) {
        if (sim.targetY !== null && sim.targetX !== null) {
          const dY = Math.atan2(
            Math.sin(sim.targetY - sim.rotY),
            Math.cos(sim.targetY - sim.rotY)
          );
          const dX = sim.targetX - sim.rotX;
          sim.rotY += dY * 0.12;
          sim.rotX += dX * 0.12;
          if (Math.abs(dY) < 0.004 && Math.abs(dX) < 0.004) {
            sim.rotY = sim.targetY;
            sim.rotX = sim.targetX;
            sim.targetY = null;
            sim.targetX = null;
          }
        } else if (Math.abs(sim.velY) > 0.0001 || Math.abs(sim.velX) > 0.0001) {
          sim.rotY += sim.velY;
          sim.rotX = Math.max(-1.02, Math.min(1.02, sim.rotX + sim.velX));
          sim.velY *= 0.942;
          sim.velX *= 0.915;
        } else if (flags.autoSpin && !sim.hovered && !reducedMotion) {
          sim.rotY += 0.0028;
        }
      }

      drawFrameRef.current();

      if (now - sim.lastTelemetryMs > 125) {
        sim.lastTelemetryMs = now;
        const lat = Math.round(((-sim.rotX * 180) / Math.PI) * 10) / 10;
        const rawLon = (((-sim.rotY * 180) / Math.PI) % 360 + 360) % 360;
        const lon = Math.round((rawLon > 180 ? rawLon - 360 : rawLon) * 10) / 10;
        setTelemetry((prev) => (prev.lat === lat && prev.lon === lon ? prev : { lat, lon }));
      }

      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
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

    const sensitivity = sim.width < 460 ? 0.0082 : 0.0062;
    sim.rotY += dx * sensitivity;
    sim.rotX = Math.max(-1.02, Math.min(1.02, sim.rotX - dy * sensitivity));
    sim.velY = dx * sensitivity * 0.72;
    sim.velX = -dy * sensitivity * 0.72;
    drawFrameRef.current();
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

  const categoryLabels: Record<"all" | AppCategory, string> = {
    all: t.instrument.catAll,
    dev: t.instrument.catDev,
    prod: t.instrument.catProd,
    design: t.instrument.catDesign,
    sys: t.instrument.catSys,
  };

  return (
    <section
      id="top"
      className="obsidian-stage-bg relative overflow-hidden pt-20 pb-10 sm:pt-24 sm:pb-14"
    >
      <div className="etched-grain pointer-events-none absolute inset-0 z-0" aria-hidden="true" />

      <div className="relative z-10 mx-auto max-w-[1240px] space-y-6 px-4 sm:px-6">
        {/* Compact Architectural Header Bar — Zero Cheesy Slogan */}
        <div className="flex flex-wrap items-end justify-between gap-4 pt-2">
          <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1.5">
            <h1 className="text-4xl font-bold tracking-[-0.045em] text-[var(--fg-primary)] sm:text-5xl">
              Aplo
            </h1>
            <span className="font-mono text-xs text-[var(--fg-secondary)] tabular-nums">
              v{APP_VERSION} · {APP_MIN_OS} · {APP_ARCH} · GPL-3.0
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a href={GITHUB_RELEASES_URL} target="_blank" rel="noopener noreferrer">
              <Button variant="accent" size="md" radiusPx={10}>
                <Download className="h-4 w-4" />
                <span>{t.hero.download}</span>
              </Button>
            </a>
            <Button variant="tactile" size="md" radiusPx={10} onClick={() => onSummon("")}>
              <Sparkles className="h-3.5 w-3.5 opacity-80" />
              <span>{t.hero.openLauncher}</span>
              <span className="ml-1 hidden items-center gap-0.5 sm:inline-flex">
                <Kbd size="sm">⌃</Kbd>
                <Kbd size="sm">⌥</Kbd>
                <Kbd size="sm">Space</Kbd>
              </span>
            </Button>
          </div>
        </div>

        {/* Main 12-Column Spatial Stage: 3D Rotating App Globe (8 cols) + Orbital Inspector Monolith (4 cols) */}
        <div className="grid items-stretch gap-4 lg:grid-cols-12">
          {/* LEFT: 3D Rotating Orbital App Globe Console */}
          <Surface
            radius={28}
            paddingStep={4}
            variant="elevated"
            className="flex flex-col justify-between gap-4 lg:col-span-8"
          >
            {/* Top Telemetry HUD Row */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-1">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-2 w-2 rounded-full bg-[var(--accent-emerald)]" />
                <span className="font-mono text-[11px] font-semibold tracking-[0.08em] uppercase text-[var(--fg-primary)]">
                  {t.globe.atlasTag}
                </span>
                <span className="hidden font-mono text-[11px] text-[var(--fg-muted)] tabular-nums sm:inline">
                  {formatCoord(telemetry.lat, "N", "S")} · {formatCoord(telemetry.lon, "E", "W")}
                </span>
              </div>

              <span className="font-mono text-[11px] text-[var(--fg-muted)]">
                {t.globe.dragHint}
              </span>
            </div>

            {/* Interactive 3D Rotating Sphere Viewport */}
            <Surface
              paddingStep={0}
              variant="recessed"
              inspectable={false}
              className="relative overflow-hidden"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-3 left-3 z-20 font-mono text-[11px] leading-none text-[var(--fg-muted)] select-none"
              >
                +
              </span>
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-3 right-3 z-20 font-mono text-[11px] leading-none text-[var(--fg-muted)] select-none"
              >
                +
              </span>
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-3 left-3 z-20 font-mono text-[11px] leading-none text-[var(--fg-muted)] select-none"
              >
                +
              </span>
              <span
                aria-hidden="true"
                className="pointer-events-none absolute right-3 bottom-3 z-20 font-mono text-[11px] leading-none text-[var(--fg-muted)] select-none"
              >
                +
              </span>

              <div
                ref={stageRef}
                role="region"
                aria-label={t.globe.stageAria}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerEnd}
                onPointerCancel={onPointerEnd}
                onMouseEnter={() => {
                  simRef.current.hovered = true;
                }}
                onMouseLeave={() => {
                  simRef.current.hovered = false;
                }}
                className="relative h-[340px] w-full cursor-grab touch-none select-none active:cursor-grabbing sm:h-[460px] lg:h-[510px]"
              >
                {/* Smoked Obsidian Sphere & 3D Meridian Canvas sits at z-30 (between back nodes z<=20 and front nodes z>=42) */}
                <canvas
                  ref={canvasRef}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 z-30 block h-full w-full"
                />

                {/* 28 3D-Projected macOS App Nodes */}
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
                        focusNode(node);
                      }}
                      aria-label={title}
                      className="group absolute top-0 left-0 flex flex-col items-center gap-1 rounded-[16px] p-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--fg-primary)]"
                      style={{ willChange: "transform, opacity" }}
                    >
                      <span
                        className={cn(
                          "relative flex items-center justify-center rounded-[14px] p-[3px]",
                          isSelected
                            ? "ring-1 ring-[var(--fg-primary)]/80 shadow-[0_0_24px_rgba(255,255,255,0.22)]"
                            : "group-hover:ring-1 group-hover:ring-[var(--fg-primary)]/40"
                        )}
                      >
                        <GlobeIconVisual node={node} />
                      </span>
                      <span
                        ref={(el) => {
                          labelRefs.current[index] = el;
                        }}
                        className={cn(
                          "pointer-events-none max-w-[82px] truncate rounded-[6px] px-1.5 py-0.5 text-[11px] font-medium leading-tight tracking-tight",
                          isSelected
                            ? "bg-[var(--fg-primary)] text-[var(--bg-canvas)] font-semibold"
                            : "bg-[var(--bg-canvas)]/82 text-[var(--fg-primary)] border border-[var(--border-subtle)]"
                        )}
                      >
                        {title}
                      </span>
                    </button>
                  );
                })}
              </div>
            </Surface>

            {/* Bottom Console Strip: Constellation Category Filter + Spin/Grid Switches */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Tabs value={category} onValueChange={handleCategoryChange}>
                <TabsList>
                  {(["all", "dev", "prod", "design", "sys"] as const).map((cat) => (
                    <TabsTrigger key={cat} value={cat}>
                      {categoryLabels[cat]}
                    </TabsTrigger>
                  ))}
                </TabsList>
              </Tabs>

              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex items-center gap-2 text-xs text-[var(--fg-secondary)] select-none">
                  <span>{t.globe.autoSpin}</span>
                  <Switch
                    checked={autoSpin}
                    onCheckedChange={setAutoSpin}
                    ariaLabel={t.globe.autoSpin}
                  />
                </label>

                <label className="inline-flex items-center gap-2 text-xs text-[var(--fg-secondary)] select-none">
                  <span>{t.globe.meridianGrid}</span>
                  <Switch
                    checked={showGrid}
                    onCheckedChange={setShowGrid}
                    ariaLabel={t.globe.meridianGrid}
                  />
                </label>

                <Button
                  variant="tactile"
                  size="xs"
                  radiusPx={8}
                  onClick={resetAxis}
                  aria-label={t.globe.resetAxis}
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>{t.globe.resetAxis}</span>
                </Button>
              </div>
            </div>

            {/* Integrated Floating Obsidian Command Bar (Pinyin / Math / Slash Command) */}
            <div className="space-y-2.5 border-t border-[var(--border-subtle)] pt-3">
              <div className="relative flex items-center">
                <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-[var(--fg-muted)]" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={t.globe.searchPlaceholder}
                  aria-label={t.globe.searchPlaceholder}
                  data-continuous-corner="true"
                  className={cn(
                    "h-11 w-full rounded-[12px] pl-10 pr-24 text-sm text-[var(--fg-primary)]",
                    "bg-[var(--bg-recessed)] border border-[var(--border-strong)]",
                    "placeholder:text-[var(--fg-muted)]",
                    "focus:outline-none focus:border-[var(--fg-primary)] transition-[border-color] duration-[150ms]"
                  )}
                />
                <div className="absolute right-2 flex items-center gap-1.5">
                  {query && (
                    <button
                      type="button"
                      onClick={() => setQuery("")}
                      aria-label={t.instrument.clear}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-[6px] text-[var(--fg-muted)] hover:bg-[var(--bg-recessed-hover)] hover:text-[var(--fg-primary)]"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                  <Badge variant="neutral" size="sm">
                    {matchedIds.size}/{GLOBE_NODES.length}
                  </Badge>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-1 font-mono text-[11px] text-[var(--fg-muted)]">
                  {t.globe.tryLabel}
                </span>
                {[
                  { label: "bwl", val: "bwl" },
                  { label: "zd", val: "zd" },
                  { label: "wx", val: "wx" },
                  { label: "=(128+64)*3", val: "=(128+64)*3" },
                  { label: "/sleep", val: "/sleep" },
                ].map((chip) => (
                  <button
                    key={chip.label}
                    type="button"
                    onClick={() => setQuery(chip.val)}
                    data-continuous-corner="true"
                    className={cn(
                      "rounded-[8px] border px-2.5 py-1 font-mono text-[11px]",
                      query === chip.val
                        ? "border-[var(--fg-primary)] bg-[var(--fg-primary)] text-[var(--bg-canvas)] font-semibold"
                        : "border-[var(--border-subtle)] bg-[var(--bg-recessed)] text-[var(--fg-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--fg-primary)]"
                    )}
                  >
                    {chip.label}
                  </button>
                ))}
                {query && (
                  <button
                    type="button"
                    onClick={resetAxis}
                    data-continuous-corner="true"
                    className="rounded-[8px] border border-[var(--border-subtle)] px-2.5 py-1 font-mono text-[11px] text-[var(--fg-muted)] hover:text-[var(--fg-primary)]"
                  >
                    {t.instrument.presetReset}
                  </button>
                )}
              </div>
            </div>
          </Surface>

          {/* RIGHT: Precision Orbital Inspector Monolith */}
          <Surface
            radius={28}
            paddingStep={4}
            variant="card"
            className="flex flex-col justify-between gap-4 lg:col-span-4"
          >
            {mathResult !== null ? (
              <div className="flex flex-1 flex-col justify-between gap-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold tracking-[0.08em] uppercase text-[var(--fg-secondary)]">
                    <Calculator className="h-3.5 w-3.5" />
                    <span>{t.globe.mathMode}</span>
                  </span>
                  <Badge variant="emerald" size="sm">
                    EXACT
                  </Badge>
                </div>

                <Surface paddingStep={4} variant="recessed" className="space-y-2">
                  <div className="truncate font-mono text-xs text-[var(--fg-muted)]">{query}</div>
                  <div className="font-mono text-4xl font-bold tracking-tight tabular-nums text-[var(--fg-primary)]">
                    = {mathResult}
                  </div>
                  <p className="text-xs text-[var(--fg-secondary)]">{t.instrument.mathSub}</p>
                </Surface>

                <div className="flex items-center gap-2">
                  <CopyButton
                    value={mathResult}
                    label={t.instrument.copyResult}
                    copiedLabel={t.instrument.copiedResult}
                    variant="accent"
                    size="md"
                    className="flex-1"
                  />
                  <Button variant="tactile" size="md" onClick={() => setQuery("")}>
                    {t.instrument.clear}
                  </Button>
                </div>
              </div>
            ) : slashMatch !== null ? (
              <div className="flex flex-1 flex-col justify-between gap-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold tracking-[0.08em] uppercase text-[var(--fg-secondary)]">
                    <ShieldAlert className="h-3.5 w-3.5" />
                    <span>/{slashMatch.id}</span>
                  </span>
                  <Badge variant="neutral" size="sm">
                    {t.instrument.safeCancelBadge}
                  </Badge>
                </div>

                <Surface paddingStep={4} variant="recessed" className="space-y-2.5">
                  <h2 className="text-lg font-bold text-[var(--fg-primary)]">
                    {locale === "zh" ? slashMatch.zhTitle : slashMatch.enTitle}
                  </h2>
                  <p className="text-xs leading-relaxed text-[var(--fg-secondary)]">
                    {locale === "zh" ? slashMatch.zhConfirm : slashMatch.enConfirm}
                  </p>
                </Surface>

                <div className="grid grid-cols-2 gap-2">
                  <Button
                    variant="tactile"
                    size="md"
                    onClick={() => {
                      setQuery("");
                      flashToast(t.instrument.simulatedDone);
                    }}
                  >
                    {t.instrument.cancel}
                  </Button>
                  <Button
                    variant={slashMatch.destructive ? "destructive" : "accent"}
                    size="md"
                    onClick={() => flashToast(t.instrument.simulatedDone)}
                  >
                    <span>{t.instrument.confirmSimulated}</span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex flex-1 flex-col justify-between gap-4">
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold tracking-[0.08em] uppercase text-[var(--fg-secondary)]">
                      <Compass className="h-3.5 w-3.5" />
                      <span>{t.globe.inspectorTitle}</span>
                    </span>
                    <span className="font-mono text-[11px] text-[var(--fg-muted)] tabular-nums">
                      {formatCoord(selectedNode.latDeg, "N", "S")} ·{" "}
                      {formatCoord(selectedNode.lonDeg, "E", "W")}
                    </span>
                  </div>

                  <Surface paddingStep={4} variant="recessed" className="space-y-4">
                    <div className="flex items-center gap-3.5">
                      <GlobeIconVisual node={selectedNode} size="lg" />
                      <div className="min-w-0 flex-1">
                        <h2 className="truncate text-lg font-bold tracking-tight text-[var(--fg-primary)]">
                          {locale === "zh" ? selectedNode.zh : selectedNode.en}
                        </h2>
                        <p className="truncate font-mono text-xs text-[var(--fg-muted)]">
                          {locale === "zh" ? selectedNode.en : selectedNode.zh} ·{" "}
                          {categoryLabels[selectedNode.category]}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div
                        data-continuous-corner="true"
                        className="rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2.5"
                      >
                        <div className="text-[10px] uppercase tracking-wider text-[var(--fg-muted)]">
                          {t.instrument.metaVersion}
                        </div>
                        <div className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-[var(--fg-primary)]">
                          v{selectedNode.version}
                        </div>
                      </div>

                      <div
                        data-continuous-corner="true"
                        className="rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2.5"
                      >
                        <div className="text-[10px] uppercase tracking-wider text-[var(--fg-muted)]">
                          {t.instrument.metaArch}
                        </div>
                        <div className="mt-0.5 font-mono text-sm font-semibold text-[var(--fg-primary)]">
                          {selectedNode.arch}
                        </div>
                      </div>

                      <div
                        data-continuous-corner="true"
                        className="rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2.5"
                      >
                        <div className="text-[10px] uppercase tracking-wider text-[var(--fg-muted)]">
                          {t.instrument.metaSize}
                        </div>
                        <div className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-[var(--fg-primary)]">
                          {selectedNode.sizeMB} MB
                        </div>
                      </div>

                      <div
                        data-continuous-corner="true"
                        className="rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2.5"
                      >
                        <div className="text-[10px] uppercase tracking-wider text-[var(--fg-muted)]">
                          {t.instrument.metaPinyin}
                        </div>
                        <div className="mt-0.5 font-mono text-sm font-semibold text-[var(--fg-primary)]">
                          {selectedNode.initials}
                        </div>
                      </div>
                    </div>
                  </Surface>

                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      variant="accent"
                      size="md"
                      onClick={() => {
                        focusNode(selectedNode);
                        flashToast(
                          `${t.globe.launchedPrefix} ${locale === "zh" ? selectedNode.zh : selectedNode.en}`
                        );
                      }}
                    >
                      <Play className="h-3.5 w-3.5 fill-current" />
                      <span>{t.globe.launchAction}</span>
                    </Button>
                    <Button
                      variant="tactile"
                      size="md"
                      onClick={() => onSummon(selectedNode.initials)}
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      <span>{t.globe.openInAplo}</span>
                    </Button>
                  </div>
                </div>

                {/* Fixed-Height Status Rail (Zero CLS — Vibe Design Tips #028) */}
                <div className="flex h-7 items-center justify-between border-y border-[var(--border-subtle)] px-1 font-mono text-[11px]">
                  {launchToast ? (
                    <span className="inline-flex items-center gap-1.5 text-[var(--accent-emerald)] animate-overshoot">
                      <Check className="h-3.5 w-3.5" />
                      <span className="truncate">{launchToast}</span>
                    </span>
                  ) : (
                    <span className="truncate text-[var(--fg-muted)]">
                      {t.globe.quickJumpHint}
                    </span>
                  )}
                </div>

                {/* Quick-Jump Spherical Waypoints (6 signature apps) */}
                <div className="space-y-2">
                  <div className="font-mono text-[10px] tracking-[0.08em] uppercase text-[var(--fg-muted)]">
                    {t.globe.waypointsTitle}
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {FEATURED_SHORTCUT_IDS.map((id) => {
                      const node = GLOBE_NODES.find((n) => n.id === id);
                      if (!node) return null;
                      const active = selectedId === node.id;
                      return (
                        <button
                          key={node.id}
                          type="button"
                          onClick={() => focusNode(node)}
                          data-continuous-corner="true"
                          className={cn(
                            "flex items-center gap-2 rounded-[10px] border px-2 py-2 text-left",
                            active
                              ? "border-[var(--fg-primary)] bg-[var(--accent-soft)] text-[var(--fg-primary)]"
                              : "border-[var(--border-subtle)] bg-[var(--bg-recessed)] text-[var(--fg-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--fg-primary)]"
                          )}
                        >
                          <GlobeIconVisual node={node} size="sm" />
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-[11px] font-semibold leading-tight">
                              {locale === "zh" ? node.zh : node.en}
                            </div>
                            <div className="font-mono text-[10px] text-[var(--fg-muted)]">
                              {node.initials}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </Surface>
        </div>
      </div>
    </section>
  );
}
