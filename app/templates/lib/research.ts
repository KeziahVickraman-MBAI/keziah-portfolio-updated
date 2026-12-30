// Turns what the studio looks up about a company (a Wikipedia article and a
// Wikidata item) into facts, a timeline and a deck. Everything here is pure:
// the fetching is in app/api/research/route.ts.
import { emptyContent, slugify, type DeckBrief, type DeckSection, type SlideContent } from "./brief.ts";
import { clip, monthYear } from "./seed.ts";

export const RESEARCH_TEMPLATE = "brand-deck";

export interface Fact {
  label: string;
  value: string;
  note: string; // e.g. the year a figure is for
}
export interface TimelineEntry {
  year: string;
  text: string;
}
export interface Offering {
  title: string;
  text: string;
}
export interface ResearchSource {
  title: string;
  url: string;
}
export interface Research {
  name: string;
  description: string;
  summary: string;
  wikiUrl: string;
  wikidataUrl: string;
  website: string;
  themeColor: string;
  logo: string; // data: URL or ""
  logoSource: string;
  facts: Fact[];
  numbers: Fact[];
  timeline: TimelineEntry[];
  offerings: Offering[];
  sources: ResearchSource[];
  others: { title: string; description: string }[];
}

// One line of the lookup log the studio shows while it works.
export type ResearchEvent =
  | { type: "step"; id: string; label: string; detail: string; url: string; found: boolean }
  // deck: a deck written by a model, when one ran; the page validates it. writer: the model's id.
  | { type: "result"; research: Research; deck?: unknown; writer?: string }
  | { type: "error"; message: string };

// ---------------------------------------------------------------- Wikidata

export interface Claim {
  mainsnak: { datavalue?: { value: unknown } };
  rank?: string;
  qualifiers?: Record<string, { datavalue?: { value: unknown } }[]>;
}
export type Claims = Record<string, Claim[]>;

const P = {
  inception: "P571",
  hq: "P159",
  country: "P17",
  industry: "P452",
  ceo: "P169",
  founders: "P112",
  parent: "P749",
  exchange: "P414",
  products: "P1056",
  employees: "P1128",
  revenue: "P2139",
  netIncome: "P2295",
  assets: "P2403",
  marketCap: "P2226",
  logo: "P154",
  website: "P856",
  pointInTime: "P585",
  endTime: "P582",
} as const;

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object";
const entityId = (v: unknown) => (isObj(v) && typeof v.id === "string" && /^Q\d+$/.test(v.id) ? v.id : "");
const yearOf = (v: unknown) => {
  const t = isObj(v) && typeof v.time === "string" ? v.time.match(/^[+-](\d{4})/) : null;
  return t ? String(Number(t[1])) : "";
};
const qualifier = (c: Claim, prop: string) => c.qualifiers?.[prop]?.[0]?.datavalue?.value;

// Current statements first: not deprecated, not ended, preferred rank, then the latest dated.
function ranked(list: Claim[] | undefined): Claim[] {
  const live = (list ?? []).filter((c) => c.rank !== "deprecated" && c.mainsnak?.datavalue);
  const current = live.filter((c) => !qualifier(c, P.endTime));
  const pool = current.length ? current : live;
  const score = (c: Claim) => (c.rank === "preferred" ? 10000 : 0) + Number(yearOf(qualifier(c, P.pointInTime)) || 0);
  return pool
    .map((c, i) => ({ c, i, s: score(c) }))
    .sort((a, b) => b.s - a.s || a.i - b.i)
    .map((x) => x.c);
}

// The ids whose English labels are needed to print the facts.
export function entityIdsIn(claims: Claims): string[] {
  const ids = new Set<string>();
  for (const prop of [P.hq, P.country, P.industry, P.ceo, P.founders, P.parent, P.exchange, P.products]) {
    for (const c of ranked(claims[prop]).slice(0, 6)) {
      const id = entityId(c.mainsnak.datavalue?.value);
      if (id) ids.add(id);
    }
  }
  for (const prop of [P.revenue, P.netIncome, P.assets, P.marketCap]) {
    const v = ranked(claims[prop])[0]?.mainsnak.datavalue?.value;
    const unit = isObj(v) && typeof v.unit === "string" ? v.unit.match(/Q\d+$/)?.[0] : "";
    if (unit) ids.add(unit);
  }
  return [...ids].slice(0, 50);
}

const CURRENCY: Record<string, string> = {
  "united states dollar": "US$",
  "singapore dollar": "S$",
  euro: "€",
  "pound sterling": "£",
  "japanese yen": "¥",
  renminbi: "CN¥",
  "indian rupee": "₹",
  "hong kong dollar": "HK$",
  "australian dollar": "A$",
  "canadian dollar": "C$",
  "south korean won": "₩",
  "swiss franc": "CHF ",
  "indonesian rupiah": "Rp ",
  "malaysian ringgit": "RM ",
};

// 2359000000, "United States dollar" -> "US$2.36B"; 11934, "" -> "11,934".
export function formatAmount(amount: number, unit = ""): string {
  if (!Number.isFinite(amount)) return "";
  const abs = Math.abs(amount);
  const short = (n: number, suffix: string) => `${Number(n.toPrecision(3))}${suffix}`;
  const body =
    abs >= 1e12 ? short(abs / 1e12, "T") : abs >= 1e9 ? short(abs / 1e9, "B") : abs >= 1e6 ? short(abs / 1e6, "M") : Math.round(abs).toLocaleString("en-US");
  const symbol = CURRENCY[unit.toLowerCase()];
  const sign = amount < 0 ? "−" : "";
  if (symbol) return `${sign}${symbol}${body}`;
  return `${sign}${body}${unit ? ` ${unit}` : ""}`;
}

const cap = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);

export interface WikidataFacts {
  facts: Fact[];
  numbers: Fact[];
  products: string[];
  logoFile: string;
  website: string;
}

export function factsFrom(claims: Claims, labels: Record<string, string>): WikidataFacts {
  const names = (prop: string, max: number) =>
    ranked(claims[prop])
      .map((c) => labels[entityId(c.mainsnak.datavalue?.value)] ?? "")
      .filter(Boolean)
      .filter((v, i, a) => a.indexOf(v) === i)
      .slice(0, max);
  const text = (prop: string) => {
    const v = ranked(claims[prop])[0]?.mainsnak.datavalue?.value;
    return typeof v === "string" ? v : "";
  };

  const facts: Fact[] = [];
  const add = (label: string, value: string, note = "") => value && facts.push({ label, value, note });
  add("Founded", yearOf(ranked(claims[P.inception])[0]?.mainsnak.datavalue?.value));
  const hq = names(P.hq, 1)[0] ?? "";
  const country = names(P.country, 1)[0] ?? "";
  add("Headquarters", hq && country && !hq.includes(country) ? `${hq}, ${country}` : hq || country);
  add("Industry", names(P.industry, 3).map(cap).join(", "));
  add("Chief executive", names(P.ceo, 1)[0] ?? "");
  add("Founders", names(P.founders, 3).join(", "));
  add("Parent", names(P.parent, 1)[0] ?? "");
  add("Listed on", names(P.exchange, 2).join(", "));

  const numbers: Fact[] = [];
  const quantity = (label: string, prop: string) => {
    const c = ranked(claims[prop])[0];
    const v = c?.mainsnak.datavalue?.value;
    if (!c || !isObj(v) || typeof v.amount !== "string") return;
    const unitId = typeof v.unit === "string" ? v.unit.match(/Q\d+$/)?.[0] ?? "" : "";
    const value = formatAmount(Number(v.amount), unitId ? labels[unitId] ?? "" : "");
    if (value) numbers.push({ label, value, note: yearOf(qualifier(c, P.pointInTime)) });
  };
  quantity("Revenue", P.revenue);
  quantity("Employees", P.employees);
  quantity("Net income", P.netIncome);
  quantity("Total assets", P.assets);
  quantity("Market value", P.marketCap);

  return { facts, numbers, products: names(P.products, 6).map(cap), logoFile: text(P.logo), website: text(P.website) };
}

// ---------------------------------------------------------------- Wikipedia infobox

const MONEY: Record<string, string> = {
  usd: "US$", "us$": "US$", sgd: "S$", "s$": "S$", gbp: "£", "£": "£", eur: "€", "€": "€", cny: "CN¥", rmb: "RMB ", jpy: "¥", "¥": "¥",
  inr: "₹", hkd: "HK$", "hk$": "HK$", myr: "RM ", idr: "Rp ", aud: "A$", "a$": "A$", cad: "C$", krw: "₩", chf: "CHF ", twd: "NT$", "nt$": "NT$", thb: "฿", php: "₱", vnd: "₫",
};
const LISTS = /^(ubl|unbulleted ?list|bulleted ?list|plain ?list|flat ?list|hlist|collapsible list|cslist|ublist)$/;
const WRAP = /^(nowrap|nobr|small|big|nobold|noitalic|abbr|flagcountry|flag|url|circa|c\.)$/;
const DATES = /^(start date( and age)?|founded|birth date( and age)?|end date|dts)$/;
const EXCHANGES = /^(nasdaq|nyse|sgx|lse|tyo|sehk|asx|tsx|bse|nse|euronext|fwb|sse|szse|krx|twse|idx|myx|set|hkex|pse)$/;
const SCALE: Record<string, string> = { b: "billion", bn: "billion", m: "million", mn: "million", t: "trillion", k: "thousand" };

function template(inner: string): string {
  const parts = inner.split("|").map((x) => x.trim());
  const name = parts[0].toLowerCase().replace(/_/g, " ");
  const args = parts.slice(1).filter((a) => !/^[a-z][\w -]*=/i.test(a));
  if (LISTS.test(name)) return args.filter(Boolean).join("\n* ");
  if (MONEY[name]) return `${MONEY[name]}${args[0] ?? ""}`;
  if (name === "fxconvert") return `${args[1] ?? ""}${args[2] ? ` ${SCALE[args[2].toLowerCase()] ?? args[2]}` : ""}`;
  if (DATES.test(name)) return args.find((a) => /^\d{4}$/.test(a)) ?? "";
  if (EXCHANGES.test(name)) return `${name === "nasdaq" ? "Nasdaq" : name.toUpperCase()}: ${args[0] ?? ""}`;
  if (name === "lang" || name === "lang-zh") return name === "lang" ? args[1] ?? "" : "";
  if (name === "circa" || name === "c.") return `c. ${args[0] ?? ""}`;
  if (WRAP.test(name)) return args[0] ?? "";
  return "";
}

// One infobox value as plain text. Lists become "a, b, c".
export function cleanWikitext(v: string): string {
  let t = v
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<ref\b[^>]*\/>/gi, "")
    .replace(/<ref\b[^>]*>[\s\S]*?<\/ref>/gi, "")
    .replace(/<br\s*\/?>/gi, "\n* ")
    // Links first, so a piped link inside a template is not split at its "|".
    .replace(/\[\[(?:File|Image):[^\]]*\]\]/gi, "")
    .replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, "$1");
  for (let i = 0; i < 8 && /\{\{[^{}]*\}\}/.test(t); i++) t = t.replace(/\{\{([^{}]*)\}\}/g, (_, inner: string) => template(inner));
  t = t
    .replace(/\{\{[\s\S]*$/, "")
    .replace(/\[https?:\/\/\S+\s+([^\]]*)\]/g, "$1")
    .replace(/\[https?:\/\/\S+\]/g, "")
    .replace(/'{2,}/g, "")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&");
  return t
    .split(/\n\s*\*+\s*|\n/)
    .map((x) => x.replace(/\s+/g, " ").trim().replace(/^[,;*\s]+|[,;\s]+$/g, ""))
    .filter((x) => /[\p{L}\p{N}]/u.test(x))
    .join(", ");
}

// The fields of the first {{Infobox …}} in an article's wikitext, cleaned.
export function infoboxFrom(wikitext: string): Record<string, string> {
  const start = wikitext.search(/\{\{\s*Infobox/i);
  if (start < 0) return {};
  let depth = 0;
  let link = 0;
  let cur = "";
  const fields: string[] = [];
  for (let i = start; i < wikitext.length; i++) {
    const two = wikitext.slice(i, i + 2);
    if (two === "{{") depth++;
    else if (two === "}}") depth--;
    else if (two === "[[") link++;
    else if (two === "]]") link = Math.max(0, link - 1);
    if (two === "{{" || two === "}}" || two === "[[" || two === "]]") {
      if (depth === 0) break;
      cur += two;
      i++;
      continue;
    }
    if (wikitext[i] === "|" && depth === 1 && link === 0) {
      fields.push(cur);
      cur = "";
    } else cur += wikitext[i];
  }
  fields.push(cur);
  const out: Record<string, string> = {};
  for (const f of fields.slice(1)) {
    const eq = f.indexOf("=");
    if (eq < 0) continue;
    const key = f.slice(0, eq).trim().toLowerCase().replace(/_/g, " ");
    const value = cleanWikitext(f.slice(eq + 1));
    if (key && value && !(key in out)) out[key] = value;
  }
  return out;
}

const shortList = (v: string, max = 3) => {
  const items = v.split(/,\s+/).filter(Boolean);
  return items.length > max ? `${items.slice(0, max).join(", ")} and ${items.length - max} more` : items.join(", ");
};

// "US$2.80 billion (FY2024)" -> { value: "US$2.8B", note: "2024" }
export function figure(v: string): { value: string; note: string } {
  const note = v.match(/\((?:[^)]*?\b)?(?:FY)?((?:19|20)\d{2})\b[^)]*\)/)?.[1] ?? "";
  const head = v.replace(/\s*\(.*$/, "").replace(/^SGD\$/, "S$").replace(/^USD\$?/, "US$").trim();
  const m = head.match(/^(.*?)([−-]?\d[\d,.]*)\s*(trillion|billion|million|bn|mn)?\b/i);
  if (!m) return { value: "", note };
  const unit = { trillion: "T", billion: "B", bn: "B", million: "M", mn: "M" }[(m[3] ?? "").toLowerCase()] ?? "";
  const num = unit ? String(Number(m[2].replace(/[−-]/, "").replace(/,/g, ""))) : m[2].replace(/[−-]/, "");
  const sign = /[−-]/.test(m[2]) ? "−" : "";
  const prefix = m[1].trim();
  if (num === "NaN" || prefix.length > 6) return { value: "", note };
  return { value: `${sign}${prefix}${prefix && !/[$£€¥₹₩฿₱₫]$/.test(prefix) ? " " : ""}${num}${unit}`, note };
}

export interface InfoboxFacts {
  facts: Fact[];
  numbers: Fact[];
  offerings: string[];
  logoFile: string;
}

export function infoboxFacts(box: Record<string, string>): InfoboxFacts {
  const get = (...keys: string[]) => keys.map((k) => box[k]).find(Boolean) ?? "";
  const facts: Fact[] = [];
  const add = (label: string, value: string) => value && facts.push({ label, value: clip(value, 72), note: "" });
  add("Founded", get("founded", "foundation", "established").match(/\b(1[6-9]|20)\d{2}\b/)?.[0] ?? "");
  add("Headquarters", get("headquarters location", "hq location", "headquarters", "location"));
  add("Industry", shortList(get("industry")));
  add("Key people", shortList(get("key people"), 2));
  add("Founders", shortList(get("founder", "founders")));
  add("Parent", shortList(get("parent", "owner"), 2));
  add("Listed on", shortList(get("traded as"), 2));
  add("Operates in", shortList(get("area served", "areas served")));

  const numbers: Fact[] = [];
  const num = (label: string, ...keys: string[]) => {
    const f = figure(get(...keys));
    if (f.value) numbers.push({ label, value: f.value, note: f.note });
  };
  num("Revenue", "revenue");
  num("Employees", "num employees", "employees");
  num("Net income", "net income", "profit");
  num("Total assets", "total assets", "assets");
  num("Locations", "num locations", "locations");
  num("Operating income", "operating income");

  const list = (get("services") || get("products") || get("brands")).split(/,\s+/).filter(Boolean);
  const logo = get("logo").replace(/^(File|Image):/i, "").trim();
  return {
    facts,
    numbers,
    offerings: list.length >= 2 ? list.slice(0, 6).map(cap) : [],
    logoFile: /\.(svg|png|jpe?g|webp)$/i.test(logo) && logo.length < 200 ? logo : "",
  };
}

// The article's infobox first (it is usually more current), Wikidata for what it lacks.
// For a figure both have, the later year wins.
export function mergeFacts(box: InfoboxFacts, wd: WikidataFacts): { facts: Fact[]; numbers: Fact[] } {
  const facts = [...box.facts];
  for (const f of wd.facts) {
    const taken = facts.some((x) => x.label === f.label) || (f.label === "Chief executive" && facts.some((x) => x.label === "Key people"));
    if (!taken) facts.push(f);
  }
  const order = ["Founded", "Headquarters", "Industry", "Key people", "Chief executive", "Founders", "Parent", "Listed on", "Operates in"];
  facts.sort((a, b) => order.indexOf(a.label) - order.indexOf(b.label));
  const numbers = [...box.numbers];
  for (const f of wd.numbers) {
    const i = numbers.findIndex((x) => x.label === f.label);
    if (i < 0) numbers.push(f);
    else if (Number(f.note || 0) > Number(numbers[i].note || 0)) numbers[i] = f;
  }
  return { facts, numbers };
}

// ---------------------------------------------------------------- Wikipedia

export interface ArticleSection {
  title: string; // "" for the introduction
  level: number; // 2 for "== x ==", 3 for "=== x ==="
  parent: string; // the level-2 title this sits under
  text: string;
}

// Splits a plain-text extract (exsectionformat=wiki) at its "== Heading ==" lines.
export function splitSections(extract: string): ArticleSection[] {
  const out: ArticleSection[] = [{ title: "", level: 2, parent: "", text: "" }];
  let parent = "";
  for (const line of extract.split(/\r?\n/)) {
    const m = line.match(/^(={2,6})\s*(.+?)\s*\1\s*$/);
    if (m) {
      const level = m[1].length;
      if (level === 2) parent = m[2];
      out.push({ title: m[2], level, parent: level === 2 ? "" : parent, text: "" });
    } else if (line.trim()) {
      const cur = out[out.length - 1];
      cur.text += (cur.text ? " " : "") + line.trim();
    }
  }
  return out.filter((s) => s.title || s.text);
}

const ABBREV = /\b(?:Inc|Ltd|Co|Corp|Mr|Mrs|Ms|Dr|St|No|vs|U\.S|U\.K|Pte|Bhd|Jr|Sr|e\.g|i\.e)\.$/;

export function sentences(text: string): string[] {
  const parts = text.replace(/\s+/g, " ").trim().split(/(?<=[.!?])\s+(?=[A-Z0-9"“])/);
  const out: string[] = [];
  for (const p of parts) {
    if (out.length && ABBREV.test(out[out.length - 1])) out[out.length - 1] += ` ${p}`;
    else out.push(p);
  }
  return out.map((s) => s.trim()).filter(Boolean);
}

const SKIP = /^(see also|references|external links|notes|further reading|bibliography|citations|sources|footnotes)$/i;
const HISTORY = /history|background|origin|founding|timeline|early years/i;
const LEADING_DATE =
  /^(?:In|By|Since|On|During|From|As of|Around)\s+(?:(?:early|mid|late)[- ])?(?:the\s+)?(?:\d{1,2}\s+)?(?:[A-Z][a-z]+\s+)?(?:\d{1,2},?\s+)?((?:18|19|20)\d{2})\b[^,]{0,24},\s+/;
const ANY_YEAR = /\b((?:18|19|20)\d{2})\b/;

// One sentence per year from the history sections, at most `max`, spread across the years found.
export function timelineFrom(sections: ArticleSection[], max = 5): TimelineEntry[] {
  const history = sections.filter((s) => HISTORY.test(s.title) || HISTORY.test(s.parent));
  const pool = history.length ? history : sections.filter((s) => !SKIP.test(s.title));
  const byYear = new Map<string, { text: string; leading: boolean }>();
  for (const s of pool) {
    for (const raw of sentences(s.text)) {
      if (raw.length < 40 || raw.length > 420) continue;
      const lead = raw.match(LEADING_DATE);
      const year = lead?.[1] ?? raw.match(ANY_YEAR)?.[1];
      if (!year) continue;
      // A sentence that opens with "He" or "It" does not stand on its own.
      if (!lead && /^(He|She|It|They|This|These|That|Those|Its|Their|His|Her)\b/.test(raw)) continue;
      const have = byYear.get(year);
      if (have && (have.leading || !lead)) continue;
      const text = lead ? cap(raw.slice(lead[0].length)) : raw;
      byYear.set(year, { text: clip(text, 150), leading: !!lead });
    }
  }
  const all = [...byYear.entries()].sort((a, b) => Number(a[0]) - Number(b[0])).map(([year, v]) => ({ year, text: v.text }));
  if (all.length <= max) return all;
  return Array.from({ length: max }, (_, i) => all[Math.round((i * (all.length - 1)) / (max - 1))]);
}

const OFFER = /^(products?|services?|products and services|business(es)?|business model|operations|brands?|divisions?|platforms?|offerings?|segments?|subsidiaries)\b/i;

// What the company sells: the sub-headings of a "Products" or "Services" section,
// else the names listed in the infobox or on Wikidata, with no description
// (a sentence that merely mentions a name is not a description of it).
export function offeringsFrom(sections: ArticleSection[], products: string[], max = 6): Offering[] {
  for (const top of sections.filter((s) => s.level === 2 && OFFER.test(s.title))) {
    const children = sections.filter((s) => s.level === 3 && s.parent === top.title && s.text);
    if (children.length >= 2) {
      return children.slice(0, max).map((c) => ({ title: clip(c.title, 60), text: clip(sentences(c.text)[0] ?? "", 190) }));
    }
  }
  if (products.length >= 2) return products.slice(0, max).map((title) => ({ title: clip(title, 60), text: "" }));
  return [];
}

// ---------------------------------------------------------------- deck

const content = (c: Partial<SlideContent>): SlideContent => ({ ...emptyContent(), ...c });

export function sourceLine(r: Research, ...kinds: ("wikipedia" | "wikidata")[]): string {
  const names = kinds.filter((k) => (k === "wikipedia" ? r.wikiUrl : r.wikidataUrl)).map((k) => (k === "wikipedia" ? "Wikipedia" : "Wikidata"));
  return names.length ? `Source: ${names.join(", ")}` : "";
}

// The deck the studio shows: only slides there is something to put on.
export function deckFromResearch(r: Research, now = new Date()): DeckBrief {
  const name = clip(r.name, 120) || "Company";
  const sections: DeckSection[] = [];

  const intro = sentences(r.summary).slice(0, 3).join(" ");
  const about: DeckSection = { title: "Who they are", note: cap(clip(r.description, 120)), divider: false, slides: [] };
  if (intro || r.facts.length) {
    about.slides.push({
      layout: "facts",
      headline: `${name} at a glance`,
      content: content({
        lead: clip(intro, 440),
        items: r.facts.slice(0, 6).map((f) => ({ label: f.label, title: clip(f.value, 90), text: f.note })),
        source: sourceLine(r, "wikipedia", "wikidata"),
      }),
    });
  }
  const founded = r.facts.find((f) => f.label === "Founded");
  const stats = [...r.numbers];
  if (stats.length && stats.length < 3 && founded) stats.push({ label: "Founded", value: founded.value, note: "" });
  if (stats.length >= 2) {
    about.slides.push({
      layout: "stats",
      headline: `${name} in numbers`,
      content: content({
        items: stats.slice(0, 4).map((f) => ({ label: f.value, title: f.label, text: f.note ? `Figure for ${f.note}` : "" })),
        source: sourceLine(r, "wikipedia", "wikidata"),
      }),
    });
  }
  if (about.slides.length) sections.push(about);

  if (r.timeline.length >= 3) {
    const first = r.timeline[0].year;
    const last = r.timeline[r.timeline.length - 1].year;
    sections.push({
      title: "How they got here",
      note: `${first} to ${last}`,
      divider: true,
      slides: [
        {
          layout: "timeline",
          headline: `From ${first} to ${last}`,
          content: content({
            items: r.timeline.slice(0, 5).map((t) => ({ label: t.year, title: "", text: t.text })),
            source: sourceLine(r, "wikipedia"),
          }),
        },
      ],
    });
  }

  if (r.offerings.length >= 2) {
    sections.push({
      title: "What they do",
      note: "Products and services",
      divider: true,
      slides: [
        {
          layout: "cards",
          headline: "Products and services",
          content: content({
            items: r.offerings.slice(0, 6).map((o) => ({ label: "", title: o.title, text: o.text })),
            source: sourceLine(r, "wikipedia", "wikidata"),
          }),
        },
      ],
    });
  }

  if (r.sources.length) {
    sections.push({
      title: "Sources",
      note: "Where every fact in this deck came from",
      divider: false,
      slides: [
        {
          layout: "list",
          headline: "Where this came from",
          content: content({ points: r.sources.slice(0, 8).map((s) => clip(`${s.title}: ${s.url}`, 240)) }),
        },
      ],
    });
  }

  if (!sections.length) {
    sections.push({ title: "Who they are", note: "", divider: false, slides: [{ layout: "facts", headline: `${name} at a glance` }] });
  }

  return {
    schemaVersion: 2,
    kind: "deck",
    template: RESEARCH_TEMPLATE,
    project: slugify(name) || "company",
    company: name,
    cover: {
      eyebrow: "Company profile",
      title: name,
      emphasis: "",
      subtitle: cap(clip(r.description || sentences(r.summary)[0] || "", 200)),
    },
    people: { course: "", group: "", members: [], submittedTo: "", date: monthYear(now) },
    footer: "",
    appendix: { include: false, items: [] },
    brand: { accent: null, logo: r.logo ? "assets/logo.png" : null, coverImage: null },
    build: {
      purpose: "",
      audience: "",
      keyMessage: "",
      tone: "",
      sources: r.sources
        .map((s) => `- ${s.title}: ${s.url}`)
        .join("\n")
        .slice(0, 2000),
      extra: "",
      outputs: ["web", "pdf"],
      deploy: "none",
    },
    agenda: { heading: "Contents", tagline: cap(clip(r.description, 200)) },
    sections,
    closing: { line: "Thank you", note: "Questions and discussion" },
    minutes: null,
    speakerNotes: false,
  };
}
