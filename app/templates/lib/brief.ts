import { TEMPLATES, getTemplate } from "./registry.ts";
import type { TemplateEntry } from "./types.ts";

// Template ids and layout ids are plain strings checked against the registry,
// so adding a template or a layout never means editing this file.
export type TemplateId = string;
export type Output = "web" | "pdf" | "pptx" | "docx";

export interface Member {
  name: string;
  id: string;
}

export interface BriefBase {
  schemaVersion: 2;
  template: TemplateId;
  project: string;
  company: string;
  cover: { eyebrow: string; title: string; emphasis: string; subtitle: string };
  people: {
    course: string;
    group: string;
    members: Member[];
    submittedTo: string;
    date: string;
  };
  footer: string;
  appendix: { include: boolean; items: string[] };
  brand: { accent: string | null; logo: string | null; coverImage: string | null; coverCredit?: string };
  build: {
    purpose: string;
    audience: string;
    keyMessage: string;
    tone: string;
    sources: string;
    extra: string;
    outputs: Output[];
    deploy: "none" | "vercel";
  };
}

// What a slide says. Templates whose partials read these fields show them;
// the others keep their own example text.
export interface SlideItem {
  label: string; // a year, a big number, or a small label
  title: string;
  text: string;
}
export interface SlideContent {
  lead: string;
  points: string[];
  items: SlideItem[];
  columns: string[];
  rows: string[][];
  source: string;
}
export interface DeckSlide {
  layout: string;
  headline: string;
  content?: SlideContent;
}
export interface DeckSection {
  title: string;
  note: string;
  divider: boolean;
  slides: DeckSlide[];
}
export interface DeckBrief extends BriefBase {
  kind: "deck";
  agenda: { heading: string; tagline: string };
  sections: DeckSection[];
  closing: { line: string; note: string };
  minutes: number | null;
  speakerNotes: boolean;
}

export interface ReportBlockItem {
  type: string;
  caption: string;
  content?: SlideContent; // same shape as a slide's content
}
export interface ReportSection {
  title: string;
  note: string;
  subsections: string[];
  blocks: ReportBlockItem[];
}
export interface ReportBrief extends BriefBase {
  kind: "report";
  contents: { heading: string; tagline: string };
  sections: ReportSection[];
  references: boolean;
  referenceList: string[]; // the references themselves, when they are known
  wordLimit: number | null;
  citationStyle: string;
}

export type Brief = DeckBrief | ReportBrief;

export const LIMITS = {
  sections: 9,
  slidesPerSection: 9,
  blocksPerSection: 9, // a report made from a deck gets one block per slide
  references: 12,
  subsections: 6,
  members: 8,
  appendixItems: 12,
  short: 140,
  long: 2000,
  lead: 480,
  itemText: 260,
  points: 10,
  items: 6,
  columns: 5,
  rows: 8,
} as const;

// ---------------------------------------------------------------- defaults

const DECK_SECTIONS = [
  { title: "The problem", note: "What is broken today and who it affects" },
  { title: "What we found", note: "Evidence from the data and interviews" },
  { title: "What we recommend", note: "The plan, its cost and what it returns" },
];
const DECK_HEADLINES = [
  "Customers leave at the second step because the form asks for too much",
  "Three numbers explain most of the drop",
  "Two options were tested against the same goal",
  "The rollout takes four steps over two quarters",
  "Where the money goes in the first year",
];
const REPORT_SECTIONS = [
  { title: "Introduction", note: "Context, question and scope", subsections: ["Background", "Research question"] },
  { title: "Analysis", note: "What the evidence shows", subsections: ["Method", "Findings", "Limits"] },
  { title: "Recommendations", note: "What should happen next", subsections: ["Options", "Plan"] },
];
const REPORT_CAPTIONS: Record<string, string> = {
  text: "",
  table: "Summary of the evidence",
  figure: "How the main measure changed over time",
  callout: "The one point to remember from this section",
  cards: "Three findings",
  steps: "How the work was done",
  note: "A note to myself while writing",
};

export function defaultBrief(templateId: TemplateId): Brief {
  const t = getTemplate(templateId) ?? TEMPLATES[0];
  const layouts = t.layouts.map((l) => l.id);
  const base: BriefBase = {
    schemaVersion: 2,
    template: t.id,
    project: "northwind-growth",
    company: "Northwind Foods",
    cover: {
      eyebrow: t.kind === "deck" ? "Group project" : "Group report",
      title: "Growing Northwind in a crowded market",
      emphasis: "crowded market",
      subtitle: "Where the next customers come from, and what it takes to win them",
    },
    people: {
      course: "COURSE101",
      group: "Group 1",
      members: [
        { name: "Alex Tan", id: t.kind === "report" ? "01234567" : "" },
        { name: "Priya Nair", id: t.kind === "report" ? "01234568" : "" },
        { name: "Sam Lee", id: t.kind === "report" ? "01234569" : "" },
      ],
      submittedTo: t.kind === "report" ? "Prof. Jordan Lim" : "",
      date: "January 2027",
    },
    footer: "",
    appendix: { include: true, items: ["Survey questions", "Data sources", "Detailed calculations"] },
    brand: { accent: null, logo: null, coverImage: null },
    build: {
      purpose: "",
      audience: "",
      keyMessage: "",
      tone: "",
      sources: "",
      extra: "",
      outputs: ["web", "pdf"],
      deploy: "none",
    },
  };
  if (t.kind === "deck") {
    let n = 0;
    return {
      ...base,
      kind: "deck",
      agenda: { heading: "Agenda", tagline: "Three parts, one recommendation" },
      sections: DECK_SECTIONS.map((s, i) => ({
        ...s,
        divider: i > 0,
        slides: [0, 1].map(() => {
          const layout = layouts[n % layouts.length];
          const headline = DECK_HEADLINES[n % DECK_HEADLINES.length];
          n++;
          return { layout, headline };
        }),
      })),
      closing: { line: "Thank you", note: "Questions and discussion" },
      minutes: 15,
      speakerNotes: false,
    };
  }
  let n = 0;
  return {
    ...base,
    kind: "report",
    contents: { heading: "Contents", tagline: "" },
    sections: REPORT_SECTIONS.map((s) => ({
      ...s,
      blocks: [0, 1, 2].map(() => {
        const type = layouts[n % layouts.length];
        n++;
        return { type, caption: REPORT_CAPTIONS[type] ?? "" };
      }),
    })),
    references: true,
    referenceList: [],
    wordLimit: 3000,
    citationStyle: "APA 7",
  };
}

// ---------------------------------------------------------------- validation

export interface BriefError {
  path: string;
  message: string;
}
export type ValidateResult = { ok: true; brief: Brief } | { ok: false; errors: BriefError[] };

const isObj = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === "object" && !Array.isArray(v);

export function validateBrief(value: unknown): ValidateResult {
  const errors: BriefError[] = [];
  if (!isObj(value)) return { ok: false, errors: [{ path: "", message: "Must be a JSON object" }] };

  const template = getTemplate(String(value.template ?? ""));
  if (!template) {
    return {
      ok: false,
      errors: [
        {
          path: "template",
          message: `Unknown template. Use one of: ${TEMPLATES.map((t) => t.id).join(", ")}`,
        },
      ],
    };
  }
  if (value.kind !== undefined && value.kind !== template.kind) {
    errors.push({ path: "kind", message: `This template is a ${template.kind}` });
  }

  const str = (v: unknown, path: string, max: number = LIMITS.short, required = false): string => {
    if (v === undefined || v === null) v = "";
    if (typeof v !== "string" && typeof v !== "number") {
      errors.push({ path, message: "Must be text" });
      return "";
    }
    const s = String(v).trim().slice(0, max);
    if (required && !s) errors.push({ path, message: "Required" });
    return s;
  };
  const bool = (v: unknown, fallback: boolean) => (typeof v === "boolean" ? v : fallback);
  const obj = (v: unknown) => (isObj(v) ? v : {});
  const list = (v: unknown, path: string, max: number): unknown[] => {
    if (v === undefined || v === null) return [];
    if (!Array.isArray(v)) {
      errors.push({ path, message: "Must be a list" });
      return [];
    }
    if (v.length > max) errors.push({ path, message: `At most ${max} items` });
    return v.slice(0, max);
  };
  const strList = (v: unknown, path: string, max: number) =>
    list(v, path, max)
      .map((s, i) => str(s, `${path}[${i}]`))
      .filter(Boolean);
  const num = (v: unknown, path: string): number | null => {
    if (v === null || v === undefined || v === "") return null;
    const n = Number(v);
    if (!Number.isFinite(n) || n < 0) {
      errors.push({ path, message: "Must be a positive number or null" });
      return null;
    }
    return Math.round(n);
  };
  const layoutIds = template.layouts.map((l) => l.id);
  const layout = (v: unknown) => (typeof v === "string" && layoutIds.includes(v) ? v : layoutIds[0]);

  // What a slide or a report block says. Returns undefined when there is nothing in it.
  const contentOf = (c: unknown, at: string): SlideContent | undefined => {
    if (!isObj(c)) return undefined;
    // Blank headers are kept so the others stay over their columns.
    const colsRaw = list(c.columns, `${at}.columns`, LIMITS.columns).map((x, k) => str(x, `${at}.columns[${k}]`));
    const content: SlideContent = {
      lead: str(c.lead, `${at}.lead`, LIMITS.lead),
      points: list(c.points, `${at}.points`, LIMITS.points)
        .map((x, k) => str(x, `${at}.points[${k}]`, LIMITS.itemText))
        .filter(Boolean),
      items: list(c.items, `${at}.items`, LIMITS.items)
        .map((x, k) => {
          const io = obj(x);
          return {
            label: str(io.label, `${at}.items[${k}].label`, 40),
            title: str(io.title, `${at}.items[${k}].title`),
            text: str(io.text, `${at}.items[${k}].text`, LIMITS.itemText),
          };
        })
        .filter((x) => x.label || x.title || x.text),
      columns: colsRaw.some(Boolean) ? colsRaw : [],
      rows: list(c.rows, `${at}.rows`, LIMITS.rows)
        .map((r, k) => list(r, `${at}.rows[${k}]`, LIMITS.columns).map((x, m) => str(x, `${at}.rows[${k}][${m}]`, LIMITS.short)))
        .filter((r) => r.some(Boolean)),
      source: str(c.source, `${at}.source`, 240),
    };
    return hasContent(content) ? content : undefined;
  };

  const cover = obj(value.cover);
  const people = obj(value.people);
  const appendix = obj(value.appendix);
  const brand = obj(value.brand);
  const build = obj(value.build);

  let accent: string | null = null;
  if (brand.accent !== undefined && brand.accent !== null && brand.accent !== "") {
    if (typeof brand.accent === "string" && /^#[0-9a-fA-F]{6}$/.test(brand.accent)) accent = brand.accent;
    else errors.push({ path: "brand.accent", message: "Use a colour like #24406B, or null" });
  }

  const outputsRaw = Array.isArray(build.outputs) ? build.outputs : ["web", "pdf"];
  const allowed: Output[] = ["web", "pdf", template.kind === "deck" ? "pptx" : "docx"];
  const outputs = Array.from(new Set(["web", ...outputsRaw])).filter((o): o is Output =>
    allowed.includes(o as Output)
  );

  const base: BriefBase = {
    schemaVersion: 2,
    template: template.id,
    project: str(value.project, "project", 60),
    company: str(value.company, "company"),
    cover: {
      eyebrow: str(cover.eyebrow, "cover.eyebrow"),
      title: str(cover.title, "cover.title", LIMITS.short, true),
      emphasis: str(cover.emphasis, "cover.emphasis"),
      subtitle: str(cover.subtitle, "cover.subtitle", 240),
    },
    people: {
      course: str(people.course, "people.course"),
      group: str(people.group, "people.group"),
      members: list(people.members, "people.members", LIMITS.members)
        .map((m, i) => {
          if (typeof m === "string") return { name: str(m, `people.members[${i}]`), id: "" };
          const o = obj(m);
          return { name: str(o.name, `people.members[${i}].name`), id: str(o.id, `people.members[${i}].id`, 40) };
        })
        .filter((m) => m.name || m.id),
      submittedTo: str(people.submittedTo, "people.submittedTo"),
      date: str(people.date, "people.date", 60),
    },
    footer: str(value.footer, "footer"),
    appendix: {
      include: bool(appendix.include, false),
      items: strList(appendix.items, "appendix.items", LIMITS.appendixItems),
    },
    brand: {
      accent,
      logo: typeof brand.logo === "string" ? brand.logo : null,
      coverImage: typeof brand.coverImage === "string" ? brand.coverImage : null,
      // Who made the cover picture, shown small on the cover.
      ...(typeof brand.coverCredit === "string" && brand.coverCredit.trim() ? { coverCredit: brand.coverCredit.trim().slice(0, 120) } : {}),
    },
    build: {
      purpose: str(build.purpose, "build.purpose", LIMITS.long),
      audience: str(build.audience, "build.audience", LIMITS.long),
      keyMessage: str(build.keyMessage, "build.keyMessage", LIMITS.long),
      tone: str(build.tone, "build.tone", LIMITS.long),
      sources: str(build.sources, "build.sources", LIMITS.long),
      extra: str(build.extra, "build.extra", LIMITS.long),
      outputs,
      deploy: build.deploy === "vercel" ? "vercel" : "none",
    },
  };

  const sectionsRaw = list(value.sections, "sections", LIMITS.sections);
  if (sectionsRaw.length === 0) errors.push({ path: "sections", message: "Add at least one section" });

  let brief: Brief;
  if (template.kind === "deck") {
    const agenda = obj(value.agenda);
    const closing = obj(value.closing);
    brief = {
      ...base,
      kind: "deck",
      agenda: { heading: str(agenda.heading, "agenda.heading"), tagline: str(agenda.tagline, "agenda.tagline", 240) },
      sections: sectionsRaw.map((s, i) => {
        const o = obj(s);
        const slides = list(o.slides, `sections[${i}].slides`, LIMITS.slidesPerSection).map((sl, j) => {
          const so = obj(sl);
          const at = `sections[${i}].slides[${j}]`;
          const slide: DeckSlide = { layout: layout(so.layout), headline: str(so.headline, `${at}.headline`) };
          const content = contentOf(so.content, `${at}.content`);
          if (content) slide.content = content;
          return slide;
        });
        if (slides.length === 0) errors.push({ path: `sections[${i}].slides`, message: "Add at least one slide" });
        return {
          title: str(o.title, `sections[${i}].title`, LIMITS.short, true),
          note: str(o.note, `sections[${i}].note`, 240),
          divider: bool(o.divider, false),
          slides,
        };
      }),
      closing: { line: str(closing.line, "closing.line"), note: str(closing.note, "closing.note", 240) },
      minutes: num(value.minutes, "minutes"),
      speakerNotes: bool(value.speakerNotes, false),
    };
  } else {
    const contents = obj(value.contents);
    brief = {
      ...base,
      kind: "report",
      contents: {
        heading: str(contents.heading, "contents.heading"),
        tagline: str(contents.tagline, "contents.tagline", 240),
      },
      sections: sectionsRaw.map((s, i) => {
        const o = obj(s);
        const blocks = list(o.blocks, `sections[${i}].blocks`, LIMITS.blocksPerSection).map((b, j) => {
          const bo = obj(b);
          const at = `sections[${i}].blocks[${j}]`;
          const block: ReportBlockItem = { type: layout(bo.type), caption: str(bo.caption, `${at}.caption`) };
          const content = contentOf(bo.content, `${at}.content`);
          if (content) block.content = content;
          return block;
        });
        if (blocks.length === 0) errors.push({ path: `sections[${i}].blocks`, message: "Add at least one block" });
        return {
          title: str(o.title, `sections[${i}].title`, LIMITS.short, true),
          note: str(o.note, `sections[${i}].note`, 240),
          subsections: strList(o.subsections, `sections[${i}].subsections`, LIMITS.subsections),
          blocks,
        };
      }),
      references: bool(value.references, true),
      referenceList: list(value.referenceList, "referenceList", LIMITS.references)
        .map((x, k) => str(x, `referenceList[${k}]`, 240))
        .filter(Boolean),
      wordLimit: num(value.wordLimit, "wordLimit"),
      citationStyle: str(value.citationStyle, "citationStyle", 60),
    };
  }

  return errors.length ? { ok: false, errors } : { ok: true, brief };
}

export function hasContent(c: SlideContent | undefined | null): boolean {
  return !!c && !!(c.lead || c.points.length || c.items.length || c.rows.length);
}

export const emptyContent = (): SlideContent => ({ lead: "", points: [], items: [], columns: [], rows: [], source: "" });

// ---------------------------------------------------------------- derive

export const pad2 = (n: number) => String(n).padStart(2, "0");

export function slugify(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/g, "");
}

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];
}
function luminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function contrast(a: string, b: string): number {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}
export function inkFor(accent: string, ink: string): string {
  return contrast(accent, "#FFFFFF") >= contrast(accent, ink) ? "#FFFFFF" : ink;
}

export interface DeckSlideEntry {
  type: string; // cover | agenda | divider | closing | appendix | a layout id
  page: string; // "01"
  pageNum: number;
  sectionNum: string;
  sectionTitle: string;
  sectionNote: string;
  headline: string;
  content?: SlideContent;
  index: number; // position in the deck, 0-based
}

export interface Derived {
  template: TemplateEntry;
  slug: string;
  titleBefore: string;
  titleEm: string;
  titleAfter: string;
  footer: string;
  membersLine: string;
  accent: string;
  accentInk: string;
  appendixRows: { letter: string; title: string }[];
  slides: DeckSlideEntry[];
  agendaRows: { num: string; title: string; note: string; range: string }[];
  appendixPage: string;
  contentsRows: {
    num: string;
    number: number;
    title: string;
    note: string;
    subsections: { num: string; title: string }[];
  }[];
  blockNumbers: string[][]; // per section, per block: "Figure 1." | "Table 2." | ""
  totalPages: number;
}

export function splitTitle(title: string, emphasis: string) {
  const em = emphasis.trim();
  const at = em ? title.toLowerCase().indexOf(em.toLowerCase()) : -1;
  if (at < 0) return { titleBefore: title, titleEm: "", titleAfter: "" };
  return {
    titleBefore: title.slice(0, at),
    titleEm: title.slice(at, at + em.length),
    titleAfter: title.slice(at + em.length),
  };
}

export function derive(brief: Brief): Derived {
  const template = getTemplate(brief.template) ?? TEMPLATES[0];
  const accent = brief.brand.accent ?? template.defaultAccent;
  const footer =
    brief.footer ||
    [brief.cover.title, brief.people.group, brief.people.course].filter((s) => s.trim()).join(" · ");
  const appendixRows = brief.appendix.include
    ? brief.appendix.items
        .filter((x) => x.trim())
        .map((title, i) => ({ letter: String.fromCharCode(65 + i), title }))
    : [];

  const d: Derived = {
    template,
    slug: slugify(brief.project) || slugify(brief.company) || template.id,
    ...splitTitle(brief.cover.title, brief.cover.emphasis),
    footer,
    membersLine: brief.people.members.map((m) => m.name).filter(Boolean).join(" · "),
    accent,
    accentInk: inkFor(accent, template.ink),
    appendixRows,
    slides: [],
    agendaRows: [],
    appendixPage: "",
    contentsRows: [],
    blockNumbers: [],
    totalPages: 0,
  };

  if (brief.kind === "deck") {
    const slides: DeckSlideEntry[] = [];
    const push = (e: Omit<DeckSlideEntry, "page" | "pageNum" | "index">) => {
      const pageNum = slides.length + 1;
      slides.push({ ...e, pageNum, page: pad2(pageNum), index: slides.length });
    };
    const blank = { sectionNum: "", sectionTitle: "", sectionNote: "", headline: "" };
    push({ type: "cover", ...blank });
    push({ type: "agenda", ...blank });
    brief.sections.forEach((s, i) => {
      const sec = { sectionNum: pad2(i + 1), sectionTitle: s.title, sectionNote: s.note };
      const first = slides.length + 1;
      if (s.divider) push({ type: "divider", ...sec, headline: s.title });
      s.slides.forEach((sl) => push({ type: sl.layout, ...sec, headline: sl.headline, content: sl.content }));
      const last = slides.length;
      d.agendaRows.push({
        num: pad2(i + 1),
        title: s.title,
        note: s.note,
        range: first === last ? pad2(first) : `${pad2(first)}–${pad2(last)}`,
      });
    });
    push({ type: "closing", ...blank });
    if (appendixRows.length) {
      push({ type: "appendix", ...blank, sectionTitle: "Appendix", headline: "Appendix" });
      d.appendixPage = pad2(slides.length);
    }
    d.slides = slides;
    d.totalPages = slides.length;
  } else {
    let fig = 0;
    let tab = 0;
    brief.sections.forEach((s, i) => {
      d.contentsRows.push({
        num: pad2(i + 1),
        number: i + 1,
        title: s.title,
        note: s.note,
        subsections: s.subsections
          .filter((x) => x.trim())
          .map((title, j) => ({ num: `${i + 1}.${j + 1}`, title })),
      });
      d.blockNumbers.push(
        s.blocks.map((b) => {
          if (b.type === "figure") return `Figure ${++fig}.`;
          if (b.type === "table") return `Table ${++tab}.`;
          return "";
        })
      );
    });
  }
  return d;
}
