import { derive, hasContent, inkFor, type Brief, type Derived, type SlideContent } from "./brief.ts";
import type { Theme } from "./theme.ts";
import { escapeHtml, fillTemplate, type Values } from "./fill.ts";

// sources maps a path inside the template folder to its text,
// e.g. "shell.html", "styles.css", "partials/cover.html".
export type Sources = Record<string, string>;

export interface BuildOptions {
  // Preview mode: adds data-preview, drops the deck script, inlines styles.css.
  preview?: boolean;
  // Only one part of the document. Decks: a slide index (0-based).
  // Reports: "cover" | "contents" | "section:<n>" (0-based) | "references" | "appendix".
  only?: number | string;
  // Base URL for fonts/, art/ and styles.css, e.g. "https://site/template-src/ember-deck/".
  baseUrl?: string;
  // Image URLs that replace brand.logo / brand.coverImage (data:, blob: or absolute URLs).
  images?: { logo?: string | null; coverImage?: string | null };
  // Document title; defaults to the brief's title.
  title?: string;
  // A studio palette applied on top of the template's own colours.
  theme?: Theme | null;
}

// The accent and its text colour, taking a studio theme into account.
export function accentFor(brief: Brief, d: Derived, theme?: Theme | null): { accent: string; accentInk: string } {
  if (!theme) return { accent: d.accent, accentInk: d.accentInk };
  const accent = brief.brand.accent ?? theme.accent;
  return { accent, accentInk: inkFor(accent, theme.ink) };
}

export function baseValues(brief: Brief, d: Derived, opts: BuildOptions = {}): Values {
  const logo = opts.images?.logo ?? brief.brand.logo ?? "";
  const coverImage = opts.images?.coverImage ?? brief.brand.coverImage ?? "";
  const common: Values = {
    kind: brief.kind,
    project: brief.project,
    company: brief.company,
    eyebrow: brief.cover.eyebrow,
    title: brief.cover.title,
    titleBefore: d.titleBefore,
    titleEm: d.titleEm,
    titleAfter: d.titleAfter,
    subtitle: brief.cover.subtitle,
    course: brief.people.course,
    group: brief.people.group,
    date: brief.people.date,
    submittedTo: brief.people.submittedTo,
    members: brief.people.members,
    membersLine: d.membersLine,
    footer: d.footer,
    logo,
    coverImage,
    coverCredit: coverImage ? (brief.brand.coverCredit ?? "") : "",
    ...accentFor(brief, d, opts.theme),
    appendixRows: d.appendixRows,
    hasAppendix: d.appendixRows.length > 0,
  };
  if (brief.kind === "deck") {
    return {
      ...common,
      // The first key figures in the deck, shown as chips on a cover with a picture.
      coverStats: (brief.sections.flatMap((s) => s.slides).find((s) => s.layout === "stats" && s.content?.items.length)?.content?.items ?? []).slice(0, 2),
      agendaHeading: brief.agenda.heading,
      agendaTagline: brief.agenda.tagline,
      agendaRows: d.agendaRows,
      appendixPage: d.appendixPage,
      closingLine: brief.closing.line,
      closingNote: brief.closing.note,
      totalPages: d.totalPages,
    };
  }
  return {
    ...common,
    contentsHeading: brief.contents.heading,
    contentsTagline: brief.contents.tagline,
    contentsRows: d.contentsRows,
    references: brief.references,
    referenceList: brief.referenceList,
    noGroup: !brief.people.group.trim(),
    // The first key figures in the report, for a cover that shows them.
    coverStats: (brief.sections.flatMap((s) => s.blocks).find((b) => b.type === "stats" && b.content?.items.length)?.content?.items ?? []).slice(0, 3),
    noReferenceList: brief.referenceList.length === 0,
    wordLimit: brief.wordLimit ?? "",
    citationStyle: brief.citationStyle,
  };
}

// The fields a slide partial can read for its content.
export function contentValues(c: SlideContent | undefined): Values {
  const has = hasContent(c);
  return {
    hasContent: has,
    noContent: !has,
    lead: c?.lead ?? "",
    points: c?.points ?? [],
    items: c?.items ?? [],
    itemCount: c?.items.length ?? 0,
    columns: c?.columns ?? [],
    rows: (c?.rows ?? []).map((r) => ({ head: r[0] ?? "", cells: r.slice(1) })),
    source: c?.source ?? "",
  };
}

function missing(kind: "slide" | "block", type: string): string {
  const t = escapeHtml(type);
  return kind === "slide"
    ? `<section class="slide slide--missing" data-type="${t}"><p style="font:24px sans-serif;padding:80px">No partial for layout “${t}”</p></section>`
    : `<div class="block block--missing" data-type="${t}"><p>No partial for block “${t}”</p></div>`;
}

export function assemble(brief: Brief, sources: Sources, opts: BuildOptions = {}): string {
  const d = derive(brief);
  const values = baseValues(brief, d, opts);
  const part = (name: string) => sources[`partials/${name}.html`];
  const only = opts.only;

  if (brief.kind === "deck") {
    const slides = typeof only === "number" ? d.slides.filter((s) => s.index === only) : d.slides;
    return slides
      .map((s) => {
        const html = part(s.type);
        if (html === undefined) return missing("slide", s.type);
        return fillTemplate(html, { ...values, ...s, layout: s.type, ...contentValues(s.content) });
      })
      .join("\n");
  }

  const out: string[] = [];
  const want = (key: string) => only === undefined || only === key;
  if (want("cover") && part("cover")) out.push(fillTemplate(part("cover"), values));
  if (want("contents") && part("contents")) out.push(fillTemplate(part("contents"), values));
  brief.sections.forEach((s, i) => {
    if (!want(`section:${i}`)) return;
    const row = d.contentsRows[i];
    const secValues = {
      ...values,
      sectionNum: row.num,
      sectionNumber: row.number,
      sectionTitle: s.title,
      sectionNote: s.note,
      num: row.num,
      number: row.number,
      title: s.title,
      note: s.note,
      subsections: row.subsections,
    };
    const blocks = s.blocks
      .map((b, j) => {
        const html = part(b.type);
        if (html === undefined) return missing("block", b.type);
        return fillTemplate(html, {
          ...secValues,
          type: b.type,
          caption: b.caption,
          label: d.blockNumbers[i][j],
          blockIndex: j + 1,
          ...contentValues(b.content),
        });
      })
      .join("\n");
    const wrapper = part("section");
    out.push(wrapper ? fillTemplate(wrapper, secValues, { blocks }) : blocks);
  });
  if (want("references") && brief.references && part("references"))
    out.push(fillTemplate(part("references"), values));
  if (want("appendix") && d.appendixRows.length && part("appendix"))
    out.push(fillTemplate(part("appendix"), values));
  return out.join("\n");
}

export function buildDocument(brief: Brief, sources: Sources, opts: BuildOptions = {}): string {
  const d = derive(brief);
  const shell = sources["shell.html"];
  if (!shell) throw new Error("Template has no shell.html");
  const body = assemble(brief, sources, opts);
  let doc = fillTemplate(shell, baseValues(brief, d, opts), { body });

  const title = escapeHtml(opts.title ?? (brief.cover.title || d.slug));
  if (/<title>[\s\S]*?<\/title>/i.test(doc)) doc = doc.replace(/<title>[\s\S]*?<\/title>/i, `<title>${title}</title>`);
  else doc = doc.replace(/<head([^>]*)>/i, `<head$1><title>${title}</title>`);

  const footerCss =
    brief.kind === "report"
      ? `@page{@bottom-left{content:"${cssString(d.footer)}"}}@page :first{@bottom-left{content:none}@bottom-right{content:none}}`
      : "";
  const { accent, accentInk } = accentFor(brief, d, opts.theme);
  const theme = opts.theme ? `<style id="theme">${opts.theme.css.replace(/</g, "")}</style>` : "";
  const brand = `<style id="brand">:root{--accent:${accent};--accent-ink:${accentInk};}${footerCss}</style>`;
  doc = doc.replace(/<\/head>/i, `${theme}${brand}</head>`);

  if (opts.theme?.look) {
    // A shell may carry a default look; the theme's look replaces it.
    const look = escapeHtml(opts.theme.look);
    doc = /<html[^>]*\sdata-look="/i.test(doc)
      ? doc.replace(/(<html[^>]*\sdata-look=")[^"]*"/i, `$1${look}"`)
      : doc.replace(/<html([^>]*)>/i, `<html$1 data-look="${look}">`);
  }

  if (opts.baseUrl) {
    doc = doc.replace(/<head([^>]*)>/i, `<head$1><base href="${escapeHtml(opts.baseUrl)}">`);
  }
  if (opts.preview) {
    const attrs = ` data-preview${opts.only !== undefined ? ` data-only="${escapeHtml(opts.only)}"` : ""}`;
    doc = doc.replace(/<html([^>]*)>/i, `<html$1${attrs}>`);
    doc = doc.replace(/<script\b[^>]*\bsrc=["'][^"']*deck\.js["'][^>]*>\s*<\/script>/gi, "");
    const css = sources["styles.css"];
    if (css !== undefined) {
      doc = doc.replace(
        /<link\b[^>]*href=["']styles\.css["'][^>]*>/i,
        () => `<style>${css.replace(/<\/style/gi, "<\\/style")}</style>`
      );
    }
  }
  return doc;
}

// Text safe to put inside a CSS "…" string in a <style> element.
export function cssString(s: string): string {
  return s
    .replace(/[\r\n]+/g, " ")
    .replace(/\\/g, "\\\\")
    .replace(/"/g, '\\"')
    .replace(/</g, "\\3C ")
    .replace(/>/g, "\\3E ");
}

// Every file under partials/ that the registry lists, plus shell.html and styles.css.
export function sourcePaths(files: string[]): string[] {
  return files.filter((f) => f === "shell.html" || f === "styles.css" || f.startsWith("partials/"));
}
