import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { THEMEABLE, buildTheme, themeVars } from "./theme.ts";
import { buildPalette } from "./palette.ts";
import { briefFor, newCustomId, validateCustom } from "./custom.ts";
import { buildDocument } from "./assemble.ts";
import { validateBrief, contrast } from "./brief.ts";
import { TEMPLATES } from "./registry.ts";

const ROOT = join(process.cwd(), "public/template-src");
const pal = buildPalette(["#00B14F"], "brand", "Grab");

test("every deck can be themed, with variables that exist", () => {
  for (const t of TEMPLATES.filter((x) => x.kind === "deck")) {
    assert.ok(THEMEABLE.includes(t.id), t.id);
    const css = readFileSync(join(ROOT, t.id, "styles.css"), "utf8");
    const root = css.slice(css.indexOf(":root"), css.indexOf("}", css.indexOf(":root")));
    for (const v of Object.keys(themeVars(t.id, pal))) assert.ok(root.includes(`${v}:`), `${t.id} ${v}`);
  }
});

test("themed text stays readable", () => {
  for (const seed of [["#00B14F"], ["#FFE600"], ["#7B2CBF", "#FF8800"]]) {
    const p = buildPalette(seed, "brand", "x");
    const tea = themeVars("teahouse-deck", p);
    assert.ok(contrast(tea["--ink"], p.paper) >= 7);
    const tide = themeVars("tidepool-deck", p);
    assert.ok(contrast(tide["--accent-2"], p.paper) >= 4.5);
  }
});

test("custom templates validate and build", () => {
  const c = validateCustom({
    id: newCustomId(1700000000000),
    name: "Grab deck",
    base: "tidepool-deck",
    company: "Grab",
    summary: "Superapp",
    website: "https://www.grab.com",
    sourceUrl: "",
    harmony: "brand",
    palette: pal,
    logo: "data:image/png;base64,AAAA",
    created: "2027-01-01T00:00:00.000Z",
  });
  assert.ok(c);
  assert.equal(validateCustom({ ...c, base: "notebook-report" }), null);
  assert.equal(validateCustom({ ...c, palette: { ...pal, ink: "red" } }), null);
  assert.equal(validateCustom({ ...c, logo: "javascript:alert(1)" })?.logo, null);
  const b = briefFor(c!);
  assert.ok(validateBrief(JSON.parse(JSON.stringify(b))).ok);
  assert.equal(b.company, "Grab");
  const src: Record<string, string> = { "shell.html": "<html><head></head><body>{{{body}}}</body></html>" };
  const doc = buildDocument(b, src, { theme: buildTheme(c!.base, c!.palette) });
  assert.match(doc, /<style id="theme">:root\{--bg:/);
  assert.ok(doc.indexOf('id="theme"') < doc.indexOf('id="brand"'));
  assert.match(doc, new RegExp(`--accent:${pal.primary}`));
});
