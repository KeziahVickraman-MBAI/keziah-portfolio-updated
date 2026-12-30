import { test } from "node:test";
import assert from "node:assert/strict";
import { brandColors, buildPalette, dominantColors, hexToOklch, oklchToHex, type Harmony } from "./palette.ts";
import { contrast } from "./brief.ts";

test("oklch round trip", () => {
  for (const hex of ["#FF6100", "#24406B", "#00B14F", "#FFFFFF", "#000000", "#E2685A"]) {
    assert.equal(oklchToHex(hexToOklch(hex)), hex);
  }
});

test("dominant colours from pixels", () => {
  const px: number[] = [];
  for (let i = 0; i < 700; i++) px.push(0, 177, 79, 255); // green
  for (let i = 0; i < 300; i++) px.push(255, 255, 255, 255); // white
  for (let i = 0; i < 200; i++) px.push(0, 0, 0, 0); // transparent, ignored
  const sw = dominantColors(new Uint8ClampedArray(px), 3);
  assert.equal(sw[0].hex, "#00B14F");
  assert.ok(Math.abs(sw[0].share - 0.7) < 0.01);
  assert.deepEqual(brandColors(sw), ["#00B14F"]);
});

test("palettes are readable for every harmony", () => {
  const modes: Harmony[] = ["brand", "complementary", "analogous", "triadic", "mono"];
  for (const seed of [["#00B14F"], ["#FF6100", "#2A211C"], [], ["#FFE600"]]) {
    for (const m of modes) {
      const p = buildPalette(seed, m, "Acme");
      for (const v of Object.values(p)) assert.match(v, /^#[0-9A-F]{6}$/);
      assert.ok(contrast(p.ink, p.paper) >= 10, `ink ${m}`);
      assert.ok(contrast(p.muted, p.paper) >= 4.5, `muted ${m}`);
      assert.ok(contrast(p.ink, p.surface) >= 7, `ink on surface ${m}`);
      if (seed[0]) assert.equal(p.primary, seed[0]);
    }
  }
});

test("no seed gives a stable palette from the name", () => {
  assert.deepEqual(buildPalette([], "brand", "Acme"), buildPalette([], "brand", "Acme"));
  assert.notEqual(buildPalette([], "brand", "Acme").primary, buildPalette([], "brand", "Zenith").primary);
});
