import { test } from "node:test";
import assert from "node:assert/strict";
import { defaultBrief, derive, inkFor, slugify, splitTitle, validateBrief, type DeckBrief, type ReportBrief } from "./brief.ts";
import { TEMPLATES } from "./registry.ts";

test("title splitting", () => {
  assert.deepEqual(splitTitle("Banking on good data", "good data"), { titleBefore: "Banking on ", titleEm: "good data", titleAfter: "" });
  assert.deepEqual(splitTitle("Banking on good data", "GOOD"), { titleBefore: "Banking on ", titleEm: "good", titleAfter: " data" });
  assert.deepEqual(splitTitle("Banking", "nope"), { titleBefore: "Banking", titleEm: "", titleAfter: "" });
});

test("slug", () => {
  assert.equal(slugify("Chagee Growth!"), "chagee-growth");
  assert.equal(slugify("  --Ça va  "), "ca-va");
});

test("accent ink", () => {
  assert.equal(inkFor("#24406B", "#0E1116"), "#FFFFFF");
  assert.equal(inkFor("#F2C14E", "#1F3347"), "#1F3347");
});

test("deck pages and agenda ranges", () => {
  const b = defaultBrief("ember-deck") as DeckBrief;
  b.sections = [
    { title: "A", note: "", divider: false, slides: [{ layout: "cards", headline: "x" }] },
    { title: "B", note: "", divider: true, slides: [{ layout: "split", headline: "y" }, { layout: "table", headline: "z" }] },
  ];
  b.appendix = { include: true, items: ["One", "Two"] };
  const d = derive(b);
  assert.deepEqual(d.slides.map((s) => s.type), ["cover", "agenda", "cards", "divider", "split", "table", "closing", "appendix"]);
  assert.deepEqual(d.agendaRows.map((r) => r.range), ["03", "04–06"]);
  assert.equal(d.appendixPage, "08");
  assert.deepEqual(d.appendixRows, [{ letter: "A", title: "One" }, { letter: "B", title: "Two" }]);
});

test("report numbering", () => {
  const b = defaultBrief("notebook-report") as ReportBrief;
  b.sections = [
    { title: "A", note: "", subsections: ["x", "y"], blocks: [{ type: "figure", caption: "" }, { type: "table", caption: "" }] },
    { title: "B", note: "", subsections: [], blocks: [{ type: "figure", caption: "" }, { type: "text", caption: "" }] },
  ];
  const d = derive(b);
  assert.deepEqual(d.contentsRows[0].subsections.map((s) => s.num), ["1.1", "1.2"]);
  assert.deepEqual(d.blockNumbers, [["Figure 1.", "Table 1."], ["Figure 2.", ""]]);
});

test("default footer leaves out empty parts", () => {
  const b = defaultBrief("ember-deck");
  b.people.group = "";
  assert.equal(derive(b).footer, `${b.cover.title} · ${b.people.course}`);
});

test("validate accepts every default brief", () => {
  for (const t of TEMPLATES) {
    const r = validateBrief(JSON.parse(JSON.stringify(defaultBrief(t.id))));
    assert.ok(r.ok, `${t.id}: ${!r.ok && JSON.stringify(r.errors)}`);
  }
});

test("validate rejects bad input", () => {
  const b = defaultBrief("ember-deck") as DeckBrief;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const bad = (patch: (x: any) => void) => {
    const x = JSON.parse(JSON.stringify(b));
    patch(x);
    return validateBrief(x);
  };
  assert.equal(bad((x) => (x.brand.accent = "red")).ok, false);
  assert.equal(bad((x) => (x.cover.title = "")).ok, false);
  assert.equal(bad((x) => (x.sections = Array(10).fill(x.sections[0]))).ok, false);
  assert.equal(bad((x) => (x.kind = "report")).ok, false);
  assert.equal(bad((x) => (x.template = "nope")).ok, false);
});

test("validate repairs layouts and drops unknown keys", () => {
  const x = JSON.parse(JSON.stringify(defaultBrief("ember-deck")));
  x.sections[0].slides[0].layout = "hologram";
  x.surprise = 1;
  const r = validateBrief(x);
  assert.ok(r.ok);
  if (r.ok) {
    assert.equal((r.brief as DeckBrief).sections[0].slides[0].layout, "cards");
    assert.equal("surprise" in r.brief, false);
  }
});
