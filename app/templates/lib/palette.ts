// Colour palettes for the template studio: dominant colours from a logo,
// harmonies in OKLCH, and readable neutrals derived from the brand hue.
import { contrast } from "./brief.ts";

export type RGB = [number, number, number];
export interface OKLCH {
  l: number;
  c: number;
  h: number;
}

export interface Palette {
  primary: string; // main brand colour
  secondary: string; // second colour
  tertiary: string; // highlight
  ink: string; // text
  paper: string; // page background
  surface: string; // panels and cards
  muted: string; // secondary text, 4.5:1 on paper
  line: string; // rules and borders
}

export type Harmony = "brand" | "complementary" | "analogous" | "triadic" | "mono";

// ---------------------------------------------------------------- conversions

export function hexToRgb(hex: string): RGB {
  const h = hex.replace("#", "");
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as RGB;
}
export function rgbToHex([r, g, b]: RGB): string {
  return `#${[r, g, b].map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("").toUpperCase()}`;
}

const toLinear = (c: number) => {
  const s = c / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
};
const fromLinear = (c: number) => 255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);

export function rgbToOklch(rgb: RGB): OKLCH {
  const [r, g, b] = rgb.map(toLinear);
  const l_ = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m_ = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s_ = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l_ + 0.793617785 * m_ - 0.0040720468 * s_;
  const A = 1.9779984951 * l_ - 2.428592205 * m_ + 0.4505937099 * s_;
  const B = 0.0259040371 * l_ + 0.7827717662 * m_ - 0.808675766 * s_;
  const c = Math.sqrt(A * A + B * B);
  let h = (Math.atan2(B, A) * 180) / Math.PI;
  if (h < 0) h += 360;
  return { l: L, c, h };
}

function oklchToLinear({ l, c, h }: OKLCH): [number, number, number] {
  const a = c * Math.cos((h * Math.PI) / 180);
  const b = c * Math.sin((h * Math.PI) / 180);
  const l_ = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m_ = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s_ = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l_ - 3.3077115913 * m_ + 0.2309699292 * s_,
    -1.2684380046 * l_ + 2.6097574011 * m_ - 0.3413193965 * s_,
    -0.0041960863 * l_ - 0.7034186147 * m_ + 1.707614701 * s_,
  ];
}

// Converts to hex, lowering chroma until the colour fits in sRGB.
export function oklchToHex(o: OKLCH): string {
  let c = o.c;
  for (let i = 0; i < 40; i++) {
    const lin = oklchToLinear({ ...o, c });
    if (lin.every((v) => v >= -0.0005 && v <= 1.0005)) return rgbToHex(lin.map(fromLinear) as RGB);
    c *= 0.92;
  }
  return rgbToHex(oklchToLinear({ ...o, c: 0 }).map(fromLinear) as RGB);
}

export const hexToOklch = (hex: string) => rgbToOklch(hexToRgb(hex));

const rot = (h: number, d: number) => (((h + d) % 360) + 360) % 360;

// ---------------------------------------------------------------- dominant colours

export interface Swatch {
  hex: string;
  share: number; // fraction of counted pixels
}

// k-means over opaque pixels (RGBA bytes). Deterministic: seeds are spread over the sorted pixels.
export function dominantColors(rgba: Uint8ClampedArray | Uint8Array, k = 5): Swatch[] {
  const px: RGB[] = [];
  const step = Math.max(1, Math.floor(rgba.length / 4 / 6000));
  for (let i = 0; i < rgba.length; i += 4 * step) {
    if (rgba[i + 3] < 160) continue;
    px.push([rgba[i], rgba[i + 1], rgba[i + 2]]);
  }
  if (!px.length) return [];
  const sorted = [...px].sort((a, b) => a[0] + a[1] + a[2] - (b[0] + b[1] + b[2]));
  const n = Math.min(k, px.length);
  let centres: RGB[] = Array.from({ length: n }, (_, i) => sorted[Math.floor(((i + 0.5) * sorted.length) / n)]);
  let assign = new Array(px.length).fill(0);
  for (let iter = 0; iter < 12; iter++) {
    assign = px.map((p) => {
      let best = 0;
      let bd = Infinity;
      centres.forEach((c, j) => {
        const d = (p[0] - c[0]) ** 2 + (p[1] - c[1]) ** 2 + (p[2] - c[2]) ** 2;
        if (d < bd) {
          bd = d;
          best = j;
        }
      });
      return best;
    });
    centres = centres.map((c, j) => {
      const mine = px.filter((_, i) => assign[i] === j);
      if (!mine.length) return c;
      return [0, 1, 2].map((ch) => mine.reduce((s, p) => s + p[ch], 0) / mine.length) as RGB;
    });
  }
  const counts = centres.map((_, j) => assign.filter((a) => a === j).length);
  return centres
    .map((c, j) => ({ hex: rgbToHex(c), share: counts[j] / px.length }))
    .filter((s) => s.share > 0.01)
    .sort((a, b) => b.share - a.share);
}

// The colours that carry the brand: saturated, not near-white or near-black.
export function brandColors(swatches: Swatch[]): string[] {
  return swatches
    .map((s) => ({ ...s, o: hexToOklch(s.hex) }))
    .filter((s) => s.o.c > 0.04 && s.o.l > 0.2 && s.o.l < 0.95)
    .sort((a, b) => b.share * (0.5 + b.o.c) - a.share * (0.5 + a.o.c))
    .map((s) => s.hex);
}

// ---------------------------------------------------------------- palette

export function hashHue(name: string): number {
  let h = 2166136261;
  for (const ch of name.toLowerCase()) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return Math.abs(h) % 360;
}

// Moves lightness until text reaches the contrast ratio on the background.
export function readableOn(bg: string, o: OKLCH, ratio: number): string {
  let hex = oklchToHex(o);
  const darker = hexToOklch(bg).l > 0.5;
  for (let i = 0; i < 60 && contrast(hex, bg) < ratio; i++) {
    o = { ...o, l: Math.max(0, Math.min(1, o.l + (darker ? -0.01 : 0.01))) };
    hex = oklchToHex(o);
  }
  return hex;
}

export function buildPalette(seeds: string[], harmony: Harmony, fallbackName = ""): Palette {
  const base = seeds[0] ? hexToOklch(seeds[0]) : { l: 0.6, c: 0.15, h: hashHue(fallbackName || "studio") };
  // Keep the brand colour as given; only lift chroma for harmonies built from a dull seed.
  const primary = seeds[0] ?? oklchToHex(base);
  const p = { ...base, c: Math.max(base.c, 0.08) };

  let second: OKLCH;
  let third: OKLCH;
  switch (harmony) {
    case "complementary":
      second = { l: 0.45, c: p.c * 0.8, h: rot(p.h, 180) };
      third = { l: 0.82, c: Math.min(0.14, p.c), h: rot(p.h, 30) };
      break;
    case "analogous":
      second = { l: 0.42, c: p.c * 0.85, h: rot(p.h, -35) };
      third = { l: 0.8, c: p.c * 0.7, h: rot(p.h, 35) };
      break;
    case "triadic":
      second = { l: 0.45, c: p.c * 0.8, h: rot(p.h, 120) };
      third = { l: 0.82, c: p.c * 0.8, h: rot(p.h, 240) };
      break;
    case "mono":
      second = { l: 0.32, c: p.c * 0.7, h: p.h };
      third = { l: 0.86, c: p.c * 0.45, h: p.h };
      break;
    default: {
      // From the brand: use the logo's other colours when they are far enough in hue.
      const others = seeds.slice(1).map(hexToOklch);
      const far = others.find((o) => Math.min(Math.abs(o.h - p.h), 360 - Math.abs(o.h - p.h)) > 25);
      second = far ?? { l: 0.38, c: p.c * 0.7, h: rot(p.h, 200) };
      const far2 = others.find((o) => o !== far && Math.min(Math.abs(o.h - p.h), 360 - Math.abs(o.h - p.h)) > 25);
      third = far2 ?? { l: 0.84, c: Math.min(0.13, p.c * 0.8), h: rot(p.h, 40) };
    }
  }

  const paper = oklchToHex({ l: 0.985, c: 0.008, h: p.h });
  const surface = oklchToHex({ l: 0.955, c: 0.018, h: p.h });
  const line = oklchToHex({ l: 0.89, c: 0.02, h: p.h });
  const ink = readableOn(paper, { l: 0.24, c: Math.min(0.05, p.c * 0.35), h: p.h }, 10);
  const muted = readableOn(paper, { l: 0.52, c: 0.025, h: p.h }, 4.6);
  return {
    primary,
    secondary: oklchToHex(second),
    tertiary: oklchToHex(third),
    ink,
    paper,
    surface,
    muted,
    line,
  };
}

// Same hue, other lightness: for tints in the theme mapping.
export function shade(hex: string, l: number, cScale = 1): string {
  const o = hexToOklch(hex);
  return oklchToHex({ l, c: o.c * cScale, h: o.h });
}

// The same colour, darkened (or lightened) just enough to read as text on bg.
export function deepen(hex: string, bg: string, ratio = 4.5): string {
  return contrast(hex, bg) >= ratio ? hex : readableOn(bg, hexToOklch(hex), ratio);
}
