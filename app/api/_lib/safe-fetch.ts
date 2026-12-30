// Fetching other sites from the server, safely: only public http(s) addresses,
// redirects followed by hand and checked again, capped sizes and a timeout.
import { lookup } from "node:dns/promises";
import { isPublicAddress } from "../../templates/lib/meta.ts";

export const MAX_HTML = 1_500_000;
const MAX_ICON = 300_000;
const TIMEOUT = 6000;
export const UA = "Mozilla/5.0 (compatible; KeziahPortfolioLinkPreview/1.0)";

export class Refused extends Error {}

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

export async function readCapped(res: Response, max: number): Promise<Uint8Array | null> {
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

export async function safeFetch(raw: string, accept: string): Promise<{ res: Response; url: URL }> {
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

export async function iconDataUrl(urls: string[]): Promise<string> {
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

