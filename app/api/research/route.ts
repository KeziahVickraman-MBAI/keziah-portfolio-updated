// Researches a company for the template studio and streams each step as it
// finishes (one JSON object per line), so the page can show the lookup as it
// happens. Sources: Wikipedia (article), Wikidata (facts, logo, website),
// Wikimedia Commons (logo file) and the company's own site (colour, icon).
import { parseMeta } from "../../templates/lib/meta.ts";
import {
  entityIdsIn,
  factsFrom,
  infoboxFacts,
  infoboxFrom,
  mergeFacts,
  offeringsFrom,
  splitSections,
  timelineFrom,
  type Claims,
  type Research,
  type ResearchEvent,
  type ResearchSource,
} from "../../templates/lib/research.ts";
import { MAX_HTML, iconDataUrl, readCapped, safeFetch } from "../_lib/safe-fetch.ts";

export const runtime = "nodejs";

const WM_UA = "KeziahPortfolioTemplateStudio/1.0 (https://github.com/KeziahVickraman)";
const MAX_LOGO = 400_000;
const MAX_EXTRACT = 250_000;

async function wm<T>(url: string): Promise<T | null> {
  try {
    const res = await fetch(url, { headers: { "user-agent": WM_UA, accept: "application/json" }, signal: AbortSignal.timeout(8000) });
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

const COMPANY =
  /\b(company|corporation|conglomerate|brand|chain|bank|retailer|airline|carrier|manufacturer|start-?up|platform|business|firm|holding|operator|group|enterprise|franchise|app|marketplace|provider|maker|publisher|studio|agency|university|organi[sz]ation)\b/i;
const DISAMBIGUATION = /same term|disambiguation/i;

// Prefers results that describe an organisation; skips disambiguation pages.
function rank(pages: Hit[]): Hit[] {
  const score = (p: Hit, i: number) => {
    const d = p.description ?? "";
    if (DISAMBIGUATION.test(d)) return -100;
    return (COMPANY.test(d) ? 10 : 0) - i;
  };
  return pages
    .map((p, i) => ({ p, s: score(p, i) }))
    .sort((a, b) => b.s - a.s)
    .map((x) => x.p);
}

// English Wikipedia's API answers for its own files and for Wikimedia Commons files.
async function commonsLogo(file: string): Promise<string> {
  const data = await wm<{ query?: { pages?: Record<string, { imageinfo?: { thumburl?: string; url?: string }[] }> } }>(
    `https://en.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(`File:${file}`)}&prop=imageinfo&iiprop=url&iiurlwidth=256&format=json`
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
  const none = { themeColor: "", icon: "", description: "", url: "" };
  try {
    const { res, url } = await safeFetch(/^https?:\/\//i.test(website) ? website : `https://${website}`, "text/html");
    if (!res.ok || !/html/i.test(res.headers.get("content-type") ?? "")) return none;
    const bytes = await readCapped(res, MAX_HTML);
    const meta = parseMeta(bytes ? new TextDecoder().decode(bytes) : "", url.href);
    return { themeColor: meta.themeColor, icon: await iconDataUrl(meta.icons), description: meta.description, url: url.href };
  } catch {
    // Refused (private address, bad URL) or network failure: carry on without the site.
    return none;
  }
}

const host = (url: string) => url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/.*$/, "");

async function* research(name: string, pick: string, websiteIn: string): AsyncGenerator<ResearchEvent> {
  const step = (id: string, label: string, detail = "", url = "", found = true): ResearchEvent => ({ type: "step", id, label, detail, url, found });
  const sources: ResearchSource[] = [];
  const r: Research = {
    name,
    description: "",
    summary: "",
    wikiUrl: "",
    wikidataUrl: "",
    website: websiteIn,
    themeColor: "",
    logo: "",
    logoSource: "",
    facts: [],
    numbers: [],
    timeline: [],
    offerings: [],
    sources,
    others: [],
  };
  let products: string[] = [];
  let logoFile = "";

  if (name || pick) {
    const search = await wm<{ pages: Hit[] }>(
      `https://en.wikipedia.org/w/rest.php/v1/search/page?q=${encodeURIComponent(pick || name)}&limit=8`
    );
    const pages = pick ? search?.pages ?? [] : rank(search?.pages ?? []);
    const hit = (pick && pages.find((p) => p.title === pick)) || pages.find((p) => !DISAMBIGUATION.test(p.description ?? "")) || null;
    r.others = pages
      .filter((p) => p !== hit && !DISAMBIGUATION.test(p.description ?? ""))
      .slice(0, 4)
      .map((p) => ({ title: p.title, description: p.description ?? "" }));

    if (!hit) {
      yield step("search", `Searched Wikipedia for “${pick || name}”`, "No article found.", "", false);
    } else {
      r.name = hit.title;
      r.description = hit.description ?? "";
      r.wikiUrl = `https://en.wikipedia.org/wiki/${encodeURIComponent(hit.key)}`;
      yield step("search", `Searched Wikipedia for “${pick || name}”`, `Picked “${hit.title}”${r.description ? `: ${r.description}` : ""}.`, r.wikiUrl);

      const [sum, article, lead] = await Promise.all([
        wm<{ extract?: string; wikibase_item?: string }>(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(hit.key)}`),
        wm<{ query?: { pages?: { extract?: string }[] } }>(
          `https://en.wikipedia.org/w/api.php?action=query&prop=extracts&explaintext=1&exsectionformat=wiki&redirects=1&format=json&formatversion=2&titles=${encodeURIComponent(hit.title)}`
        ),
        wm<{ parse?: { wikitext?: string } }>(
          `https://en.wikipedia.org/w/api.php?action=parse&prop=wikitext&section=0&redirects=1&format=json&formatversion=2&page=${encodeURIComponent(hit.title)}`
        ),
      ]);
      const box = infoboxFacts(infoboxFrom((lead?.parse?.wikitext ?? "").slice(0, MAX_EXTRACT)));
      r.facts = box.facts;
      r.numbers = box.numbers;
      products = box.offerings;
      r.summary = sum?.extract ?? "";
      const extract = (article?.query?.pages?.[0]?.extract ?? "").slice(0, MAX_EXTRACT);
      const sections = splitSections(extract);
      r.timeline = timelineFrom(sections);
      sources.push({ title: `Wikipedia: ${hit.title}`, url: r.wikiUrl });
      const words = extract.split(/\s+/).filter(Boolean).length;
      yield step(
        "article",
        "Read the Wikipedia article",
        extract
          ? `${words.toLocaleString("en-US")} words in ${sections.filter((s) => s.level === 2 && s.title).length} sections. Took the summary${
              box.facts.length + box.numbers.length ? `, ${box.facts.length + box.numbers.length} facts from its infobox` : ""
            }${r.timeline.length ? ` and ${r.timeline.length} dated events` : ""}.`
          : "Only the summary could be read.",
        r.wikiUrl,
        !!(extract || r.summary)
      );

      const qid = sum?.wikibase_item ?? "";
      if (qid) {
        r.wikidataUrl = `https://www.wikidata.org/wiki/${qid}`;
        const entity = await wm<{ entities: Record<string, { claims?: Claims }> }>(
          `https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${encodeURIComponent(qid)}&props=claims&format=json`
        );
        const claims = entity ? Object.values(entity.entities)[0]?.claims ?? {} : {};
        const ids = entityIdsIn(claims);
        const labelData = ids.length
          ? await wm<{ entities: Record<string, { labels?: { en?: { value?: string } } }> }>(
              `https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${ids.join("|")}&props=labels&languages=en&format=json`
            )
          : null;
        const labels: Record<string, string> = {};
        for (const [id, e] of Object.entries(labelData?.entities ?? {})) if (e.labels?.en?.value) labels[id] = e.labels.en.value;
        const wd = factsFrom(claims, labels);
        const merged = mergeFacts(box, wd);
        r.facts = merged.facts;
        r.numbers = merged.numbers;
        if (!products.length) products = wd.products;
        logoFile = wd.logoFile || box.logoFile;
        if (!r.website && wd.website) r.website = wd.website;
        const found = [...wd.facts, ...wd.numbers].map((f) => f.label.toLowerCase());
        if (found.length) sources.push({ title: `Wikidata: ${hit.title} (${qid})`, url: r.wikidataUrl });
        yield step(
          "wikidata",
          "Read the Wikidata record",
          found.length ? `${found.length} facts to cross-check: ${found.join(", ")}.` : "No facts recorded there.",
          r.wikidataUrl,
          found.length > 0
        );
      }
      if (!logoFile) logoFile = box.logoFile;
      r.offerings = offeringsFrom(sections, products);
    }
  }

  if (logoFile) {
    r.logo = await commonsLogo(logoFile);
    if (r.logo) {
      r.logoSource = "the logo on Wikipedia";
      const url = `https://en.wikipedia.org/wiki/File:${encodeURIComponent(logoFile.replace(/ /g, "_"))}`;
      sources.push({ title: `Logo: ${logoFile} (Wikipedia)`, url });
      yield step("logo", "Fetched the logo from Wikipedia", logoFile, url);
    }
  }

  if (r.website) {
    const site = await siteFacts(r.website);
    if (site.url) {
      r.website = site.url;
      r.themeColor = site.themeColor;
      if (!r.logo && site.icon) {
        r.logo = site.icon;
        r.logoSource = "the website's icon";
      }
      if (!r.summary && site.description) r.summary = site.description;
      sources.push({ title: `Company website: ${host(site.url)}`, url: site.url });
      const got = [site.themeColor && `theme colour ${site.themeColor}`, site.icon && "site icon", site.description && "description"].filter(Boolean);
      yield step("site", `Opened ${host(site.url)}`, got.length ? `Found its ${got.join(", ")}.` : "Nothing useful in its page details.", site.url, got.length > 0);
    } else {
      yield step("site", `Tried ${host(r.website)}`, "The site did not answer or refused the request.", "", false);
    }
  }
  if (!r.logo) yield step("logo", "Looked for a logo", "None found, so the palette starts from the name.", "", false);

  if (!r.summary && !r.facts.length && !r.logo && !r.themeColor) {
    yield { type: "error", message: "Nothing was found for that name. Try the full company name, or add its website." };
    return;
  }
  yield { type: "result", research: r };
}

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const name = (params.get("name") ?? "").trim().slice(0, 120);
  const pick = (params.get("title") ?? "").trim().slice(0, 200);
  const website = (params.get("website") ?? "").trim().slice(0, 300);
  if (!name && !website) return Response.json({ error: "Type a company name." }, { status: 400 });

  const encoder = new TextEncoder();
  const events = research(name, pick, website);
  const stream = new ReadableStream<Uint8Array>({
    async pull(controller) {
      try {
        const { value, done } = await events.next();
        if (done) controller.close();
        else controller.enqueue(encoder.encode(`${JSON.stringify(value)}\n`));
      } catch {
        const failed: ResearchEvent = { type: "error", message: "The lookup stopped part-way. Try again." };
        controller.enqueue(encoder.encode(`${JSON.stringify(failed)}\n`));
        controller.close();
      }
    },
    async cancel() {
      await events.return(undefined);
    },
  });
  return new Response(stream, {
    headers: { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store", "x-accel-buffering": "no" },
  });
}
