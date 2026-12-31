import { test } from "node:test";
import assert from "node:assert/strict";
import { applySeed, clip, emptySeed, normaliseHex } from "./seed.ts";
import { validateBrief } from "./brief.ts";
import { TEMPLATES } from "./registry.ts";
import { PAST_WORK } from "./past-work.ts";

test("normaliseHex", () => {
  assert.equal(normaliseHex("#abc"), "#AABBCC");
  assert.equal(normaliseHex("ff6100"), "#FF6100");
  assert.equal(normaliseHex("red"), null);
  assert.equal(normaliseHex(null), null);
});

test("clip cuts at a word", () => {
  assert.equal(clip("one two three four five", 12), "one two…");
  assert.equal(clip("  short  ", 20), "short");
});

test("applySeed fills the brief from the generator", () => {
  const seed = {
    ...emptySeed(),
    company: "Acme Tea",
    title: "Growing Acme Tea in Singapore",
    summary: "A tea chain. ".repeat(40),
    course: "OPIM639",
    people: "Ann Lee, Bo Tan · Cy Ong",
    accent: "#b8322b",
    hasLogo: true,
    sources: [{ url: "https://acme.example", title: "Acme", note: "Tea shop" }],
  };
  for (const t of TEMPLATES) {
    const b = applySeed(t.id, seed, new Date("2027-03-05"));
    assert.equal(b.company, "Acme Tea");
    assert.equal(b.project, "growing-acme-tea-in-singapore");
    assert.equal(b.cover.emphasis, "Acme Tea");
    assert.ok(b.cover.subtitle.length <= 200);
    assert.deepEqual(b.people.members.map((m) => m.name), ["Ann Lee", "Bo Tan", "Cy Ong"]);
    assert.equal(b.people.date, "March 2027");
    assert.equal(b.brand.accent, "#B8322B");
    assert.equal(b.brand.logo, "assets/logo.png");
    assert.match(b.build.sources, /acme\.example/);
    assert.ok(validateBrief(JSON.parse(JSON.stringify(b))).ok, t.id);
  }
});

test("applySeed with nothing keeps a valid brief", () => {
  const b = applySeed("ember-deck", emptySeed());
  assert.ok(b.cover.title.length > 0);
  assert.ok(validateBrief(JSON.parse(JSON.stringify(b))).ok);
});

test("every template made from my work has past work", () => {
  // The brand deck and its report are the studio's own, not my projects.
  for (const t of TEMPLATES.filter((x) => !x.id.startsWith("brand-"))) assert.ok(PAST_WORK.find((p) => p.template === t.id), t.id);
});
