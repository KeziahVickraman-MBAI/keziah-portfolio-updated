// What the generator on /templates gathers before opening the builder.
import { defaultBrief, slugify, type Brief } from "./brief.ts";

export interface SeedSource {
  url: string;
  title: string;
  note: string; // description or excerpt
}

export interface Seed {
  company: string;
  title: string;
  summary: string;
  course: string;
  people: string; // names separated by commas or " · "
  accent: string | null;
  hasLogo: boolean; // a logo is waiting in sessionStorage
  sources: SeedSource[];
}

export const emptySeed = (): Seed => ({
  company: "",
  title: "",
  summary: "",
  course: "",
  people: "",
  accent: null,
  hasLogo: false,
  sources: [],
});

export function clip(s: string, max: number): string {
  const t = s.replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max - 1);
  const at = cut.lastIndexOf(" ");
  return `${(at > max * 0.4 ? cut.slice(0, at) : cut).replace(/[,;:.\s]+$/, "")}…`;
}

// Accepts #abc or #aabbcc, returns #AABBCC or null.
export function normaliseHex(v: string | null | undefined): string | null {
  if (!v) return null;
  const m = v.trim().match(/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (!m) return null;
  const h = m[1].length === 3 ? m[1].replace(/./g, (c) => c + c) : m[1];
  return `#${h.toUpperCase()}`;
}

export function monthYear(d = new Date()): string {
  return d.toLocaleDateString("en-GB", { month: "long", year: "numeric" });
}

export function applySeed(templateId: string, seed: Seed, now = new Date()): Brief {
  const b = defaultBrief(templateId);
  const company = clip(seed.company, 140);
  const title = clip(seed.title || company || b.cover.title, 140);
  b.company = company;
  b.project = slugify(seed.title || company) || b.project;
  b.cover.title = title;
  b.cover.emphasis = company && title.toLowerCase().includes(company.toLowerCase()) && title.length > company.length ? company : "";
  b.cover.subtitle = seed.summary ? clip(seed.summary, 200) : "";
  b.people.course = clip(seed.course, 140);
  b.people.group = "";
  b.people.members = seed.people
    .split(/,|·|\n/)
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 8)
    .map((name) => ({ name: clip(name, 140), id: "" }));
  b.people.submittedTo = "";
  b.people.date = monthYear(now);
  b.brand.accent = normaliseHex(seed.accent);
  b.brand.logo = seed.hasLogo ? "assets/logo.png" : null;
  b.build.sources = seed.sources
    .map((s) => `- ${s.title ? `${clip(s.title, 120)}: ` : ""}${s.url}${s.note ? `\n  ${clip(s.note, 300)}` : ""}`)
    .join("\n")
    .slice(0, 2000);
  if (company) b.build.purpose = "";
  return b;
}
