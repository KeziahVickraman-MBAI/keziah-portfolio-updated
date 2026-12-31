// Reads the facts a page states about itself: title, site name, description,
// theme colour and icons. No scripts are run; this only looks at <head> tags.

export interface PageMeta {
  title: string;
  siteName: string;
  description: string;
  themeColor: string;
  image: string;
  icons: string[]; // best first
}

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

export function decodeEntities(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
    if (e[0] === "#") {
      const n = e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(n) && n > 0 && n < 0x110000 ? String.fromCodePoint(n) : m;
    }
    return ENTITIES[e.toLowerCase()] ?? m;
  });
}

function attrs(tag: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const m of tag.matchAll(/([a-zA-Z:-]+)\s*=\s*("([^"]*)"|'([^']*)'|([^\s>]+))/g)) {
    out[m[1].toLowerCase()] = decodeEntities(m[3] ?? m[4] ?? m[5] ?? "");
  }
  return out;
}

function abs(url: string, base: string): string {
  try {
    const u = new URL(url, base);
    return u.protocol === "http:" || u.protocol === "https:" ? u.href : "";
  } catch {
    return "";
  }
}

export function parseMeta(html: string, baseUrl: string): PageMeta {
  const head = html.slice(0, 300_000);
  const metas = Array.from(head.matchAll(/<meta\b[^>]*>/gi)).map((m) => attrs(m[0]));
  const meta = (...keys: string[]) => {
    for (const k of keys) {
      const hit = metas.find((a) => (a.property ?? a.name ?? "").toLowerCase() === k && a.content);
      if (hit) return hit.content.trim();
    }
    return "";
  };
  const titleTag = head.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? "";
  const links = Array.from(head.matchAll(/<link\b[^>]*>/gi)).map((m) => attrs(m[0]));
  const iconLinks = links
    .filter((l) => /(^|\s)(apple-touch-icon|icon|shortcut icon)(\s|$)/i.test(l.rel ?? "") && l.href)
    .map((l) => {
      const size = parseInt((l.sizes ?? "").split("x")[0], 10) || 0;
      const svg = /svg/i.test(l.type ?? "") || /\.svg(\?|$)/i.test(l.href);
      const touch = /apple-touch-icon/i.test(l.rel ?? "");
      return { href: abs(l.href, baseUrl), score: (svg ? 1000 : 0) + (touch ? 500 : 0) + size };
    })
    .filter((l) => l.href)
    .sort((a, b) => b.score - a.score)
    .map((l) => l.href);
  const fallbackIcon = abs("/favicon.ico", baseUrl);

  const clean = (s: string) => decodeEntities(s).replace(/\s+/g, " ").trim();
  let base = baseUrl;
  const baseTag = head.match(/<base\b[^>]*href=["']([^"']+)["']/i)?.[1];
  if (baseTag) base = abs(baseTag, baseUrl) || baseUrl;

  return {
    title: clean(meta("og:title", "twitter:title") || titleTag),
    siteName: clean(meta("og:site_name", "application-name", "apple-mobile-web-app-title")),
    description: clean(meta("og:description", "description", "twitter:description")),
    themeColor: meta("theme-color", "msapplication-tilecolor"),
    image: abs(meta("og:image", "og:image:url", "twitter:image"), base),
    icons: Array.from(new Set([...iconLinks, fallbackIcon].filter(Boolean))),
  };
}

// Best guess at the organisation's name from what the page says.
export function guessName(meta: PageMeta, url: string): string {
  if (meta.siteName) return meta.siteName;
  const parts = meta.title.split(/\s[|–—·-]\s/).map((s) => s.trim()).filter(Boolean);
  if (parts.length > 1) {
    // Home pages tend to read "Brand | tagline"; inner pages "Page | Brand".
    let root = true;
    try {
      root = new URL(url).pathname.replace(/\/+$/, "") === "";
    } catch {
      /* keep root */
    }
    return root ? parts[0] : parts[parts.length - 1];
  }
  try {
    const host = new URL(url).hostname.replace(/^www\./, "").split(".")[0];
    return host.charAt(0).toUpperCase() + host.slice(1);
  } catch {
    return meta.title;
  }
}

// Rejects addresses that point inside a network: loopback, private, link-local, CGNAT, multicast.
export function isPublicAddress(ip: string): boolean {
  if (ip.includes(":")) {
    const v = ip.toLowerCase();
    if (v === "::" || v === "::1") return false;
    const mapped = v.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
    if (mapped) return isPublicAddress(mapped[1]);
    if (/^(fc|fd)/.test(v) || /^fe[89ab]/.test(v) || /^ff/.test(v) || v.startsWith("64:ff9b") || v.startsWith("2001:db8")) return false;
    return true;
  }
  const p = ip.split(".").map(Number);
  if (p.length !== 4 || p.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return false;
  const [a, b] = p;
  if (a === 0 || a === 10 || a === 127 || a >= 224) return false;
  if (a === 100 && b >= 64 && b <= 127) return false;
  if (a === 169 && b === 254) return false;
  if (a === 172 && b >= 16 && b <= 31) return false;
  if (a === 192 && (b === 168 || (b === 0 && p[2] === 0) || (b === 0 && p[2] === 2))) return false;
  if (a === 198 && (b === 18 || b === 19 || (b === 51 && p[2] === 100))) return false;
  if (a === 203 && b === 0 && p[2] === 113) return false;
  return true;
}
