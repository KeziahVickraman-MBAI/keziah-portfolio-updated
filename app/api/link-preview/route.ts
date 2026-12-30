// Reads a public web page's own title, description, theme colour and icon,
// for the template generator on /templates.
import { guessName, parseMeta } from "../../templates/lib/meta.ts";
import { MAX_HTML, Refused, iconDataUrl, readCapped, safeFetch } from "../_lib/safe-fetch.ts";

export const runtime = "nodejs";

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
