// The studio's AI path: the same lookup as /api/research, then Claude searches
// the web and writes the deck. Streams one JSON object per line.
//
// Server settings (environment variables):
//   ANTHROPIC_API_KEY  required; without it this route reports itself unavailable
//   STUDIO_PASSCODE    optional; when set, a request must send the same passcode
import { timingSafeEqual } from "node:crypto";
import Anthropic from "@anthropic-ai/sdk";
import type { Research, ResearchEvent } from "../../templates/lib/research.ts";
import { research } from "../_lib/company-research.ts";
import { ndjson } from "../_lib/ndjson.ts";
import { allow, clientIp } from "../_lib/rate-limit.ts";
import { WRITER_MODEL, describeApiError, writeDeck, type WriterResult } from "../_lib/write-deck.ts";

export const runtime = "nodejs";
export const maxDuration = 300;

const PER_IP_PER_HOUR = 6;
const TOTAL_PER_DAY = 60;

const hasKey = () => !!process.env.ANTHROPIC_API_KEY?.trim();
const passcode = () => process.env.STUDIO_PASSCODE?.trim() ?? "";

function samePasscode(given: string, expected: string): boolean {
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

// Tells the studio whether to offer the AI option, and whether it needs a passcode.
export async function GET() {
  return Response.json({ available: hasKey(), passcode: !!passcode(), model: WRITER_MODEL }, { headers: { "cache-control": "no-store" } });
}

async function* generate(name: string, pick: string, website: string): AsyncGenerator<ResearchEvent> {
  let found: Research | null = null;
  for await (const event of research(name, pick, website)) {
    if (event.type === "result") found = event.research;
    else yield event;
  }
  if (!found) return; // the lookup already reported why

  let written: WriterResult = { deck: null, sources: found.sources, model: WRITER_MODEL, failure: "" };
  try {
    // Requests can run for a few minutes with web search; one retry is enough.
    const client = new Anthropic({ timeout: 240_000, maxRetries: 1 });
    yield { type: "step", id: "ai", label: "Asked Claude to research the company and write the deck", detail: "This takes a minute or two.", url: "", found: true };
    const steps = writeDeck(client, found);
    for (;;) {
      const next = await steps.next();
      if (next.done) {
        written = next.value;
        break;
      }
      yield next.value;
    }
  } catch (error) {
    console.error("studio: deck writing failed", error instanceof Anthropic.APIError ? `${error.status} ${error.name}: ${error.message}` : error);
    written.failure = describeApiError(error);
  }

  if (!written.deck) {
    yield { type: "step", id: "fallback", label: "Claude could not write the deck", detail: `${written.failure} The deck below is built from the lookup alone.`, url: "", found: false };
    yield { type: "result", research: found };
    return;
  }
  yield { type: "result", research: { ...found, sources: written.sources }, deck: written.deck, writer: written.model };
}

export async function POST(request: Request) {
  if (!hasKey()) return Response.json({ error: "The AI option is not set up on this server." }, { status: 503 });

  let body: Record<string, unknown>;
  try {
    const parsed: unknown = await request.json();
    body = parsed && typeof parsed === "object" ? (parsed as Record<string, unknown>) : {};
  } catch {
    return Response.json({ error: "Send the request as JSON." }, { status: 400 });
  }
  const field = (key: string, max: number) => (typeof body[key] === "string" ? (body[key] as string).trim().slice(0, max) : "");
  const name = field("name", 120);
  const pick = field("title", 200);
  const website = field("website", 300);
  if (!name && !website) return Response.json({ error: "Type a company name." }, { status: 400 });

  const ip = clientIp(request);
  const expected = passcode();
  if (expected) {
    // Wrong guesses are limited too, so the passcode cannot be found by trying.
    if (!allow(`pass:${ip}`, 12, 3_600_000)) return Response.json({ error: "Too many tries. Wait an hour." }, { status: 429 });
    if (!samePasscode(field("passcode", 200), expected)) return Response.json({ error: "That passcode is not right." }, { status: 401 });
  }
  if (!allow(`ip:${ip}`, PER_IP_PER_HOUR, 3_600_000) || !allow("all", TOTAL_PER_DAY, 86_400_000)) {
    return Response.json({ error: "The AI option has been used a lot just now. Try later, or untick it to use the plain lookup." }, { status: 429 });
  }
  return ndjson(generate(name, pick, website));
}
