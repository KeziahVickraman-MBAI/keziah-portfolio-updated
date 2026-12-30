// Streams the studio's company lookup, one JSON object per line, so the page
// can show each step as it happens. No model is involved: see ../generate for that.
import { research } from "../_lib/company-research.ts";
import { ndjson } from "../_lib/ndjson.ts";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const name = (params.get("name") ?? "").trim().slice(0, 120);
  const pick = (params.get("title") ?? "").trim().slice(0, 200);
  const website = (params.get("website") ?? "").trim().slice(0, 300);
  if (!name && !website) return Response.json({ error: "Type a company name." }, { status: 400 });
  return ndjson(research(name, pick, website));
}
