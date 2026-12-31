import { test } from "node:test";
import assert from "node:assert/strict";
import { DECK_TOOL_NAME, DECK_TOOL_SCHEMA, deckFromModel, mergeSources, userPrompt } from "./ai-deck.ts";
import { validateBrief } from "./brief.ts";
import type { Research } from "./research.ts";
import { writeDeck, type WriterClient } from "../../api/_lib/write-deck.ts";

const r: Research = {
  name: "Acme",
  description: "singaporean company",
  summary: "Acme is a company.",
  wikiUrl: "https://en.wikipedia.org/wiki/Acme",
  wikidataUrl: "",
  website: "https://acme.example/",
  themeColor: "",
  logo: "",
  logoSource: "",
  facts: [{ label: "Founded", value: "2010", note: "" }],
  numbers: [],
  timeline: [],
  offerings: [],
  sources: [{ title: "Wikipedia: Acme", url: "https://en.wikipedia.org/wiki/Acme" }],
  others: [],
};

const slide = (over: Record<string, unknown>) => ({ layout: "cards", headline: "", lead: "", points: [], items: [], columns: [], rows: [], source: "", ...over });
const answer = () => ({
  cover: { eyebrow: "Company profile", title: "Acme: payments first", emphasis: "payments first", subtitle: "Where the money comes from" },
  agendaTagline: "Four parts",
  keyMessage: "Payments now carry the company.",
  sections: [
    {
      title: "How it makes money",
      note: "Segments",
      slides: [
        slide({ layout: "stats", headline: "Payments bring in most of the revenue", items: [{ label: "US$2.8B", title: "Revenue", text: "FY2024" }], source: "Source: Acme annual report" }),
        slide({ layout: "table", headline: "Acme trails one rival on scale", columns: ["", "Acme", "Rival"], rows: [["Revenue", "US$2.8B", "US$4B"]] }),
        slide({ layout: "hologram", headline: "Not a layout", lead: "x" }),
        slide({ layout: "cards", headline: "", items: [{ label: "", title: "No headline", text: "" }] }),
        slide({ layout: "list", headline: "Empty slide" }),
      ],
    },
    { title: "Empty section", note: "", slides: [] },
  ],
  closing: { line: "", note: "" },
  sources: [
    { title: "Acme annual report <script>", url: "https://acme.example/ar" },
    { title: "Bad", url: "javascript:alert(1)" },
    { title: "Dup", url: "https://en.wikipedia.org/wiki/Acme" },
  ],
});

test("the tool schema is strict all the way down", () => {
  const walk = (node: unknown): void => {
    if (!node || typeof node !== "object") return;
    const o = node as Record<string, unknown>;
    if (o.type === "object") {
      assert.equal(o.additionalProperties, false);
      assert.deepEqual(o.required, Object.keys(o.properties as object));
    }
    Object.values(o).forEach(walk);
  };
  walk(DECK_TOOL_SCHEMA);
  assert.match(userPrompt(r, new Date("2026-12-31")), /Today is 2026-12-31/);
});

test("a model's answer becomes a valid deck; unusable parts are dropped", () => {
  const deck = deckFromModel(answer(), r, new Date("2026-12-31"));
  assert.ok(deck);
  assert.ok(validateBrief(deck).ok);
  assert.deepEqual(deck.sections.map((s) => s.slides.map((x) => x.layout)), [["stats", "table"], ["list"]]);
  const tbl = deck.sections[0].slides[1].content!;
  assert.deepEqual(tbl.columns, ["", "Acme", "Rival"]);
  assert.equal(tbl.columns.length, tbl.rows[0].length);
  assert.equal(deck.cover.emphasis, "payments first");
  assert.equal(deck.closing.line, "Thank you");
  const sources = deck.sections[1].slides[0].content?.points ?? [];
  assert.equal(sources.length, 2);
  assert.ok(!sources.join(" ").includes("javascript:"));
  // more than a slide holds is dropped, and a layout keeps only its own fields
  const big = answer();
  const many = Array.from({ length: 9 }, (_, i) => ({ label: `L${i}`, title: `T${i}`, text: "x".repeat(400) }));
  big.sections[0].slides = [
    slide({ layout: "stats", headline: "Stats", items: many, points: ["stray"], rows: [["stray"]] }),
    slide({ layout: "timeline", headline: "Timeline", items: many }),
    slide({ layout: "table", headline: "Table", columns: ["a", "b"], rows: [["r", "1", "2"], ["s", "3"]] }),
  ];
  const capped = deckFromModel(big, r)!.sections[0].slides.map((x) => x.content!);
  assert.equal(capped[0].items.length, 4);
  assert.deepEqual([capped[0].points, capped[0].rows], [[], []]);
  assert.equal(capped[1].items.length, 5);
  assert.ok(capped[1].items[0].text.length <= 150);
  assert.deepEqual(capped[2].columns, []); // two headers cannot label three columns
  assert.deepEqual(capped[2].rows[1], ["s", "3", ""]);
  assert.equal(deckFromModel({ sections: [] }, r), null);
  assert.equal(deckFromModel("nope", r), null);
  assert.equal(mergeSources([{ title: "", url: "https://a.example/x" }], []).at(0)?.title, "a.example");
});

// Stands in for the API: each round is the events a stream yields and its final message.
function fakeClient(rounds: { events: unknown[]; message: Record<string, unknown> }[]) {
  const calls: Record<string, unknown>[] = [];
  const client = {
    beta: {
      messages: {
        stream(params: Record<string, unknown>) {
          calls.push(structuredClone(params));
          const round = rounds[calls.length - 1];
          return {
            async *[Symbol.asyncIterator]() {
              yield* round.events;
            },
            finalMessage: async () => ({ model: "claude-opus-5-5", usage: { input_tokens: 1000, output_tokens: 500 }, container: null, ...round.message }),
          };
        },
      },
    },
  } as unknown as WriterClient;
  return { client, calls };
}

async function run(client: WriterClient) {
  const steps: string[] = [];
  const it = writeDeck(client, r, new Date("2026-12-31"));
  for (;;) {
    const n = await it.next();
    if (n.done) return { steps, result: n.value };
    if (n.value.type === "step") steps.push(n.value.label);
  }
}

const searchEvents = [
  { type: "content_block_start", index: 0, content_block: { type: "server_tool_use", name: "web_search", id: "s1", input: {} } },
  { type: "content_block_delta", index: 0, delta: { type: "input_json_delta", partial_json: '{"query": "Acme FY2024' } },
  { type: "content_block_delta", index: 0, delta: { type: "input_json_delta", partial_json: ' results"}' } },
  { type: "content_block_stop", index: 0 },
];
const searchBlocks = [
  { type: "server_tool_use", name: "web_search", id: "s1", input: { query: "Acme FY2024 results" } },
  { type: "web_search_tool_result", tool_use_id: "s1", content: [{ type: "web_search_result", url: "https://www.acme.example/ar", title: "AR" }] },
];
const deckCall = { type: "tool_use", id: "t1", name: DECK_TOOL_NAME, input: answer() };

test("the writer shows searches, resumes a paused turn and returns the deck", async () => {
  const { client, calls } = fakeClient([
    { events: searchEvents, message: { stop_reason: "pause_turn", content: searchBlocks, container: { id: "c1" } } },
    { events: [{ type: "content_block_start", index: 0, content_block: { type: "tool_use", name: DECK_TOOL_NAME, id: "t1", input: {} } }], message: { stop_reason: "tool_use", content: [deckCall] } },
  ]);
  const { steps, result } = await run(client);
  assert.deepEqual(steps, ["Claude searched the web for “Acme FY2024 results”", "Claude read results from 1 sites", "Claude is writing the deck", "Claude finished: 3 slides"]);
  assert.ok(result.deck);
  assert.equal(result.failure, "");
  assert.equal(result.sources[0].url, "https://acme.example/ar");
  // the request: current model, adaptive thinking, no forced tool choice, strict tool, capped searches
  const first = calls[0] as { model: string; thinking: unknown; tool_choice?: unknown; tools: { name: string; strict?: boolean; max_uses?: number; type?: string }[]; fallbacks: unknown };
  assert.equal(first.model, "claude-opus-5-5");
  assert.deepEqual(first.thinking, { type: "adaptive" });
  assert.equal(first.tool_choice, undefined);
  assert.equal(first.fallbacks, "default");
  assert.equal(first.tools.find((t) => t.name === "web_search")?.type, "web_search_20260318");
  assert.equal(first.tools.find((t) => t.name === DECK_TOOL_NAME)?.strict, true);
  // the resumed request carries the paused content unchanged and the container
  const second = calls[1] as { messages: { role: string; content: unknown }[]; container?: string };
  assert.equal(second.messages.length, 2);
  assert.deepEqual(second.messages[1], { role: "assistant", content: searchBlocks });
  assert.equal(second.container, "c1");
});

test("the writer reminds once, and reports refusals and prose-only answers", async () => {
  const prose = { stop_reason: "end_turn", content: [{ type: "text", text: "Here is a deck in words." }] };
  const reminded = fakeClient([{ events: [], message: prose }, { events: [], message: { stop_reason: "tool_use", content: [deckCall] } }]);
  const ok = await run(reminded.client);
  assert.ok(ok.result.deck);
  assert.equal((reminded.calls[1] as { messages: unknown[] }).messages.length, 3);

  const never = await run(fakeClient([{ events: [], message: prose }, { events: [], message: prose }]).client);
  assert.equal(never.result.deck, null);
  assert.match(never.result.failure, /did not hand over/);

  const refused = await run(fakeClient([{ events: [], message: { stop_reason: "refusal", content: [] } }]).client);
  assert.equal(refused.result.deck, null);
  assert.match(refused.result.failure, /declined/);
});
