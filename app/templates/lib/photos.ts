// Cover pictures for the studio: what an Unsplash search returns, kept to what the studio needs.
// Unsplash's API rules are followed here: the picture stays on its own address (it is not
// copied), the photographer and Unsplash are credited with a link, and choosing a picture is
// reported to the download address the API gives.

export const UNSPLASH_APP = "keziah_portfolio_studio";

export interface PhotoChoice {
  id: string;
  thumb: string; // small, for the picker
  url: string; // the picture for the cover, on images.unsplash.com
  alt: string;
  credit: string; // "Photo: Name / Unsplash"
  link: string; // the photo's page, with the referral tags Unsplash asks for
  by: string; // the photographer's page
  track: string; // told when the picture is chosen
}

const str = (v: unknown) => (typeof v === "string" ? v : "");
const obj = (v: unknown) => (v && typeof v === "object" ? (v as Record<string, unknown>) : {});

function referral(url: string): string {
  try {
    const u = new URL(url);
    if (u.protocol !== "https:" || !/(^|\.)unsplash\.com$/.test(u.hostname)) return "";
    u.searchParams.set("utm_source", UNSPLASH_APP);
    u.searchParams.set("utm_medium", "referral");
    return u.href;
  } catch {
    return "";
  }
}

// The cover never needs more than this; the address stays the one the API returned.
function sized(raw: string): string {
  try {
    const u = new URL(raw);
    if (u.protocol !== "https:" || u.hostname !== "images.unsplash.com") return "";
    u.searchParams.set("w", "1600");
    u.searchParams.set("q", "80");
    u.searchParams.set("fit", "max");
    u.searchParams.set("fm", "jpg");
    return u.href;
  } catch {
    return "";
  }
}

export function photosFromUnsplash(json: unknown): PhotoChoice[] {
  const results = obj(json).results;
  if (!Array.isArray(results)) return [];
  const out: PhotoChoice[] = [];
  for (const r of results) {
    const p = obj(r);
    const urls = obj(p.urls);
    const user = obj(p.user);
    const links = obj(p.links);
    const url = sized(str(urls.raw) || str(urls.regular));
    const thumb = str(urls.small) || str(urls.thumb);
    const name = str(user.name).replace(/\s+/g, " ").trim().slice(0, 80);
    const id = str(p.id);
    if (!id || !url || !/^https:\/\/images\.unsplash\.com\//.test(thumb)) continue;
    const track = str(links.download_location);
    out.push({
      id,
      thumb,
      url,
      alt: str(p.alt_description).slice(0, 160),
      credit: name ? `Photo: ${name} / Unsplash` : "Photo: Unsplash",
      link: referral(str(links.html)),
      by: referral(str(obj(user.links).html)),
      track: /^https:\/\/api\.unsplash\.com\/photos\/[A-Za-z0-9_-]+\/download(\?|$)/.test(track) ? track : `https://api.unsplash.com/photos/${encodeURIComponent(id)}/download`,
    });
  }
  return out;
}

// Words to search with when the studio first opens the picker.
export function photoQuery(company: string, description: string): string {
  const words = description
    .toLowerCase()
    .replace(/[^a-z\s-]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP.has(w));
  return (words.slice(-3).join(" ") || company).trim().slice(0, 60);
}

const STOP = new Set([
  "the", "and", "for", "company", "corporation", "multinational", "based", "founded", "headquartered", "that", "with", "from", "which", "this",
  "singaporean", "american", "chinese", "british", "japanese", "indonesian", "malaysian", "swedish", "german", "french", "korean", "indian",
  "limited", "holdings", "group", "chain", "brand", "firm", "services", "service",
]);

// The picture a page names as its own (og:image), looked for through the whole page:
// a Pinterest pin puts these tags more than a megabyte in.
export function pageImage(html: string, baseUrl: string): { image: string; site: string } {
  let image = "";
  let site = "";
  for (const m of html.matchAll(/<meta\b[^>]{0,2000}>/gi)) {
    const tag = m[0];
    const key = (tag.match(/\b(?:property|name)\s*=\s*["']([^"']+)["']/i)?.[1] ?? "").toLowerCase();
    if (!key) continue;
    const content = (tag.match(/\bcontent\s*=\s*"([^"]*)"/i)?.[1] ?? tag.match(/\bcontent\s*=\s*'([^']*)'/i)?.[1] ?? "").replace(/&amp;/g, "&").trim();
    if (!content) continue;
    if (!image && (key === "og:image" || key === "og:image:secure_url" || key === "og:image:url" || key === "twitter:image")) {
      try {
        const u = new URL(content, baseUrl);
        if (u.protocol === "https:" || u.protocol === "http:") image = u.href;
      } catch {
        /* not an address */
      }
    }
    if (!site && key === "og:site_name") site = content.replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/[<>]/g, "").replace(/\s+/g, " ").slice(0, 60);
    if (image && site) break;
  }
  return { image, site };
}
