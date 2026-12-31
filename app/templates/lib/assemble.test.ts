import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join, relative } from "node:path";
import { assemble, buildDocument } from "./assemble.ts";
import { defaultBrief, derive, type DeckBrief } from "./brief.ts";
import { TEMPLATES } from "./registry.ts";

const ROOT = join(process.cwd(), "public/template-src");

function walk(root: string, dir = root): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    if (name.startsWith(".")) return [];
    return statSync(p).isDirectory() ? walk(root, p) : [relative(root, p)];
  });
}
function sourcesOf(id: string) {
  const dir = join(ROOT, id);
  const out: Record<string, string> = {};
  for (const f of walk(dir)) if (/\.(html|css)$/.test(f)) out[f] = readFileSync(join(dir, f), "utf8");
  return out;
}

for (const t of TEMPLATES) {
  const dir = join(ROOT, t.id);
  test(`${t.id}: folder matches the registry`, { skip: !existsSync(dir) && "not built yet" }, () => {
    const found = walk(dir).filter((f) => !f.startsWith("thumbs/")).sort();
    assert.deepEqual([...t.files].sort(), found);
    for (const l of t.layouts) {
      assert.ok(existsSync(join(dir, "partials", `${l.id}.html`)), `partials/${l.id}.html`);
      assert.ok(existsSync(join(dir, "thumbs", `${l.id}.svg`)), `thumbs/${l.id}.svg`);
    }
    const css = readFileSync(join(dir, "styles.css"), "utf8");
    assert.match(css, new RegExp(`--accent:\\s*${t.defaultAccent}`, "i"), "defaultAccent equals --accent");
  });

  test(`${t.id}: assembles the default brief`, { skip: !existsSync(dir) && "not built yet" }, () => {
    const b = defaultBrief(t.id);
    b.cover.title = "Hello <b>world</b>";
    if (b.kind === "deck") b.sections[0].slides[0].headline = "A <b>bold</b> claim";
    const src = sourcesOf(t.id);
    const body = assemble(b, src);
    assert.ok(!body.includes("{{"), "no placeholders left");
    assert.ok(!body.includes("<b>bold</b>") && !body.includes("<b>world</b>"), "user text escaped");
    assert.ok(!body.includes("No partial for"), "every layout has a partial");
    if (b.kind === "deck") {
      const count = (body.match(/<section\b[^>]*class="[^"]*\bslide\b/g) ?? []).length;
      assert.equal(count, derive(b).slides.length);
    }
    const doc = buildDocument(b, src, { preview: true });
    assert.ok(doc.includes("data-preview"));
    assert.ok(!/deck\.js/.test(doc), "no script in preview");
  });
}

test("only builds one slide", () => {
  const b = defaultBrief("ember-deck") as DeckBrief;
  const src = {
    "shell.html": "<html><head></head><body>{{{body}}}</body></html>",
    "partials/cover.html": '<section class="slide">C{{page}}</section>',
    "partials/agenda.html": '<section class="slide">A{{#each agendaRows}}[{{range}}]{{/each}}</section>',
  };
  const out = assemble(b, src, { only: 1 });
  assert.equal(out, '<section class="slide">A[03–04][05–07][08–10]</section>');
});

test("report only and section wrapper", () => {
  const b = defaultBrief("notebook-report");
  const src: Record<string, string> = {
    "shell.html": "<html><head><link rel=\"stylesheet\" href=\"styles.css\"></head><body>{{{body}}}</body></html>",
    "styles.css": "body{}",
    "partials/section.html": "<section>{{num}} {{title}}{{{blocks}}}</section>",
  };
  for (const l of ["text", "table", "figure", "callout", "cards", "steps", "note"]) src[`partials/${l}.html`] = `<i>{{label}}</i>`;
  const out = assemble(b, src, { only: "section:1" });
  assert.match(out, /^<section>02 Analysis/);
  const doc = buildDocument(b, src, { preview: true, baseUrl: "https://x/" });
  assert.match(doc, /<base href="https:\/\/x\/">/);
  assert.match(doc, /<style>body\{\}<\/style>/);
  assert.match(doc, /<style id="brand">/);
});
