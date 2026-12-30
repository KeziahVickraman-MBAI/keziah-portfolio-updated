// Templates made in the studio: a base layout, a palette and the company they were made for.
import { getTemplate } from "./registry.ts";
import { THEMEABLE, buildTheme, type Theme } from "./theme.ts";
import type { Harmony, Palette } from "./palette.ts";
import { applySeed, emptySeed } from "./seed.ts";
import type { Brief } from "./brief.ts";

export interface CustomTemplate {
  id: string; // "custom-…"
  name: string;
  base: string; // a deck in THEMEABLE
  company: string;
  summary: string;
  website: string;
  sourceUrl: string; // where the company facts came from
  harmony: Harmony;
  palette: Palette;
  logo: string | null; // data: URL
  created: string; // ISO date
}

const HEX = /^#[0-9A-F]{6}$/i;
const PALETTE_KEYS: (keyof Palette)[] = ["primary", "secondary", "tertiary", "ink", "paper", "surface", "muted", "line"];

export function newCustomId(now = Date.now()): string {
  return `custom-${now.toString(36)}`;
}

export function isCustomId(id: string): boolean {
  return /^custom-[a-z0-9]+$/.test(id);
}

export function validateCustom(v: unknown): CustomTemplate | null {
  if (!v || typeof v !== "object") return null;
  const o = v as Record<string, unknown>;
  const str = (x: unknown, max = 200) => (typeof x === "string" ? x.trim().slice(0, max) : "");
  const id = str(o.id, 40);
  const base = str(o.base, 40);
  if (!isCustomId(id) || !THEMEABLE.includes(base) || !getTemplate(base)) return null;
  const pal = (o.palette ?? {}) as Record<string, unknown>;
  if (!PALETTE_KEYS.every((k) => typeof pal[k] === "string" && HEX.test(pal[k] as string))) return null;
  const logo = typeof o.logo === "string" && /^data:image\/(png|jpeg|webp|svg\+xml|x-icon|vnd\.microsoft\.icon);base64,/.test(o.logo) ? o.logo : null;
  const harmonies: Harmony[] = ["brand", "complementary", "analogous", "triadic", "mono"];
  return {
    id,
    name: str(o.name, 80) || "Untitled template",
    base,
    company: str(o.company, 140),
    summary: str(o.summary, 240),
    website: str(o.website, 300),
    sourceUrl: str(o.sourceUrl, 300),
    harmony: harmonies.includes(o.harmony as Harmony) ? (o.harmony as Harmony) : "brand",
    palette: Object.fromEntries(PALETTE_KEYS.map((k) => [k, (pal[k] as string).toUpperCase()])) as unknown as Palette,
    logo,
    created: str(o.created, 40) || new Date(0).toISOString(),
  };
}

export function themeOf(c: CustomTemplate): Theme {
  return buildTheme(c.base, c.palette);
}

// The rough deck a custom template starts with.
export function briefFor(c: CustomTemplate): Brief {
  const sources = [c.website, c.sourceUrl].filter(Boolean).map((url) => ({ url, title: "", note: "" }));
  const b = applySeed(c.base, {
    ...emptySeed(),
    company: c.company,
    title: c.company ? `${c.company}` : "",
    summary: c.summary,
    hasLogo: !!c.logo,
    sources,
  });
  b.brand.accent = null; // the theme supplies it
  return b;
}
