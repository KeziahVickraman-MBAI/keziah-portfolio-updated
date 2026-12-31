import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { pageImage, photoQuery, photosFromUnsplash } from "./photos.ts";
import { briefFor, coverPathOf, isRemotePhoto, reportFor, validCover, validateCustom, MAX_PHOTO_CHARS } from "./custom.ts";
import { buildDocument, type Sources } from "./assemble.ts";
import { validateBrief, defaultBrief } from "./brief.ts";
import { getTemplate } from "./registry.ts";
import { buildPalette } from "./palette.ts";
import { buildZipFiles } from "./zip.ts";
import { REPORT_TEMPLATE } from "./report-from-deck.ts";

function sourcesOf(id: string): Sources {
  const out: Sources = {};
  for (const f of getTemplate(id)!.files)
    if (/^(shell\.html|styles\.css|partials\/)/.test(f)) out[f] = readFileSync(join(process.cwd(), "public/template-src", id, f), "utf8");
  return out;
}

const hit = {
  id: "abc_123",
  alt_description: "a cup of milk tea",
  urls: { raw: "https://images.unsplash.com/photo-1?ixid=x", regular: "https://images.unsplash.com/photo-1?w=1080", small: "https://images.unsplash.com/photo-1?w=400" },
  user: { name: "Jane  Doe", links: { html: "https://unsplash.com/@jane" } },
  links: { html: "https://unsplash.com/photos/abc_123", download_location: "https://api.unsplash.com/photos/abc_123/download?ixid=x" },
};

test("an Unsplash search answer becomes picker choices that follow its rules", () => {
  const [p] = photosFromUnsplash({ results: [hit, { id: "bad", urls: { raw: "https://evil.example/x.jpg", small: "https://evil.example/s.jpg" } }, null] });
  assert.equal(photosFromUnsplash({ results: [hit, { id: "bad", urls: { raw: "https://evil.example/x.jpg" } }, null] }).length, 1);
  // The picture stays on Unsplash's own address, sized for a cover.
  assert.ok(p.url.startsWith("https://images.unsplash.com/photo-1?") && p.url.includes("w=1600") && p.url.includes("ixid=x"));
  assert.ok(isRemotePhoto(p.url));
  assert.equal(p.credit, "Photo: Jane Doe / Unsplash");
  // Links back carry the referral tags.
  assert.match(p.link, /unsplash\.com\/photos\/abc_123\?utm_source=[a-z_]+&utm_medium=referral/);
  assert.match(p.by, /unsplash\.com\/@jane\?utm_source=/);
  assert.equal(p.track, hit.links.download_location);
  // A missing download address falls back to the documented one; nothing else is accepted.
  const [q] = photosFromUnsplash({ results: [{ ...hit, links: { html: hit.links.html, download_location: "https://evil.example/x" } }] });
  assert.equal(q.track, "https://api.unsplash.com/photos/abc_123/download");
  assert.deepEqual(photosFromUnsplash(null), []);
  assert.deepEqual(photosFromUnsplash({ results: "no" }), []);
});

test("search words come from the description, else the name", () => {
  assert.equal(photoQuery("Chagee", "Chinese milk tea chain"), "milk tea");
  assert.equal(photoQuery("Grab", "Singaporean technology company"), "technology");
  assert.equal(photoQuery("Grab", ""), "Grab");
});

const data = "data:image/jpeg;base64,/9j/4AAQSkZJRg==";

test("a cover picture is a small data: picture or an Unsplash address, nothing else", () => {
  assert.deepEqual(validCover({ url: data, credit: " Picture:  pinterest.com ", link: "https://www.pinterest.com/pin/1/" }), {
    url: data,
    credit: "Picture: pinterest.com",
    link: "https://www.pinterest.com/pin/1/",
  });
  assert.ok(validCover({ url: "https://images.unsplash.com/photo-1?w=1600" }));
  for (const url of ["https://example.com/a.jpg", "http://images.unsplash.com/a", "javascript:alert(1)", "data:text/html;base64,AAAA", "data:image/svg+xml;base64,AAAA", `data:image/jpeg;base64,${"A".repeat(MAX_PHOTO_CHARS)}`, 'https://images.unsplash.com/a"onerror="x'])
    assert.equal(validCover({ url }), null, url.slice(0, 40));
  assert.equal(validCover({ url: data, link: "javascript:alert(1)" })!.link, "");
  assert.equal(coverPathOf({ url: data, credit: "", link: "" }), "assets/cover.jpg");
  assert.equal(coverPathOf({ url: "https://images.unsplash.com/p?w=1600", credit: "", link: "" }), "https://images.unsplash.com/p?w=1600");
});

function saved(cover: unknown) {
  const c = validateCustom({
    id: "custom-abc", name: "Acme deck", base: "brand-deck", company: "Acme", summary: "", website: "", sourceUrl: "", harmony: "brand",
    palette: buildPalette(["#00B14F"], "brand", "Acme"), logo: null, created: "", look: "bold", cover, brief: defaultBrief("brand-deck"),
  });
  assert.ok(c);
  return c;
}

test("a saved template carries its cover picture to the deck, the report and the zip", () => {
  const remote = "https://images.unsplash.com/photo-1?w=1600";
  const c = saved({ url: remote, credit: "Photo: Jane Doe / Unsplash", link: "https://unsplash.com/photos/abc" });
  assert.equal(c.cover!.url, remote);
  assert.equal(saved(null).cover, null);
  assert.equal(saved({ url: "https://example.com/x.jpg" }).cover, null);

  const deck = briefFor(c);
  assert.equal(deck.brand.coverImage, remote);
  assert.equal(deck.brand.coverCredit, "Photo: Jane Doe / Unsplash");
  assert.ok(validateBrief(deck).ok);
  const doc = buildDocument(deck, sourcesOf("brand-deck"));
  assert.ok(doc.includes(`<figure class="photo"><img src="${remote.replace(/&/g, "&amp;")}"`));
  assert.ok(doc.includes('<p class="credit">Photo: Jane Doe / Unsplash</p>'));
  // Without a picture the cover has no photo, chips or credit.
  const plain = buildDocument(briefFor(saved(null)), sourcesOf("brand-deck"));
  for (const no of ['class="photo"', 'class="chips"', 'class="credit"']) assert.ok(!plain.includes(no), no);

  const report = reportFor(c);
  assert.equal(report.brand.coverImage, remote);
  const rdoc = buildDocument(report, sourcesOf(REPORT_TEMPLATE));
  assert.ok(rdoc.includes('<figure class="photo">') && rdoc.includes('class="credit"'));

  // The zip keeps a picture at its own address, and drops a file path whose file is missing.
  const fetched: Record<string, Uint8Array> = {};
  for (const [k, v] of Object.entries(sourcesOf("brand-deck"))) fetched[k] = new TextEncoder().encode(v);
  const read = (files: Record<string, Uint8Array>) => JSON.parse(new TextDecoder().decode(Object.entries(files).find(([k]) => k.endsWith("brief.json"))![1]));
  assert.equal(read(buildZipFiles(deck, fetched, { claude: "", readme: "" }, [], "k")).brand.coverImage, remote);
  const filed = briefFor(saved({ url: data, credit: "", link: "" }));
  assert.equal(filed.brand.coverImage, "assets/cover.jpg");
  assert.equal(read(buildZipFiles(filed, fetched, { claude: "", readme: "" }, [], "k")).brand.coverImage, null);
  assert.equal(read(buildZipFiles(filed, fetched, { claude: "", readme: "" }, [{ path: "assets/cover.jpg", bytes: new Uint8Array([1]) }], "k")).brand.coverImage, "assets/cover.jpg");
});

test("a page's own picture is found wherever its tags sit", () => {
  const pin = `<html><head>${"<style>x{}</style>".repeat(50000)}<meta content="https://i.pinimg.com/736x/a7/66/a.jpg?x=1&amp;y=2" data-app="true" name="og:image" property="og:image"/><meta property="og:site_name" content="Pinterest"></head></html>`;
  assert.deepEqual(pageImage(pin, "https://www.pinterest.com/pin/1/"), { image: "https://i.pinimg.com/736x/a7/66/a.jpg?x=1&y=2", site: "Pinterest" });
  assert.equal(pageImage(`<meta name='twitter:image' content='/img/a.png'>`, "https://example.com/post").image, "https://example.com/img/a.png");
  assert.deepEqual(pageImage("<meta property='og:image' content=''><p>none</p>", "https://example.com/"), { image: "", site: "" });
  assert.equal(pageImage(`<meta property="og:image" content="javascript:alert(1)">`, "https://example.com/").image, "");
});
