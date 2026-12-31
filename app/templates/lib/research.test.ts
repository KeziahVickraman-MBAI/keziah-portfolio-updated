import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  deckFromResearch,
  entityIdsIn,
  factsFrom,
  formatAmount,
  offeringsFrom,
  sentences,
  splitSections,
  timelineFrom,
  type Claims,
  type Research,
} from "./research.ts";
import { derive, validateBrief } from "./brief.ts";
import { buildDocument, type Sources } from "./assemble.ts";
import { getTemplate } from "./registry.ts";
import { buildTheme } from "./theme.ts";
import { buildPalette } from "./palette.ts";
import { validateCustom, briefFor, newCustomId } from "./custom.ts";

const ent = (id: string) => ({ mainsnak: { datavalue: { value: { id } } } });
const claims: Claims = {
  P571: [{ mainsnak: { datavalue: { value: { time: "+2012-06-00T00:00:00Z" } } } }],
  P159: [ent("Q334")],
  P17: [ent("Q334")],
  P452: [ent("Q1"), ent("Q2")],
  P169: [
    { ...ent("Q10"), qualifiers: { P582: [{ datavalue: { value: { time: "+2015-01-01T00:00:00Z" } } }] } },
    ent("Q11"),
  ],
  P2139: [
    { mainsnak: { datavalue: { value: { amount: "+1433000000", unit: "http://www.wikidata.org/entity/Q4917" } } }, qualifiers: { P585: [{ datavalue: { value: { time: "+2022-00-00T00:00:00Z" } } }] } },
    { mainsnak: { datavalue: { value: { amount: "+2359000000", unit: "http://www.wikidata.org/entity/Q4917" } } }, qualifiers: { P585: [{ datavalue: { value: { time: "+2023-00-00T00:00:00Z" } } }] } },
    { mainsnak: { datavalue: { value: { amount: "+1", unit: "1" } } }, rank: "deprecated" },
  ],
  P1128: [{ mainsnak: { datavalue: { value: { amount: "+11934", unit: "1" } } } }],
  P154: [{ mainsnak: { datavalue: { value: "Grab Logo.svg" } } }],
};
const labels = { Q334: "Singapore", Q1: "transport", Q2: "food delivery", Q10: "Old Boss", Q11: "Anthony Tan", Q4917: "United States dollar" };

test("amounts are short and carry their currency", () => {
  assert.equal(formatAmount(2359000000, "United States dollar"), "US$2.36B");
  assert.equal(formatAmount(-434000000, "Singapore dollar"), "−S$434M");
  assert.equal(formatAmount(11934), "11,934");
  assert.equal(formatAmount(5.2e12, "Japanese yen"), "¥5.2T");
});

test("Wikidata claims become facts: current, latest, labelled", () => {
  assert.deepEqual(entityIdsIn(claims).sort(), ["Q1", "Q11", "Q2", "Q334", "Q4917"]);
  const f = factsFrom(claims, labels);
  const get = (l: string) => [...f.facts, ...f.numbers].find((x) => x.label === l);
  assert.equal(get("Founded")?.value, "2012");
  assert.equal(get("Headquarters")?.value, "Singapore");
  assert.equal(get("Industry")?.value, "Transport, Food delivery");
  assert.equal(get("Chief executive")?.value, "Anthony Tan");
  assert.deepEqual(get("Revenue"), { label: "Revenue", value: "US$2.36B", note: "2023" });
  assert.equal(get("Employees")?.value, "11,934");
  assert.equal(f.logoFile, "Grab Logo.svg");
});

const extract = `Acme Ltd. is a company. It makes things.

== History ==
Acme was founded in 2010 by two engineers in a small garage in Singapore.
In June 2012, the company launched its first product for small shops across the region.
In 2012, something else also happened that should not replace the first entry at all.
By 2018, Acme had expanded into six countries and opened a regional headquarters.
In 2019, Acme opened 2,317 new outlets across the region in a single year.

=== Recent years ===
In 2021, the company listed on the stock exchange after merging with a holding firm.

== Products ==
=== Acme Pay ===
A payments service for merchants. It has more.
=== Acme Ride ===
A ride service. Second sentence.

== References ==
Something from 1999 that is a reference and should never be used in a timeline.`;

test("an article splits into sections, sentences, a timeline and offerings", () => {
  const s = splitSections(extract);
  assert.deepEqual(s.map((x) => x.title), ["", "History", "Recent years", "Products", "Acme Pay", "Acme Ride", "References"]);
  assert.equal(s[2].parent, "History");
  assert.equal(sentences("Acme Inc. is big. It grew.").length, 2);
  const t = timelineFrom(s);
  assert.deepEqual(t.map((x) => x.year), ["2010", "2012", "2018", "2019", "2021"]);
  assert.match(t[3].text, /^Acme opened 2,317 new outlets/);
  assert.match(t[1].text, /^The company launched its first product/);
  assert.deepEqual(offeringsFrom(s, []), [
    { title: "Acme Pay", text: "A payments service for merchants." },
    { title: "Acme Ride", text: "A ride service." },
  ]);
  assert.equal(timelineFrom(s, 3).length, 3);
});

const research = (): Research => {
  const s = splitSections(extract);
  const f = factsFrom(claims, labels);
  return {
    name: "Acme <b>",
    description: "singaporean company",
    summary: "Acme Ltd. is a company. It makes things.",
    wikiUrl: "https://en.wikipedia.org/wiki/Acme",
    wikidataUrl: "https://www.wikidata.org/wiki/Q1",
    website: "https://acme.example/",
    themeColor: "",
    logo: "",
    logoSource: "",
    facts: f.facts,
    numbers: f.numbers,
    timeline: timelineFrom(s),
    offerings: offeringsFrom(s, []),
    sources: [{ title: "Wikipedia: Acme", url: "https://en.wikipedia.org/wiki/Acme" }],
    others: [],
  };
};

function sourcesOf(id: string): Sources {
  const dir = join(process.cwd(), "public/template-src", id);
  const out: Sources = {};
  for (const f of getTemplate(id)!.files) if (/^(shell\.html|styles\.css|partials\/)/.test(f)) out[f] = readFileSync(join(dir, f), "utf8");
  return out;
}

test("research becomes a valid deck whose slides carry the findings", () => {
  const deck = deckFromResearch(research(), new Date("2026-12-31"));
  const v = validateBrief(deck);
  assert.ok(v.ok, JSON.stringify(v));
  assert.deepEqual(v.ok && v.brief, deck);
  assert.deepEqual(deck.sections.map((s) => s.slides.map((x) => x.layout)), [["facts", "stats"], ["timeline"], ["cards"], ["list"]]);
  const html = buildDocument(deck, sourcesOf("brand-deck"), { theme: buildTheme("brand-deck", buildPalette(["#00B14F"], "brand", "x"), "bold") });
  for (const want of ["US$2.36B", "Anthony Tan", "Acme Pay", "2018", "Source: Wikipedia", "Acme &lt;b&gt;", "--cover-bg:"]) assert.ok(html.includes(want), want);
  assert.ok(!html.includes("Acme <b>"), "names are escaped");
  assert.ok(!html.includes("Nothing on this slide yet"));
  assert.equal(derive(deck).slides.length, 10);
});

test("a company with nothing found still gives a deck, and empty slides say so", () => {
  const bare = { ...research(), facts: [], numbers: [], timeline: [], offerings: [], summary: "", sources: [] };
  const deck = deckFromResearch(bare);
  assert.ok(validateBrief(deck).ok);
  assert.equal(deck.sections.length, 1);
  assert.ok(buildDocument(deck, sourcesOf("brand-deck")).includes("Nothing on this slide yet"));
});

test("a saved template keeps its deck and look; old ones still load", () => {
  const pal = buildPalette(["#00B14F"], "brand", "x");
  const base = { id: newCustomId(1), name: "A", company: "Acme", summary: "", website: "", sourceUrl: "", harmony: "brand", palette: pal, logo: null, created: "" };
  const c = validateCustom({ ...base, base: "brand-deck", look: "editorial", brief: deckFromResearch(research()) });
  assert.ok(c);
  assert.equal(c.look, "editorial");
  const b = briefFor(c);
  assert.equal(b.kind === "deck" && b.sections[0].slides[0].content?.items[0].label, "Founded");
  const old = validateCustom({ ...base, base: "tidepool-deck" });
  assert.ok(old && old.look === "clean" && old.brief === null);
  assert.equal(validateCustom({ ...base, base: "brand-deck", brief: { template: "tidepool-deck" } })?.brief, null);
});

import { cleanWikitext, figure, infoboxFacts, infoboxFrom, mergeFacts } from "./research.ts";

const wikitext = `{{Short description|x}}
{{Infobox company
| name = Grab Holdings
| industry = {{ubl
   |[[Technology company|Technology]]
   |[[Transportation]]
   |[[Food service]]
   |[[E-commerce]]
   }}
| founded = {{Start date and age|df=yes|2012|6}} (as MyTeksi) in [[Kuala Lumpur, Malaysia]]
| founder = {{ubl|[[Anthony Tan (businessman)|Anthony Tan]]|[[Tan Hooi Ling]]}}
| traded_as = {{NASDAQ|GRAB}} (Class A)
| key_people = Terence Pang ([[Chief Operating Officer|COO]])<br />David Chen (CPO)
| services = {{hlist| [[Food delivery]] | [[Insurance]]| ride-hailing }}
| revenue = {{increase}} {{USD|2.80 billion}} (FY2024)<ref name=a>{{cite web|title=x|url=http://x}}</ref>
| net_income = {{increase}} SGD\${{FXConvert|SGP|8.19|b}} (2022)<ref name=AR2022 />
| operating_income = {{increase}} {{USD|−168 million}} (FY2024)
| num_employees = {{circa|36,000}} (2022)
| website = {{URL|grab.com}}
}}
'''Grab''' is a company.`;

test("an infobox is read into clean facts and figures", () => {
  assert.equal(cleanWikitext("[[A|b]] and ''c''<ref>x</ref> {{nowrap|d e}}"), "b and c d e");
  const box = infoboxFrom(wikitext);
  assert.equal(box.industry, "Technology, Transportation, Food service, E-commerce");
  assert.equal(box.founder, "Anthony Tan, Tan Hooi Ling");
  assert.equal(box["key people"], "Terence Pang (COO), David Chen (CPO)");
  assert.equal(box.website, "grab.com");
  assert.deepEqual(figure(box.revenue), { value: "US$2.8B", note: "2024" });
  assert.deepEqual(figure(box["net income"]), { value: "S$8.19B", note: "2022" });
  assert.deepEqual(figure(box["operating income"]), { value: "−US$168M", note: "2024" });
  assert.deepEqual(figure("7,819 full-time (December 31, 2025)"), { value: "7,819", note: "2025" });
  const f = infoboxFacts(box);
  const get = (l: string) => [...f.facts, ...f.numbers].find((x) => x.label === l)?.value;
  assert.equal(get("Founded"), "2012");
  assert.equal(get("Industry"), "Technology, Transportation, Food service and 1 more");
  assert.equal(get("Listed on"), "Nasdaq: GRAB (Class A)");
  assert.equal(get("Employees"), "c. 36,000");
  assert.deepEqual(f.offerings, ["Food delivery", "Insurance", "Ride-hailing"]);
  assert.equal(cleanWikitext("{{plainlist|\n* {{wd-chairperson}}\n* {{wd-ceo}}\n}}"), "");
  assert.deepEqual(infoboxFrom("no box here"), {});
});

test("infobox and Wikidata merge: no repeats, later figure wins", () => {
  const m = mergeFacts(infoboxFacts(infoboxFrom(wikitext)), factsFrom(claims, labels));
  assert.deepEqual(m.facts.map((f) => f.label), ["Founded", "Headquarters", "Industry", "Key people", "Founders", "Listed on"]);
  assert.equal(m.numbers.find((f) => f.label === "Revenue")?.value, "US$2.8B");
  assert.equal(m.numbers.filter((f) => f.label === "Employees").length, 1);
});

// ---------------------------------------------------------------- the report made from a deck

import { REPORT_TEMPLATE, reportFromDeck } from "./report-from-deck.ts";
import { reportFor, reportThemeOf } from "./custom.ts";
import { LIMITS, type DeckBrief } from "./brief.ts";
import { themeVars } from "./theme.ts";

test("a deck becomes a report that says the same things", () => {
  const deck = deckFromResearch(research(), new Date("2026-12-31"));
  const report = reportFromDeck(deck);
  const v = validateBrief(report);
  assert.ok(v.ok, JSON.stringify(v));
  assert.deepEqual(v.ok && v.brief, report);
  // The sources section becomes the reference list, not a section.
  assert.deepEqual(report.sections.map((s) => s.title), ["Who they are", "How they got here", "What they do"]);
  assert.deepEqual(report.sections.map((s) => s.blocks.map((b) => b.type)), [["facts", "stats"], ["timeline"], ["cards"]]);
  assert.deepEqual(report.referenceList, ["Wikipedia: Acme: https://en.wikipedia.org/wiki/Acme"]);
  assert.equal(report.references, true);
  assert.deepEqual(report.sections[0].blocks[0].content, deck.sections[0].slides[0].content);
  assert.equal(report.cover.title, deck.cover.title);

  const html = buildDocument(report, sourcesOf(REPORT_TEMPLATE), { theme: buildTheme(REPORT_TEMPLATE, buildPalette(["#00B14F"], "brand", "x"), "bold") });
  for (const want of ["US$2.36B", "Anthony Tan", "Acme Pay", "2018", "Source: Wikipedia", "Acme &lt;b&gt;", "--bg:", 'data-look="bold"', 'class="cover-stats"', 'class="refs"', "en.wikipedia.org/wiki/Acme"])
    assert.ok(html.includes(want), want);
  for (const not of ["Acme <b>", "Nothing in this part yet", "No references listed", "Replace this text", "Author, A. A.", "goes here"])
    assert.ok(!html.includes(not), not);
});

test("the largest deck still gives a valid report", () => {
  const deck = deckFromResearch(research());
  const content = {
    lead: "L".repeat(LIMITS.lead),
    points: Array.from({ length: LIMITS.points }, (_, i) => `Point ${i}`),
    items: Array.from({ length: LIMITS.items }, (_, i) => ({ label: `${i}`, title: `Item ${i}`, text: "T".repeat(LIMITS.itemText) })),
    columns: ["", "A", "B", "C", "D"],
    rows: Array.from({ length: LIMITS.rows }, (_, i) => [`Row ${i}`, "1", "2", "3", "4"]),
    source: "Source: test",
  };
  const big: DeckBrief = {
    ...deck,
    sections: Array.from({ length: LIMITS.sections }, (_, i) => ({
      title: `Section ${i}`,
      note: "",
      divider: true,
      slides: Array.from({ length: LIMITS.slidesPerSection }, (_, j) => ({ layout: ["facts", "stats", "timeline", "cards", "table", "list"][j % 6], headline: `Slide ${j}`, content })),
    })),
  };
  assert.ok(validateBrief(big).ok);
  const report = reportFromDeck(big);
  const v = validateBrief(JSON.parse(JSON.stringify(report)));
  assert.ok(v.ok, JSON.stringify(v));
  assert.deepEqual(v.ok && v.brief, report);
  assert.equal(report.sections[0].blocks.length, LIMITS.slidesPerSection);
  assert.deepEqual(report.sections[0].blocks[4].content?.columns, ["", "A", "B", "C", "D"]);
  assert.equal(report.references, false);
});

test("a deck with nothing in it gives a report that says so", () => {
  const bare = { ...research(), facts: [], numbers: [], timeline: [], offerings: [], summary: "", sources: [] };
  const report = reportFromDeck(deckFromResearch(bare));
  assert.ok(validateBrief(report).ok);
  const html = buildDocument(report, sourcesOf(REPORT_TEMPLATE));
  assert.ok(html.includes("Nothing in this part yet"));
  assert.ok(!html.includes("References"), "no references page and no contents row");
});

test("a saved deck opens as a report with the same palette and look", () => {
  const pal = buildPalette(["#00B14F"], "brand", "x");
  const c = validateCustom({
    id: newCustomId(1), name: "A", company: "Acme", summary: "", website: "", sourceUrl: "", harmony: "brand", palette: pal,
    logo: "data:image/png;base64,AAAA", created: "", base: "brand-deck", look: "editorial", brief: deckFromResearch(research()),
  });
  assert.ok(c);
  const r = reportFor(c);
  assert.equal(r.template, REPORT_TEMPLATE);
  assert.equal(r.brand.logo, "assets/logo.png");
  assert.equal(r.sections[0].blocks[0].content?.items[0].label, "Founded");
  assert.equal(reportThemeOf(c).look, "editorial");
  assert.match(buildDocument(r, sourcesOf(REPORT_TEMPLATE), { theme: reportThemeOf(c) }), /<html[^>]* data-look="editorial"/);
  // An edited deck wins over the saved one.
  const edited = structuredClone(c.brief!);
  edited.sections[0].title = "Edited";
  assert.equal(reportFor(c, edited).sections[0].title, "Edited");
  // Every variable the theme sets exists in the report's stylesheet.
  const css = readFileSync(join(process.cwd(), "public/template-src", REPORT_TEMPLATE, "styles.css"), "utf8");
  const root = css.slice(css.indexOf(":root"), css.indexOf("}", css.indexOf(":root")));
  for (const look of ["clean", "bold", "editorial"] as const)
    for (const k of Object.keys(themeVars(REPORT_TEMPLATE, pal, look))) assert.ok(root.includes(`${k}:`), k);
});

test("the brand deck takes its look from the theme, once", () => {
  const pal = buildPalette(["#00B14F"], "brand", "Acme");
  const src = sourcesOf("brand-deck");
  const deck = deckFromResearch(research());
  // Without a theme the shell's default look applies.
  assert.match(buildDocument(deck, src), /<html[^>]* data-look="clean"/);
  for (const look of ["clean", "bold", "editorial"] as const) {
    const doc = buildDocument(deck, src, { theme: buildTheme("brand-deck", pal, look) });
    assert.equal(doc.match(/<html[^>]*>/)![0].match(/data-look=/g)!.length, 1);
    assert.match(doc, new RegExp(`<html[^>]* data-look="${look}"`));
    // Every look has its own rules in the stylesheet.
    assert.ok(src["styles.css"].includes(`[data-look="${look}"] .slide--cover`), look);
  }
});
