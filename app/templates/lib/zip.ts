import { buildDocument, type Sources } from "./assemble.ts";
import { derive, type Brief } from "./brief.ts";
import type { Theme } from "./theme.ts";
import { isRemotePhoto } from "./custom.ts";

export interface Upload {
  path: string; // e.g. "assets/logo.png"
  bytes: Uint8Array;
}

const enc = new TextEncoder();

// fetched: every file listed in the template's registry entry, by path, as bytes.
// shared: the CLAUDE.md and README.md to use, already chosen by kind.
export function buildZipFiles(
  brief: Brief,
  fetched: Record<string, Uint8Array>,
  shared: { claude: string; readme: string },
  uploads: Upload[],
  kickoff: string,
  theme?: Theme | null
): Record<string, Uint8Array> {
  const d = derive(brief);
  const sources: Sources = {};
  const dec = new TextDecoder();
  for (const [p, bytes] of Object.entries(fetched)) {
    if (p === "shell.html" || p === "styles.css" || p.startsWith("partials/")) sources[p] = dec.decode(bytes);
  }
  const root = `${d.slug}/`;
  const files: Record<string, Uint8Array> = {};
  for (const [p, bytes] of Object.entries(fetched)) {
    if (p === "shell.html" || p.startsWith("partials/")) continue;
    files[root + p] = bytes;
  }
  for (const u of uploads) files[root + u.path] = u.bytes;
  const forZip: Brief = {
    ...brief,
    brand: {
      ...brief.brand,
      logo: uploads.find((u) => u.path.startsWith("assets/logo")) ? brief.brand.logo : null,
      // A picture file in the zip, or a picture that stays on its own site (Unsplash asks for that).
      coverImage:
        uploads.find((u) => u.path.startsWith("assets/cover")) || isRemotePhoto(brief.brand.coverImage) ? brief.brand.coverImage : null,
    },
  };
  files[root + "index.html"] = enc.encode(buildDocument(forZip, sources, { theme }));
  files[root + "brief.json"] = enc.encode(JSON.stringify(forZip, null, 2) + "\n");
  files[root + "KICKOFF.md"] = enc.encode(kickoff);
  files[root + "CLAUDE.md"] = enc.encode(shared.claude);
  files[root + "README.md"] = enc.encode(shared.readme);
  return files;
}

const STORE = /\.(woff2?|ttf|otf|png|jpe?g|webp|gif|avif)$/i;

export async function zipFiles(files: Record<string, Uint8Array>): Promise<Blob> {
  const { zip } = await import("fflate");
  const input: Record<string, [Uint8Array, { level: 0 | 6 }]> = {};
  for (const [p, bytes] of Object.entries(files)) input[p] = [bytes, { level: STORE.test(p) ? 0 : 6 }];
  const data = await new Promise<Uint8Array>((resolve, reject) =>
    zip(input, (err, out) => (err ? reject(err) : resolve(out)))
  );
  return new Blob([data as BlobPart], { type: "application/zip" });
}
