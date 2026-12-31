// Templates made in the studio: a base layout, a palette and the company they were made for.
import { getTemplate } from "./registry.ts";
import { LOOKS, THEMEABLE, buildTheme, type Look, type Theme } from "./theme.ts";
import type { Harmony, Palette } from "./palette.ts";
import { applySeed, emptySeed } from "./seed.ts";
import { validateBrief, type Brief, type DeckBrief, type ReportBrief } from "./brief.ts";
import { REPORT_TEMPLATE, reportFromDeck } from "./report-from-deck.ts";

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
  look: Look; // only the brand deck uses it
  brief: DeckBrief | null; // the researched deck, when the studio built one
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
    look: LOOKS.some((l) => l.id === o.look) ? (o.look as Look) : "clean",
    brief: deckOf(o.brief, base),
  };
}

function deckOf(v: unknown, base: string): DeckBrief | null {
  if (!v) return null;
  const r = validateBrief(v);
  return r.ok && r.brief.kind === "deck" && r.brief.template === base ? r.brief : null;
}

export function themeOf(c: CustomTemplate): Theme {
  return buildTheme(c.base, c.palette, c.look);
}

// The rough deck a custom template starts with.
export function briefFor(c: CustomTemplate): Brief {
  if (c.brief) {
    const b = structuredClone(c.brief);
    b.brand.accent = null;
    b.brand.logo = c.logo ? "assets/logo.png" : null;
    return b;
  }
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

// ---------------------------------------------------------------- the report made from a deck

// A saved deck with content can also open as a report: /templates/brand-report?t=<id>.
export function hasReport(c: CustomTemplate): boolean {
  return !!c.brief;
}

// The report keeps its own draft, apart from the deck's.
export function reportDraftId(id: string): string {
  return `${id}-report`;
}

export function reportThemeOf(c: CustomTemplate): Theme {
  return buildTheme(REPORT_TEMPLATE, c.palette, c.look);
}

// deck: the deck as it stands now (the builder's draft), else the one saved with the template.
export function reportFor(c: CustomTemplate, deck?: DeckBrief | null): ReportBrief {
  const from = deck ?? (briefFor(c) as DeckBrief);
  const r = reportFromDeck(from);
  r.brand.logo = c.logo ? "assets/logo.png" : null;
  return r;
}
