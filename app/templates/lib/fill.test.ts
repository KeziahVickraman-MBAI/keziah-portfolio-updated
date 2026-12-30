import { test } from "node:test";
import assert from "node:assert/strict";
import { escapeHtml, fillTemplate } from "./fill.ts";

test("values are escaped", () => {
  assert.equal(fillTemplate("<h1>{{title}}</h1>", { title: "<script>x</script>" }), "<h1>&lt;script&gt;x&lt;/script&gt;</h1>");
  assert.equal(escapeHtml(`a&b"'`), "a&amp;b&quot;&#39;");
});

test("unknown names render empty", () => {
  assert.equal(fillTemplate("[{{nope}}]", {}), "[]");
});

test("each repeats, with this and @index", () => {
  assert.equal(fillTemplate("{{#each xs}}<{{@index}}:{{this}}>{{/each}}", { xs: ["a", "b"] }), "<1:a><2:b>");
  assert.equal(fillTemplate("{{#each xs}}{{name}};{{/each}}", { xs: [{ name: "A" }, { name: "B" }] }), "A;B;");
});

test("if drops empty strings, empty arrays and false", () => {
  const t = "{{#if v}}Y{{/if}}";
  assert.equal(fillTemplate(t, { v: "" }), "");
  assert.equal(fillTemplate(t, { v: "  " }), "");
  assert.equal(fillTemplate(t, { v: [] }), "");
  assert.equal(fillTemplate(t, { v: false }), "");
  assert.equal(fillTemplate(t, { v: "x" }), "Y");
  assert.equal(fillTemplate(t, { v: [1] }), "Y");
  assert.equal(fillTemplate(t, { v: true }), "Y");
});

test("nested each and if, with outer lookup", () => {
  const t = "{{#each rows}}{{num}}[{{#each subs}}{{num}}-{{label}}{{#if note}}!{{/if}},{{/each}}]{{/each}}";
  const out = fillTemplate(t, {
    label: "L",
    rows: [
      { num: "1", subs: [{ num: "1.1", note: "x" }, { num: "1.2" }] },
      { num: "2", subs: [] },
    ],
  });
  assert.equal(out, "1[1.1-L!,1.2-L,]2[]");
});

test("raw only for names passed in raw", () => {
  assert.equal(fillTemplate("{{{body}}}|{{{other}}}", { other: "<b>" }, { body: "<p>ok</p>" }), "<p>ok</p>|");
});
