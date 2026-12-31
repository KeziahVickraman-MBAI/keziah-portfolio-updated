// A report made from a deck: every section becomes a section, every slide a block of the
// same type with the slide's content, and the deck's sources become the references.
// Nothing is looked up or rewritten here, so the report says exactly what the deck says.
import { LIMITS, type DeckBrief, type DeckSection, type ReportBrief, type ReportSection } from "./brief.ts";
import { getTemplate } from "./registry.ts";

export const REPORT_TEMPLATE = "brand-report";

// The studio ends its decks with a section of this name that lists the sources.
const isSources = (s: DeckSection) => s.title.trim().toLowerCase() === "sources";

export function reportFromDeck(deck: DeckBrief): ReportBrief {
  const types = getTemplate(REPORT_TEMPLATE)!.layouts.map((l) => l.id);
  const body = deck.sections.filter((s) => !isSources(s));
  const referenceList = deck.sections
    .filter(isSources)
    .flatMap((s) => s.slides.flatMap((sl) => sl.content?.points ?? []))
    .slice(0, LIMITS.references);

  const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
  const sections: ReportSection[] = body.map((s) => {
    // A headline that only repeats the section's title or note is not printed a second time.
    const heading = (h: string) => (same(h, s.title) || same(h, s.note) ? "" : h);
    return {
      title: s.title,
      note: s.note,
      // The contents page lists what each section covers.
      subsections: s.slides
        .map((sl) => heading(sl.headline))
        .filter(Boolean)
        .slice(0, LIMITS.subsections),
      blocks: s.slides.slice(0, LIMITS.blocksPerSection).map((sl) => ({
        type: types.includes(sl.layout) ? sl.layout : "list",
        caption: heading(sl.headline),
        ...(sl.content ? { content: structuredClone(sl.content) } : {}),
      })),
    };
  });
  if (!sections.length) sections.push({ title: deck.cover.title || "Overview", note: "", subsections: [], blocks: [{ type: types[0], caption: "" }] });

  // The line under "Contents" is dropped when the cover or a section already says it.
  const said = [deck.cover.subtitle, ...sections.map((s) => s.note)].map((t) => t.trim().toLowerCase());
  const repeated = (t: string) => said.includes(t.trim().toLowerCase());

  return {
    schemaVersion: 2,
    kind: "report",
    template: REPORT_TEMPLATE,
    project: deck.project,
    company: deck.company,
    cover: { ...deck.cover },
    people: { ...deck.people, members: deck.people.members.map((m) => ({ ...m })) },
    footer: deck.footer,
    appendix: { include: deck.appendix.include, items: [...deck.appendix.items] },
    brand: { ...deck.brand },
    build: { ...deck.build, outputs: deck.build.outputs.filter((o) => o === "web" || o === "pdf") },
    contents: { heading: deck.agenda.heading || "Contents", tagline: repeated(deck.agenda.tagline) ? "" : deck.agenda.tagline },
    sections,
    references: referenceList.length > 0,
    referenceList,
    wordLimit: null,
    citationStyle: "",
  };
}
