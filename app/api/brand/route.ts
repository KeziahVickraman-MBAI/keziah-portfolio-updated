// Looks a company up for the template studio: Wikipedia for the summary,
// Wikidata for the logo and official website, then the website's own theme
// colour and icon. The logo comes back as a data: URL so the browser can read
// its pixels for the palette.
import { parseMeta } from "../../templates/lib/meta.ts";
import { MAX_HTML, iconDataUrl, readCapped, safeFetch } from "../_lib/safe-fetch.ts";

export const runtime = "nodejs";

const WM_UA = "KeziahPortfolioTemplateStudio/1.0 (https://github.com/KeziahVickraman)";
const MAX_LOGO = 400_000;

async function wm<T>(url: string): Promise<T | null> {
  try {
    const res = await fetch(url, { headers: { "user-agent": WM_UA, accept: "application/json" }, signal: AbortSignal.timeout(6000) });
    return res.ok ? ((await res.json()) as T) : null;
  } catch {
    return null;
  }
}

interface Hit {
  key: string;
  title: string;
  description?: string | null;
}

const COMPANY = /\b(company|corporation|conglomerate|brand|chain|bank|retailer|airline|carrier|manufacturer|start-?up|platform|business|firm|holding|operator|group|enterprise|franchise|app|marketplace|provider|maker|publisher|studio|agency|university|organi[sz]ation)\b/i;

// Prefers results that describe an organisation; skips disambiguation pages.
function rank(pages: Hit[]): Hit[] {
  const score = (p: Hit, i: number) => {
    const d = p.description ?? "";
    if (/same term|disambiguation/i.test(d)) return -100;
    return (COMPANY.test(d) ? 10 : 0) - i;
  };
  return [...pages].map((p, i) => ({ p, s: score(p, i) })).sort((a, b) => b.s - a.s).map((x) => x.p);
}

async function wikidataClaims(qid: string): Promise<{ logo: string; website: string }> {
  const data = await wm<{ entities: Record<string, { claims?: Record<string, { mainsnak: { datavalue?: { value: unknown } } }[]> }> }>(
    `https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${encodeURIComponent(qid)}&props=claims&format=json`
  );
  const claims = data ? Object.values(data.entities)[0]?.claims ?? {} : {};
  const first = (p: string) => {
    const v = claims[p]?.[0]?.mainsnak.datavalue?.value;
    return typeof v === "string" ? v : "";
  };
  return { logo: first("P154"), website: first("P856") };
}

async function commonsLogo(file: string): Promise<string> {
  const data = await wm<{ query?: { pages?: Record<string, { imageinfo?: { thumburl?: string; url?: string }[] }> } }>(
    `https://commons.wikimedia.org/w/api.php?action=query&titles=${encodeURIComponent(`File:${file}`)}&prop=imageinfo&iiprop=url&iiurlwidth=256&format=json`
  );
  const info = data?.query?.pages ? Object.values(data.query.pages)[0]?.imageinfo?.[0] : undefined;
  const url = info?.thumburl ?? info?.url;
  if (!url || !/^https:\/\/(upload|thumb)\.wikimedia\.org\//.test(url)) return "";
  try {
    const res = await fetch(url, { headers: { "user-agent": WM_UA }, signal: AbortSignal.timeout(6000) });
    const type = (res.headers.get("content-type") ?? "").split(";")[0];
    if (!res.ok || !/^image\/(png|jpeg|webp)$/.test(type)) return "";
    const bytes = await readCapped(res, MAX_LOGO);
    return bytes ? `data:${type};base64,${Buffer.from(bytes).toString("base64")}` : "";
  } catch {
    return "";
  }
}

async function siteFacts(website: string): Promise<{ themeColor: string; icon: string; description: string; url: string }> {
  try {
    const { res, url } = await safeFetch(/^https?:\/\//i.test(website) ? website : `https://${website}`, "text/html");
    if (!res.ok || !/html/i.test(res.headers.get("content-type") ?? "")) return { themeColor: "", icon: "", description: "", url: "" };
    const bytes = await readCapped(res, MAX_HTML);
    const meta = parseMeta(bytes ? new TextDecoder().decode(bytes) : "", url.href);
    return { themeColor: meta.themeColor, icon: await iconDataUrl(meta.icons), description: meta.description, url: url.href };
  } catch {
    // Refused (private address, bad URL) or network failure: carry on without the site.
    return { themeColor: "", icon: "", description: "", url: "" };
  }
}

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const name = (params.get("name") ?? "").trim().slice(0, 120);
  const pick = (params.get("title") ?? "").trim().slice(0, 200);
  let website = (params.get("website") ?? "").trim().slice(0, 300);
  if (!name && !website) return Response.json({ error: "Type a company name." }, { status: 400 });

  let hit: Hit | null = null;
  let others: { title: string; description: string }[] = [];
  let summary = "";
  let wikiUrl = "";
  let logo = "";
  let logoSource = "";

  if (name || pick) {
    const search = await wm<{ pages: Hit[] }>(
      `https://en.wikipedia.org/w/rest.php/v1/search/page?q=${encodeURIComponent(pick || name)}&limit=8`
    );
    const pages = pick ? search?.pages ?? [] : rank(search?.pages ?? []);
    hit = (pick && pages.find((p) => p.title === pick)) || pages[0] || null;
    others = pages.filter((p) => p !== hit && !/same term|disambiguation/i.test(p.description ?? "")).slice(0, 4).map((p) => ({ title: p.title, description: p.description ?? "" }));
    if (hit) {
      wikiUrl = `https://en.wikipedia.org/wiki/${encodeURIComponent(hit.key)}`;
      const sum = await wm<{ extract?: string; wikibase_item?: string }>(
        `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(hit.key)}`
      );
      summary = sum?.extract ?? "";
      if (sum?.wikibase_item) {
        const claims = await wikidataClaims(sum.wikibase_item);
        if (!website && claims.website) website = claims.website;
        if (claims.logo) {
          logo = await commonsLogo(claims.logo);
          if (logo) logoSource = "Wikimedia Commons";
        }
      }
    }
  }

  const site = website ? await siteFacts(website) : { themeColor: "", icon: "", description: "", url: "" };
  if (!logo && site.icon) {
    logo = site.icon;
    logoSource = "the website's icon";
  }
  if (!summary && site.description) summary = site.description;

  return Response.json(
    {
      name: hit?.title ?? name,
      description: hit?.description ?? "",
      summary,
      wikiUrl,
      website: site.url || website,
      themeColor: site.themeColor,
      logo,
      logoSource,
      others,
    },
    { headers: { "cache-control": "public, max-age=3600" } }
  );
}
