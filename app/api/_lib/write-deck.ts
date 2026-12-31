// Asks Claude to research a company on the web and write the deck, yielding a
// step for the studio's log as each search and the writing happen.
import Anthropic from "@anthropic-ai/sdk";
import {
  DECK_TOOL_DESCRIPTION,
  DECK_TOOL_NAME,
  DECK_TOOL_SCHEMA,
  SYSTEM_PROMPT,
  deckFromModel,
  mergeSources,
  userPrompt,
} from "../../templates/lib/ai-deck.ts";
import type { DeckBrief } from "../../templates/lib/brief.ts";
import type { Research, ResearchEvent, ResearchSource } from "../../templates/lib/research.ts";

export const WRITER_MODEL = "claude-opus-5-5";
const MAX_SEARCHES = 5;
const MAX_ROUNDS = 4; // resumed turns plus one reminder to hand the deck over
// Covers thinking, the searches' turn and the deck. Unused room costs nothing; a cut-off deck is paid for and lost.
const MAX_TOKENS = 64000;

type StreamParams = Parameters<Anthropic["beta"]["messages"]["stream"]>[0];
type Message = Anthropic.Beta.BetaMessage;
type StreamEvent = Anthropic.Beta.BetaRawMessageStreamEvent;

// The part of the SDK client this file uses, so a test can stand in for it.
export interface WriterClient {
  beta: { messages: { stream(params: StreamParams): AsyncIterable<StreamEvent> & { finalMessage(): Promise<Message> } } };
}

export interface WriterResult {
  deck: DeckBrief | null;
  sources: ResearchSource[];
  model: string; // the model that answered (a fallback model can differ from the one asked)
  failure: string; // why there is no deck, in words for the log
}

const step = (id: string, label: string, detail = "", url = "", found = true): ResearchEvent => ({ type: "step", id, label, detail, url, found });

const host = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
};

export async function* writeDeck(client: WriterClient, r: Research, now = new Date()): AsyncGenerator<ResearchEvent, WriterResult> {
  const tools: Anthropic.Beta.BetaToolUnion[] = [
    { type: "web_search_20260318", name: "web_search", max_uses: MAX_SEARCHES },
    // Not eager-streamed: the deck is small, and strict keeps its input valid against the schema.
    { name: DECK_TOOL_NAME, description: DECK_TOOL_DESCRIPTION, strict: true, input_schema: DECK_TOOL_SCHEMA as Anthropic.Beta.BetaTool.InputSchema },
  ];
  const messages: Anthropic.Beta.BetaMessageParam[] = [{ role: "user", content: userPrompt(r, now) }];
  const done = (failure: string, model = WRITER_MODEL): WriterResult => ({ deck: null, sources: r.sources, model, failure });
  let container: string | undefined;
  let tokens = 0;
  let reminded = false;

  for (let round = 0; round < MAX_ROUNDS; round++) {
    const stream = client.beta.messages.stream({
      model: WRITER_MODEL,
      max_tokens: MAX_TOKENS,
      // If the model declines the request, the API re-runs it on its default fallback model.
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      thinking: { type: "adaptive" },
      output_config: { effort: "medium" },
      system: [{ type: "text", text: SYSTEM_PROMPT, cache_control: { type: "ephemeral" } }],
      tools,
      messages,
      ...(container ? { container } : {}),
    });

    // Search queries arrive as JSON fragments; show each one when its block closes.
    const open = new Map<number, { name: string; json: string }>();
    for await (const event of stream) {
      if (event.type === "content_block_start") {
        const block = event.content_block;
        if (block.type === "server_tool_use") open.set(event.index, { name: block.name, json: "" });
        else if (block.type === "tool_use" && block.name === DECK_TOOL_NAME) yield step("write", "Claude is writing the deck");
      } else if (event.type === "content_block_delta" && event.delta.type === "input_json_delta") {
        const block = open.get(event.index);
        if (block) block.json += event.delta.partial_json;
      } else if (event.type === "content_block_stop") {
        const block = open.get(event.index);
        open.delete(event.index);
        if (block?.name === "web_search") {
          let query = "";
          try {
            const input: unknown = JSON.parse(block.json || "{}");
            if (input && typeof input === "object" && "query" in input && typeof input.query === "string") query = input.query;
          } catch {
            // An unreadable fragment only costs the log line.
          }
          yield step("search", query ? `Claude searched the web for “${query.slice(0, 120)}”` : "Claude searched the web");
        } else if (block?.name === "code_execution") {
          // This web search version can run its searches from code, to filter the results.
          yield step("search", "Claude searched the web and filtered the results");
        }
      }
    }

    const message = await stream.finalMessage();
    tokens += message.usage.input_tokens + message.usage.output_tokens + (message.usage.cache_read_input_tokens ?? 0) + (message.usage.cache_creation_input_tokens ?? 0);

    const hosts = new Set<string>();
    for (const block of message.content) {
      if (block.type !== "web_search_tool_result" || !Array.isArray(block.content)) continue;
      for (const result of block.content) if (result.type === "web_search_result") hosts.add(host(result.url));
    }
    hosts.delete("");
    if (hosts.size) yield step("read", `Claude read results from ${hosts.size} sites`, [...hosts].slice(0, 8).join(", "));

    if (message.stop_reason === "refusal") return done("Claude declined to write about this company.", message.model);
    if (message.stop_reason === "max_tokens") return done("The deck was cut off before it was finished.", message.model);

    if (message.stop_reason === "pause_turn") {
      // The server paused a long turn: send its content back unchanged and it resumes.
      messages.push({ role: "assistant", content: message.content });
      container = message.container?.id ?? container;
      continue;
    }

    const call = message.content.find((b): b is Anthropic.Beta.BetaToolUseBlock => b.type === "tool_use" && b.name === DECK_TOOL_NAME);
    if (call) {
      const deck = deckFromModel(call.input, r, now);
      if (!deck) return done("Claude's deck had no usable slides.", message.model);
      const input = call.input as { sources?: unknown };
      yield step("tokens", `Claude finished: ${deck.sections.reduce((n, s) => n + s.slides.length, 0)} slides`, `About ${Math.round(tokens / 1000)}k tokens used.`);
      return { deck, sources: mergeSources(input.sources, r.sources), model: message.model, failure: "" };
    }

    // It answered in prose. Ask once for the tool call; a forced tool call is not available on this model.
    if (reminded) break;
    reminded = true;
    messages.push({ role: "assistant", content: message.content });
    messages.push({ role: "user", content: `Call ${DECK_TOOL_NAME} now with the finished deck.` });
    container = message.container?.id ?? container;
  }
  return done("Claude did not hand over a deck.");
}

// What went wrong with the API, in words for the log. No key or account detail is shown.
export function describeApiError(error: unknown): string {
  if (error instanceof Anthropic.AuthenticationError) return "The API key was rejected. Check ANTHROPIC_API_KEY on the server.";
  if (error instanceof Anthropic.PermissionDeniedError) return "This API key is not allowed to use the model or web search.";
  if (error instanceof Anthropic.RateLimitError) return "The API is rate limited right now. Try again in a minute.";
  if (error instanceof Anthropic.BadRequestError) return "The API rejected the request.";
  if (error instanceof Anthropic.APIConnectionError) return "The API could not be reached.";
  if (error instanceof Anthropic.APIError) return `The API returned an error (${error.status ?? "unknown"}).`;
  return "Something went wrong while Claude was writing.";
}
