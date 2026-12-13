"use client";

import { useEffect, useRef, useState } from "react";

import { useRipples } from "@/components/wake";
import { DitherShader } from "@/lib/dither";
import { cn } from "@/lib/utils";

// A photograph of the sea, drawn as dither. The picture sets the tone of
// every cell; the water shimmers a little, and where the pointer touches it
// a ring spreads, bends the picture and throws up a line of foam.
const FIELD = /* glsl */ `
float seaRing(vec2 uv, vec2 res, vec4 r, out vec2 push) {
  push = vec2(0.0);
  if (r.w <= 0.0) return 0.0;
  vec2 d = (uv - r.xy) * res;
  float dist = length(d);
  float front = 6.0 + r.z * 34.0;
  float band = exp(-pow((dist - front) / 9.0, 2.0)) * r.w * exp(-r.z * 1.3);
  push = (dist > 0.001 ? d / dist : vec2(0.0)) * band * 2.6;
  return band;
}

// How far outside an oval around a box (centre, half size in uv) a cell
// is: below 1 inside, 1 on the box's own edge.
float seaOval(vec2 uv, vec4 b) {
  if (b.z <= 0.0) return 1e4;
  return length((uv - b.xy) / (b.zw * 1.18));
}

float field(vec2 uv, vec2 res, float t) {
  vec2 px = uv * res;
  // The surface moves: a slow sub-cell drift that makes the dots twinkle.
  vec2 drift = vec2(sin(px.y * 0.11 + t * 1.3) + sin(px.y * 0.043 - t * 0.7),
                    cos(px.x * 0.09 + t * 1.1)) * seaShimmer;

  vec2 p0; vec2 p1; vec2 p2; vec2 p3; vec2 p4;
  float foam = seaRing(uv, res, seaR0, p0) + seaRing(uv, res, seaR1, p1) + seaRing(uv, res, seaR2, p2)
             + seaRing(uv, res, seaR3, p3) + seaRing(uv, res, seaR4, p4);
  vec2 at = uv + (drift + p0 + p1 + p2 + p3 + p4) / res;

  // Two taps across the cell, so the picture is averaged rather than aliased.
  vec2 nudge = 0.35 / res;
  vec3 c = 0.5 * (dither_image(at - nudge, res) + dither_image(at + nudge, res));
  float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
  float tone = smoothstep(seaLow, seaHigh, lum);
  tone = pow(tone, seaGamma);
  // Calm water under the words: the picture fades to a quiet swell.
  float open = smoothstep(0.78, 0.78 + seaFeather, min(seaOval(uv, seaCalm0), seaOval(uv, seaCalm1)));
  tone = mix(tone * 0.3, tone, open);
  return clamp(tone + foam * 0.55, 0.0, 1.0);
}
`;

type Box = [number, number, number, number];
const NONE: Box = [0, 0, 0, 0];

/** Boxes around the section's [data-calm] elements, in uv, padded. */
function useCalm(root: React.RefObject<HTMLElement | null>, pad: number) {
  const [boxes, setBoxes] = useState<[Box, Box]>([NONE, NONE]);
  useEffect(() => {
    const host = root.current;
    const section = host?.closest("section");
    if (!host || !section) return;
    const measure = () => {
      const s = host.getBoundingClientRect();
      if (!s.width || !s.height) return;
      const els = [...section.querySelectorAll<HTMLElement>("[data-calm]")].slice(0, 2);
      const box = (el: HTMLElement | undefined): Box => {
        if (!el) return NONE;
        const r = el.getBoundingClientRect();
        return [
          (r.left - s.left + r.width / 2) / s.width,
          1 - (r.top - s.top + r.height / 2) / s.height,
          (r.width / 2 + pad) / s.width,
          (r.height / 2 + pad) / s.height,
        ];
      };
      setBoxes([box(els[0]), box(els[1])]);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(host);
    section.querySelectorAll("[data-calm]").forEach((el) => ro.observe(el));
    document.fonts?.ready.then(measure).catch(() => {});
    document.addEventListener("animationend", measure);
    return () => {
      ro.disconnect();
      document.removeEventListener("animationend", measure);
    };
  }, [root, pad]);
  return boxes;
}

export function DitherSea({
  src,
  focus = [0.5, 0.5],
  low = 0.04,
  high = 0.62,
  gamma = 1,
  shimmer = 0.35,
  interactive = false,
  className,
  still,
  calmPad = 8,
  feather = 0.55,
}: {
  src: string;
  /** Like object-position, 0 to 1 from the top left. */
  focus?: readonly [number, number];
  /** Luminance that maps to the deepest and the lightest colour. */
  low?: number;
  high?: number;
  gamma?: number;
  /** How far the surface drifts, in cells. */
  shimmer?: number;
  interactive?: boolean;
  className?: string;
  /** Pre-dithered stills of the same picture, light and dark, painted until WebGL draws. */
  still?: readonly [string, string];
  /** Padding around each [data-calm] element in the section, in CSS pixels. */
  calmPad?: number;
  /** How soft the edge of the calm water is, as a share of its size. */
  feather?: number;
}) {
  const root = useRef<HTMLDivElement>(null);
  const rings = useRipples(root, interactive);
  const calm = useCalm(root, calmPad);
  return (
    <div ref={root} aria-hidden className={cn("pointer-events-none absolute inset-0", className)}>
      <DitherShader
        className="absolute inset-0"
        field={FIELD}
        image={src}
        imageFocus={focus}
        matrix="bayer8"
        levels={17}
        stillTime={2}
        palette={["--sea-deep", "--sea", "--sea-mid", "--sea-foam"]}
        uniforms={{
          seaLow: low,
          seaHigh: high,
          seaGamma: gamma,
          seaShimmer: shimmer,
          seaCalm0: calm[0],
          seaCalm1: calm[1],
          seaFeather: feather,
          seaR0: rings[0],
          seaR1: rings[1],
          seaR2: rings[2],
          seaR3: rings[3],
          seaR4: rings[4],
        }}
        fallback={
          still ? (
            <>
              {still.map((url, i) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={url}
                  src={url}
                  alt=""
                  className={cn(
                    "absolute inset-0 size-full object-cover [image-rendering:pixelated]",
                    i === 0 ? "dark:hidden" : "hidden dark:block",
                  )}
                  style={{ objectPosition: `${focus[0] * 100}% ${focus[1] * 100}%` }}
                />
              ))}
            </>
          ) : (
            <div className="absolute inset-0 bg-sea-deep" />
          )
        }
      />
    </div>
  );
}
