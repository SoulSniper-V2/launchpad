"use client";

import { useEffect, useRef, useState } from "react";

import { DitherShader } from "@/lib/dither";
import type { DitherShaderProps } from "@/lib/dither";
import { cn } from "@/lib/utils";

// A boat's Kelvin wake, seen from above, trailing behind a real element on
// the page (the "boat"). The wake is stationary relative to the boat, like a
// real one; the water's ripples drift past it and the churn behind the stern
// boils. Ground is cleared around one block of text.
//
// Everything is measured in cells, so the wake keeps its proportions at any
// width. uv is 0..1 with y up.
const FIELD = `
float wakeLine(float phase, float lambdaCells, float width) {
  float f = abs(fract(phase + 0.5) - 0.5) * lambdaCells;
  return 1.0 - smoothstep(width * 0.5 - 0.3, width * 0.5 + 0.7, f);
}

float wakeBoxDist(vec2 uv, vec2 res, vec4 box, float radius) {
  vec2 d = abs((uv - box.xy) * res) - box.zw * res + radius;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - radius;
}

// A ring spreading from where the pointer touched the water.
// r = (x, y, age in seconds, strength), x and y in uv.
float wakeRipple(vec2 uv, vec2 res, vec4 r) {
  if (r.w <= 0.0) return 0.0;
  float d = length((uv - r.xy) * res);
  float front = 4.0 + r.z * 30.0;
  float band = smoothstep(front - 26.0, front - 4.0, d) * (1.0 - smoothstep(front - 1.0, front + 1.0, d));
  return wakeLine((front - d) / 7.0, 7.0, 1.4) * band * r.w * exp(-r.z * 1.4);
}

float field(vec2 uv, vec2 res, float t) {
  vec2 px = uv * res;
  vec2 dir = vec2(cos(wakeHeading), sin(wakeHeading));
  vec2 nrm = vec2(-dir.y, dir.x);
  vec2 stern = wakeBoat.xy * res;
  float beam = max(wakeBoat.w * res.y, 2.0);
  vec2 rel = px - stern;
  float along = -dot(rel, dir);
  float side = dot(rel, nrm);
  float lam = wakeLambda;

  // Open water: faint, broken ripple lines that drift past the boat.
  vec2 q = px + dir * t * 1.4;
  float rowPhase = (q.y + 2.2 * snoise(vec2(q.x * 0.012, q.y * 0.03))) / 19.0;
  float ripple = wakeLine(rowPhase, 19.0, 1.0);
  float broken = smoothstep(0.45, 0.8, snoise(vec2(q.x * 0.014, floor(rowPhase + 0.5) * 3.7)));
  float water = ripple * broken * wakeAmbient;

  float wake = 0.0;
  if (along > 0.0) {
    // The Kelvin wedge: half-angle 19.47 degrees (tan = 0.354).
    float halfW = 0.354 * along + beam;
    float s = abs(side) / halfW;
    float inside = 1.0 - smoothstep(0.9, 1.04, s);
    float reach = exp(-along / (wakeReach * res.x));

    // Transverse crests: arcs across the track that bend back at the edges.
    float bend = side * side / (along + 7.0 * lam);
    float trans = wakeLine((along + 1.1 * bend) / lam, lam, 1.6) * inside * (1.0 - 0.3 * s);
    trans *= smoothstep(lam * 1.2, lam * 3.0, along);

    // Divergent feathers: short crests stacked along the wedge's edges.
    float edgeBand = smoothstep(0.42, 0.8, s) * (1.0 - smoothstep(0.98, 1.1, s));
    float feather = wakeLine((along * 0.62 - abs(side) * 0.78) * 1.5 / lam, lam / 1.5, 1.5) * edgeBand;

    // Churn right behind the stern.
    float churnW = beam * 0.75 + along * 0.08;
    float churn = exp(-along / (lam * 3.0)) * exp(-(side * side) / (churnW * churnW));
    churn *= smoothstep(0.35, 0.7, fbm(rel * 0.11 + vec2(t * 0.45, -t * 0.25)));

    // Transverse crests are the quieter part of a real wake; the V's edges lead.
    wake = max(max(trans * mix(0.45, 0.75, reach), feather), churn * 1.1);
    wake *= smoothstep(0.0, lam * 0.6, along);
    // On load the boat sets off and the wake draws out behind it.
    wake *= 1.0 - smoothstep(wakeGrow.x - 40.0, wakeGrow.x, along);
    // Near the boat the wake is ink; far away it settles into the water's
    // tint and then thins out.
    wake *= mix(0.5, 1.0, reach) * smoothstep(0.0, 0.35, reach);
  }

  float touch = max(max(wakeRipple(uv, res, wakeR0), wakeRipple(uv, res, wakeR1)),
                   max(max(wakeRipple(uv, res, wakeR2), wakeRipple(uv, res, wakeR3)), wakeRipple(uv, res, wakeR4)));
  float tone = max(max(water, wake * wakeIntensity), touch * 0.85);

  // Calm water under the text and under the boat itself.
  float clearText = smoothstep(0.0, wakeFeather, wakeBoxDist(uv, res, wakeClear, 6.0))
                  * smoothstep(0.0, wakeFeather * 1.4, wakeBoxDist(uv, res, wakeClear2, 16.0));
  float clearBoat = smoothstep(0.0, 6.0, wakeBoxDist(uv, res, wakeHull, 6.0));
  tone *= clearText * clearBoat;

  // Fade out at the top and bottom so the sections around start clean.
  tone *= smoothstep(0.0, wakeEdge, uv.y) * (1.0 - smoothstep(1.0 - wakeEdge * 0.6, 1.0, uv.y));
  return tone;
}
`;

type Vec4 = readonly [number, number, number, number];
const NONE: Vec4 = [-10, -10, 0, 0];

type Measured = { boat: Vec4; hull: Vec4; clear: Vec4; clear2: Vec4 };

/** Measures the boat and the text block relative to the wake's own box. */
function useMeasure(
  root: React.RefObject<HTMLElement | null>,
  boat: React.RefObject<HTMLElement | null>,
  clear: React.RefObject<HTMLElement | null> | undefined,
  clear2: React.RefObject<HTMLElement | null> | undefined,
  heading: number,
  pad: number,
): Measured {
  const [m, setM] = useState<Measured>({ boat: NONE, hull: NONE, clear: NONE, clear2: NONE });
  useEffect(() => {
    const host = root.current;
    if (!host) return;
    const measure = () => {
      const s = host.getBoundingClientRect();
      if (!s.width || !s.height) return;
      const box = (el: HTMLElement | null | undefined, p: number): Vec4 => {
        if (!el) return NONE;
        const r = el.getBoundingClientRect();
        return [
          (r.left - s.left + r.width / 2) / s.width,
          1 - (r.top - s.top + r.height / 2) / s.height,
          (r.width / 2 + p) / s.width,
          (r.height / 2 + p) / s.height,
        ];
      };
      const hull = box(boat.current, 6);
      let boatVec: Vec4 = NONE;
      if (boat.current) {
        const r = boat.current.getBoundingClientRect();
        const cx = r.left - s.left + r.width / 2;
        const cy = r.top - s.top + r.height / 2;
        // The hull is drawn level, so the stern is the middle of its back
        // edge: the left edge heading right, the right edge heading left.
        const sx = cx - Math.sign(Math.cos(heading) || 1) * (r.width / 2 - Math.min(8, r.width * 0.05));
        const sy = cy + Math.sin(heading) * (r.height / 2) * 0.6;
        boatVec = [sx / s.width, 1 - sy / s.height, 0, r.height / 2 / s.height];
      }
      setM({ boat: boatVec, hull, clear: box(clear?.current, pad), clear2: box(clear2?.current, 14) });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(host);
    if (boat.current) ro.observe(boat.current);
    if (clear?.current) ro.observe(clear.current);
    if (clear2?.current) ro.observe(clear2.current);
    document.fonts?.ready.then(measure).catch(() => {});
    window.addEventListener("resize", measure);
    document.addEventListener("animationend", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
      document.removeEventListener("animationend", measure);
    };
  }, [root, boat, clear, clear2, heading, pad]);
  return m;
}

const FULL = 1e5;

/** Tweens how far behind the boat the wake reaches, from 0 to all of it. */
function useLaunch(enabled: boolean) {
  const grow = useRef<[number, number]>([enabled ? 0 : FULL, 0]);
  useEffect(() => {
    const g = grow.current;
    if (!enabled || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      g[0] = FULL;
      return;
    }
    const delay = 450;
    const duration = 2200;
    const start = performance.now();
    let raf = requestAnimationFrame(function tick(now) {
      const p = Math.min(Math.max((now - start - delay) / duration, 0), 1);
      const eased = 1 - Math.pow(1 - p, 3);
      // In cells: about the width of a wide screen, then everything.
      g[0] = p >= 1 ? FULL : 20 + eased * 700;
      if (p < 1) raf = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(raf);
  }, [enabled]);
  return grow.current;
}

export type WakeProps = Omit<DitherShaderProps, "field" | "colorField" | "uniforms" | "fallback"> & {
  /** The element that makes the wake. */
  boat: React.RefObject<HTMLElement | null>;
  /** A block of text to keep calm water under. */
  clear?: React.RefObject<HTMLElement | null>;
  /** Something floating on the water, like a window; the wake goes round it. */
  clear2?: React.RefObject<HTMLElement | null>;
  /** Direction of travel in radians, 0 = right, positive = up. Default 0.16. */
  heading?: number;
  /** Wavelength of the transverse crests, in cells. Default 19. */
  wavelength?: number;
  /** How far the wake carries, as a fraction of the width. Default 0.55. */
  reach?: number;
  /** Strength of the open-water ripples, 0 to 1. Default 0.42. */
  ambient?: number;
  /** Peak tone of the wake, 0 to 1. Default 1. */
  intensity?: number;
  /** Quiet margin around the text, in CSS px. Default 28. */
  pad?: number;
  /** How far in from the top and bottom the field fades, 0 to 0.5. Default 0.16. */
  edge?: number;
  /** Rings spread on the water where the pointer moves or taps. */
  interactive?: boolean;
  /** Draw the wake out from the stern once, when the page opens. */
  launch?: boolean;
};

const RIPPLES = 5;
const RIPPLE_LIFE = 2.6;
type Ripple = [number, number, number, number];

/**
 * Pointer ripples. The rings live in arrays that are handed to the shader
 * once and then changed in place every frame, so the page never re-renders
 * for them.
 */
export function useRipples(root: React.RefObject<HTMLElement | null>, enabled: boolean) {
  const rings = useRef<Ripple[]>(Array.from({ length: RIPPLES }, () => [0, 0, 0, 0] as Ripple));
  useEffect(() => {
    const host = root.current;
    if (!enabled || !host || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const born = new Float64Array(RIPPLES);
    let next = 0;
    let frame = 0;
    let last = { x: -1e4, y: -1e4, at: 0 };

    const tick = () => {
      const now = performance.now();
      let alive = false;
      rings.current.forEach((r, i) => {
        if (r[3] <= 0) return;
        r[2] = (now - born[i]) / 1000;
        if (r[2] > RIPPLE_LIFE) r[3] = 0;
        else alive = true;
      });
      frame = alive ? requestAnimationFrame(tick) : 0;
    };
    const spawn = (x: number, y: number, strength: number) => {
      const s = host.getBoundingClientRect();
      if (x < s.left || x > s.right || y < s.top || y > s.bottom) return;
      const r = rings.current[next];
      r[0] = (x - s.left) / s.width;
      r[1] = 1 - (y - s.top) / s.height;
      r[2] = 0;
      r[3] = strength;
      born[next] = performance.now();
      next = (next + 1) % RIPPLES;
      if (!frame) frame = requestAnimationFrame(tick);
    };
    const move = (e: PointerEvent) => {
      const now = performance.now();
      if (Math.hypot(e.clientX - last.x, e.clientY - last.y) < 70 || now - last.at < 140) return;
      last = { x: e.clientX, y: e.clientY, at: now };
      spawn(e.clientX, e.clientY, 0.55);
    };
    const down = (e: PointerEvent) => {
      last = { x: e.clientX, y: e.clientY, at: performance.now() };
      spawn(e.clientX, e.clientY, 1);
    };
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerdown", down, { passive: true });
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", down);
      cancelAnimationFrame(frame);
    };
  }, [root, enabled]);
  return rings.current;
}

export function Wake({
  boat,
  clear,
  clear2,
  heading = 0.16,
  wavelength = 19,
  reach = 0.55,
  ambient = 0.42,
  intensity = 1,
  pad = 28,
  edge = 0.16,
  palette = ["--dither-paper", "--wake-tint", "--dither-ink"],
  matrix = "bayer4",
  interactive = false,
  launch = false,
  className,
  ...props
}: WakeProps) {
  const root = useRef<HTMLDivElement>(null);
  const m = useMeasure(root, boat, clear, clear2, heading, pad);
  const rings = useRipples(root, interactive);
  const grow = useLaunch(launch);
  return (
    <div ref={root} aria-hidden className={cn("pointer-events-none absolute inset-0", className)}>
      <DitherShader
        {...props}
        className="absolute inset-0"
        field={FIELD}
        palette={palette}
        matrix={matrix}
        levels={17}
        stillTime={5}
        uniforms={{
          wakeBoat: m.boat,
          wakeHull: m.hull,
          wakeClear: m.clear,
          wakeClear2: m.clear2,
          wakeHeading: heading,
          wakeLambda: wavelength,
          wakeReach: reach,
          wakeAmbient: ambient,
          wakeIntensity: intensity,
          wakeFeather: 10,
          wakeEdge: edge,
          wakeGrow: grow,
          wakeR0: rings[0],
          wakeR1: rings[1],
          wakeR2: rings[2],
          wakeR3: rings[3],
          wakeR4: rings[4],
        }}
        fallback={
          <div
            className="absolute inset-0"
            style={{
              background:
                "radial-gradient(60% 50% at 70% 55%, color-mix(in oklch, var(--wake-tint) 35%, transparent), transparent 70%)",
            }}
          />
        }
      />
    </div>
  );
}
