import { test } from "node:test";
import assert from "node:assert/strict";
import { buildKickoff } from "./prompt.ts";
import { defaultBrief } from "./brief.ts";
import { buildZipFiles } from "./zip.ts";

test("deck kickoff", () => {
  const b = defaultBrief("ember-deck");
  b.build.outputs = ["web", "pdf", "pptx"];
  const p = buildKickoff(b);
  assert.match(p, /Finish the deck/);
  assert.ok(p.includes(b.cover.title));
  for (const s of b.sections) assert.ok(p.includes(s.title));
  assert.match(p, /PowerPoint/);
  assert.match(p, /15 minutes/);
  assert.match(p, /1280 × 720/);
  assert.ok(!/undefined|null/.test(p));
  assert.ok(!/^\s*-\s*$/m.test(p), "no empty bullet");
  assert.match(p, /Ask me for it before you write content/);
});

test("report kickoff", () => {
  const b = defaultBrief("notebook-report");
  b.build.outputs = ["web", "docx"];
  b.build.sources = "Interview notes and the annual report";
  const p = buildKickoff(b);
  assert.match(p, /Finish the report/);
  assert.match(p, /Word limit: 3000 words/);
  assert.match(p, /Citation style: APA 7/);
  assert.match(p, /Word file/);
  assert.ok(!/PDF exported/.test(p));
  assert.match(p, /Interview notes/);
  assert.match(p, /word count/);
  assert.ok(!/undefined|null/.test(p));
});

test("empty optional fields leave no lines", () => {
  const b = defaultBrief("ember-deck");
  b.people = { course: "", group: "", members: [], submittedTo: "", date: "" };
  const p = buildKickoff(b);
  assert.ok(!/For:|By:/.test(p));
  assert.ok(!/Audience:|Purpose:|Tone:/.test(p));
});

test("zip file list", () => {
  const b = defaultBrief("ember-deck");
  b.project = "Test Run";
  b.brand.logo = "assets/logo.png";
  const enc = new TextEncoder();
  const fetched = {
    "shell.html": enc.encode("<html><head></head><body>{{{body}}}</body></html>"),
    "styles.css": enc.encode(":root{}"),
    "deck.js": enc.encode(""),
    "fonts/a.woff2": new Uint8Array([1]),
    "partials/cover.html": enc.encode('<section class="slide">{{title}}{{#if logo}}<img src="{{logo}}">{{/if}}</section>'),
  };
  const files = buildZipFiles(b, fetched, { claude: "c", readme: "r" }, [{ path: "assets/logo.png", bytes: new Uint8Array([2]) }], "k");
  assert.deepEqual(Object.keys(files).sort(), [
    "test-run/CLAUDE.md",
    "test-run/KICKOFF.md",
    "test-run/README.md",
    "test-run/assets/logo.png",
    "test-run/brief.json",
    "test-run/deck.js",
    "test-run/fonts/a.woff2",
    "test-run/index.html",
    "test-run/styles.css",
  ]);
  const html = new TextDecoder().decode(files["test-run/index.html"]);
  assert.ok(!html.includes("{{"));
  assert.match(html, /<img src="assets\/logo.png">/);
});
