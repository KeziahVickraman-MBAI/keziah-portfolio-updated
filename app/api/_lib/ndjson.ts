// A streamed response with one JSON object per line, fed by an async generator.
import type { ResearchEvent } from "../../templates/lib/research.ts";

export function ndjson(events: AsyncGenerator<ResearchEvent>): Response {
  const encoder = new TextEncoder();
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
