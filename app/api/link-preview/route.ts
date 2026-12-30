// Reads a public web page's own title, description, theme colour and icon,
// for the template generator on /templates. Only http(s) URLs that resolve to
// public addresses are fetched; redirects are followed by hand and checked again.
import { lookup } from "node:dns/promises";
import { guessName, isPublicAddress, parseMeta } from "../../templates/lib/meta.ts";

export const runtime = "nodejs";

const MAX_HTML = 1_500_000;
const MAX_ICON = 300_000;
const TIMEOUT = 6000;
const UA = "Mozilla/5.0 (compatible; KeziahPortfolioLinkPreview/1.0)";

class Refused extends Error {}

async function checkUrl(raw: string): Promise<URL> {
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    throw new Refused("That is not a web address.");
  }
  if (u.protocol !== "http:" && u.protocol !== "https:") throw new Refused("Only http and https links can be read.");
  if (u.username || u.password) throw new Refused("Links with a user name or password cannot be read.");
  if (u.port && u.port !== "80" && u.port !== "443") throw new Refused("Links on unusual ports cannot be read.");
  const host = u.hostname.replace(/^\[|\]$/g, "");
  if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") || host.endsWith(".internal"))
    throw new Refused("Only public sites can be read.");
  let addrs: { address: string }[];
  try {
    addrs = await lookup(host, { all: true });
  } catch {
    throw new Refused("That site could not be found.");
  }
  if (!addrs.length || addrs.some((a) => !isPublicAddress(a.address))) throw new Refused("Only public sites can be read.");
  return u;
}

async function readCapped(res: Response, max: number): Promise<Uint8Array | null> {
  const len = Number(res.headers.get("content-length") ?? 0);
  if (len > max) return null;
  const reader = res.body?.getReader();
  if (!reader) return new Uint8Array();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > max) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  const out = new Uint8Array(total);
  let at = 0;
  for (const c of chunks) {
    out.set(c, at);
    at += c.byteLength;
  }
  return out;
}

async function safeFetch(raw: string, accept: string): Promise<{ res: Response; url: URL }> {
  let url = await checkUrl(raw);
  for (let hop = 0; hop < 4; hop++) {
    const res = await fetch(url, {
      redirect: "manual",
      headers: { "user-agent": UA, accept },
      signal: AbortSignal.timeout(TIMEOUT),
    });
    if (res.status >= 300 && res.status < 400) {
      const next = res.headers.get("location");
      if (!next) throw new Refused("The site sent a broken redirect.");
      url = await checkUrl(new URL(next, url).href);
      continue;
    }
    return { res, url };
  }
  throw new Refused("Too many redirects.");
}

const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp", "image/svg+xml", "image/x-icon", "image/vnd.microsoft.icon"];

async function iconDataUrl(urls: string[]): Promise<string> {
  for (const u of urls.slice(0, 3)) {
    try {
      const { res } = await safeFetch(u, "image/*");
      if (!res.ok) continue;
      const type = (res.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
      if (!IMAGE_TYPES.includes(type)) continue;
      const bytes = await readCapped(res, MAX_ICON);
      if (!bytes || bytes.byteLength < 100) continue;
      return `data:${type};base64,${Buffer.from(bytes).toString("base64")}`;
    } catch {
      /* try the next one */
    }
  }
  return "";
}

export async function GET(request: Request) {
  const target = new URL(request.url).searchParams.get("url")?.trim() ?? "";
  if (!target) return Response.json({ error: "Add a link." }, { status: 400 });
  const withScheme = /^https?:\/\//i.test(target) ? target : `https://${target}`;
  try {
    const { res, url } = await safeFetch(withScheme, "text/html,application/xhtml+xml");
    if (!res.ok) return Response.json({ error: `The site answered ${res.status}.` }, { status: 502 });
    const type = res.headers.get("content-type") ?? "";
    if (!/html|xml/i.test(type)) return Response.json({ error: "That link is not a web page." }, { status: 422 });
    const bytes = await readCapped(res, MAX_HTML);
    const html = bytes ? new TextDecoder().decode(bytes) : "";
    const meta = parseMeta(html, url.href);
    const icon = await iconDataUrl(meta.icons);
    return Response.json(
      {
        url: url.href,
        name: guessName(meta, url.href),
        title: meta.title,
        description: meta.description,
        themeColor: meta.themeColor,
        icon,
      },
      { headers: { "cache-control": "public, max-age=3600" } }
    );
  } catch (e) {
    const msg =
      e instanceof Refused
        ? e.message
        : e instanceof Error && e.name === "TimeoutError"
          ? "The site took too long to answer."
          : "That link could not be read.";
    return Response.json({ error: msg }, { status: 422 });
  }
}
