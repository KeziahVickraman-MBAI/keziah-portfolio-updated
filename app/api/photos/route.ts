// Cover pictures for the template studio.
//
//   GET  /api/photos            -> { search: boolean }  whether Unsplash search is set up
//   GET  /api/photos?q=tea      -> { photos: PhotoChoice[] }  an Unsplash search
//   GET  /api/photos?link=URL   -> { url: "data:image/…", credit, link }  a picture, or the
//                                  main picture of a page (a Pinterest pin, an article)
//   POST /api/photos { track }  -> tells Unsplash a picture was chosen, as its API asks
//
// Server setting: UNSPLASH_ACCESS_KEY. Without it, search reports itself unavailable;
// pasted links still work.
import { pageImage, photosFromUnsplash } from "../../templates/lib/photos.ts";
import { allow, clientIp } from "../_lib/rate-limit.ts";
import { Refused, readCapped, safeFetch } from "../_lib/safe-fetch.ts";

export const runtime = "nodejs";

const key = () => process.env.UNSPLASH_ACCESS_KEY?.trim() ?? "";
const MAX_PHOTO = 3_000_000; // sent back as base64, which has to fit a hosted function's answer (about 4.5 MB)
const MAX_PAGE = 4_000_000; // a Pinterest pin page is about 1.5 MB
const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];
const unsplashHeaders = () => ({ authorization: `Client-ID ${key()}`, "accept-version": "v1" });

const fail = (error: string, status: number) => Response.json({ error }, { status, headers: { "cache-control": "no-store" } });

async function search(q: string): Promise<Response> {
  if (!key()) return fail("Picture search is not set up on this site yet.", 503);
  const url = new URL("https://api.unsplash.com/search/photos");
  url.searchParams.set("query", q);
  url.searchParams.set("per_page", "12");
  url.searchParams.set("orientation", "landscape");
  url.searchParams.set("content_filter", "high");
  let res: Response;
  try {
    res = await fetch(url, { headers: unsplashHeaders(), signal: AbortSignal.timeout(8000) });
  } catch {
    return fail("Unsplash did not answer. Try again.", 502);
  }
  if (res.status === 401) return fail("Unsplash did not accept the site's key.", 502);
  if (res.status === 403 || res.status === 429) return fail("Unsplash's hourly limit is used up. Try again later, or paste a link.", 429);
  if (!res.ok) return fail(`Unsplash answered ${res.status}.`, 502);
  const photos = photosFromUnsplash(await res.json().catch(() => null));
  return Response.json({ photos }, { headers: { "cache-control": "private, max-age=600" } });
}

async function picture(raw: string): Promise<{ data: string; type: string } | null> {
  const { res } = await safeFetch(raw, "image/jpeg,image/png,image/webp");
  if (!res.ok) return null;
  const type = (res.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
  if (!PHOTO_TYPES.includes(type)) return null;
  const bytes = await readCapped(res, MAX_PHOTO);
  if (!bytes || bytes.byteLength < 500) return null;
  return { data: `data:${type};base64,${Buffer.from(bytes).toString("base64")}`, type };
}

const siteOf = (u: URL) => u.hostname.replace(/^www\./, "");

async function fromLink(target: string): Promise<Response> {
  const withScheme = /^https?:\/\//i.test(target) ? target : `https://${target}`;
  try {
    const { res, url } = await safeFetch(withScheme, "image/jpeg,image/png,image/webp,text/html;q=0.9");
    if (!res.ok) return fail(`The site answered ${res.status}.`, 502);
    const type = (res.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
    if (PHOTO_TYPES.includes(type)) {
      const bytes = await readCapped(res, MAX_PHOTO);
      if (!bytes || bytes.byteLength < 500) return fail("That picture is too large. Save it and upload it instead.", 422);
      return Response.json(
        { url: `data:${type};base64,${Buffer.from(bytes).toString("base64")}`, credit: `Picture: ${siteOf(url)}`, link: url.href },
        { headers: { "cache-control": "no-store" } }
      );
    }
    if (!/html|xml/i.test(type)) return fail("That link is not a picture or a page with one. Use a JPEG, PNG or WebP.", 422);
    // A page: use the picture it names as its own (a Pinterest pin names the pinned picture).
    const bytes = await readCapped(res, MAX_PAGE);
    const meta = pageImage(bytes ? new TextDecoder().decode(bytes) : "", url.href);
    if (!meta.image) return fail("No picture was found on that page. Open the picture itself and paste its address, or upload it.", 422);
    const pic = await picture(meta.image);
    if (!pic) return fail("The picture on that page could not be read. Save it and upload it instead.", 422);
    const site = meta.site || siteOf(url);
    return Response.json({ url: pic.data, credit: `Picture: ${site}`.slice(0, 120), link: url.href }, { headers: { "cache-control": "no-store" } });
  } catch (e) {
    const msg =
      e instanceof Refused ? e.message : e instanceof Error && e.name === "TimeoutError" ? "The site took too long to answer." : "That link could not be read.";
    return fail(msg, 422);
  }
}

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const q = (params.get("q") ?? "").trim().slice(0, 80);
  const link = (params.get("link") ?? "").trim().slice(0, 1000);
  if (!q && !link) return Response.json({ search: !!key() }, { headers: { "cache-control": "no-store" } });
  if (!allow(`photos:${clientIp(request)}`, 40, 3_600_000)) return fail("Too many picture requests for now. Try again in a while.", 429);
  return q ? search(q) : fromLink(link);
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { track?: unknown } | null;
  const track = typeof body?.track === "string" ? body.track : "";
  if (!key() || !/^https:\/\/api\.unsplash\.com\/photos\/[A-Za-z0-9_-]+\/download(\?[^\s]*)?$/.test(track)) return new Response(null, { status: 204 });
  if (!allow(`photos:${clientIp(request)}`, 40, 3_600_000)) return new Response(null, { status: 204 });
  await fetch(track, { headers: unsplashHeaders(), signal: AbortSignal.timeout(6000) }).catch(() => null);
  return new Response(null, { status: 204 });
}
