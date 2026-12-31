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
  cover: CoverPhoto | null; // the picture on the cover, if one was chosen
  brief: DeckBrief | null; // the researched deck, when the studio built one
}

// A cover picture. url is a data: URL (an upload or a pasted link, read by the server) or a
// picture that stays on images.unsplash.com, as Unsplash asks. credit is shown on the cover.
export interface CoverPhoto {
  url: string;
  credit: string;
  link: string; // the page it came from, for the sources
}

const PHOTO_DATA = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/;
export const MAX_PHOTO_CHARS = 1_400_000; // about 1 MB of picture as base64

export function isRemotePhoto(url: string | null | undefined): boolean {
  return typeof url === "string" && /^https:\/\/images\.unsplash\.com\/[^\s"'<>]+$/.test(url);
}

export function validCover(v: unknown): CoverPhoto | null {
  if (!v || typeof v !== "object") return null;
  const o = v as Record<string, unknown>;
  const url = typeof o.url === "string" ? o.url : "";
  const ok = isRemotePhoto(url) || (url.length <= MAX_PHOTO_CHARS && PHOTO_DATA.test(url));
  if (!ok) return null;
  const text = (x: unknown, max: number) => (typeof x === "string" ? x.replace(/\s+/g, " ").trim().slice(0, max) : "");
  const link = text(o.link, 400);
  return { url, credit: text(o.credit, 120), link: /^https?:\/\//.test(link) ? link : "" };
}

// Where the cover picture sits in a brief: a file in the project, or the remote address.
export function coverPathOf(cover: CoverPhoto): string {
  if (isRemotePhoto(cover.url)) return cover.url;
  const type = cover.url.slice(11, cover.url.indexOf(";"));
  return `assets/cover.${type === "jpeg" ? "jpg" : type}`;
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
    cover: validCover(o.cover),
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
    setCover(b, c);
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
  setCover(b, c);
  return b;
}

function setCover(b: Brief, c: CustomTemplate) {
  b.brand.coverImage = c.cover ? coverPathOf(c.cover) : null;
  if (c.cover?.credit) b.brand.coverCredit = c.cover.credit;
  else delete b.brand.coverCredit;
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
  setCover(r, c);
  return r;
}
