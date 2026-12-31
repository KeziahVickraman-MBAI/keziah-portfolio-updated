import { test } from "node:test";
import assert from "node:assert/strict";
import { decodeEntities, guessName, isPublicAddress, parseMeta } from "./meta.ts";

const HTML = `<!doctype html><html><head>
<title>Acme Tea &amp; Co | Fresh tea</title>
<meta name="description" content="Tea made fresh &#8211; every day">
<meta property="og:site_name" content="Acme Tea">
<meta name="theme-color" content="#B8322B">
<meta property="og:image" content="/img/share.png">
<link rel="icon" href="/favicon-32.png" sizes="32x32">
<link rel="apple-touch-icon" href="/apple.png" sizes="180x180">
</head><body></body></html>`;

test("parseMeta reads head tags", () => {
  const m = parseMeta(HTML, "https://acme.example/about");
  assert.equal(m.title, "Acme Tea & Co | Fresh tea");
  assert.equal(m.siteName, "Acme Tea");
  assert.equal(m.description, "Tea made fresh – every day");
  assert.equal(m.themeColor, "#B8322B");
  assert.equal(m.image, "https://acme.example/img/share.png");
  assert.deepEqual(m.icons, ["https://acme.example/apple.png", "https://acme.example/favicon-32.png", "https://acme.example/favicon.ico"]);
});

test("guessName", () => {
  const m = parseMeta(HTML.replace(/<meta property="og:site_name"[^>]*>/, ""), "https://acme.example/");
  assert.equal(guessName(m, "https://acme.example/"), "Acme Tea & Co");
  assert.equal(guessName(m, "https://acme.example/menu"), "Fresh tea");
  const bare = parseMeta("<title>Home</title>", "https://www.northwind.example/");
  assert.equal(guessName(bare, "https://www.northwind.example/"), "Northwind");
});

test("javascript: urls are dropped", () => {
  const m = parseMeta('<meta property="og:image" content="javascript:alert(1)">', "https://a.example/");
  assert.equal(m.image, "");
});

test("entities", () => {
  assert.equal(decodeEntities("a &lt;b&gt; &#x41; &unknown;"), "a <b> A &unknown;");
});

test("isPublicAddress", () => {
  for (const ip of ["127.0.0.1", "10.1.2.3", "172.16.0.1", "192.168.1.1", "169.254.169.254", "100.64.0.1", "0.0.0.0", "::1", "fd00::1", "fe80::1", "::ffff:127.0.0.1"])
    assert.equal(isPublicAddress(ip), false, ip);
  for (const ip of ["8.8.8.8", "151.101.1.69", "2606:4700::6810:84e5"]) assert.equal(isPublicAddress(ip), true, ip);
});
