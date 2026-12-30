// Development helper: build a template folder into a static site you can open or serve.
//
//   node app/templates/lib/dev/render.ts <template-id> <out-dir> [--stress] [--brief file.json] [--preview]
//
// Writes <out-dir>/index.html with every file of the template copied next to it.
// --stress uses long text and the maximum number of sections, slides and people.
// --preview also writes preview.html (the script-free preview document).
import { cpSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { buildDocument } from "../assemble.ts";
import { defaultBrief, validateBrief, type Brief } from "../brief.ts";
import { getTemplate } from "../registry.ts";
import { stressBrief } from "./stress.ts";

const [id, outDir, ...rest] = process.argv.slice(2);
if (!id || !outDir) {
  console.error("Usage: node app/templates/lib/dev/render.ts <template-id> <out-dir> [--stress] [--brief file.json] [--preview]");
  process.exit(1);
}
const template = getTemplate(id);
if (!template) {
  console.error(`Unknown template ${id}`);
  process.exit(1);
}
const root = join(process.cwd(), "public/template-src", id);

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : [relative(root, p)];
  });
}

const files = walk(root).filter((f) => !f.startsWith(".") && !f.includes("/.") && f !== ".DS_Store");
const sources: Record<string, string> = {};
for (const f of files) if (/\.(html|css)$/.test(f)) sources[f] = readFileSync(join(root, f), "utf8");

let brief: Brief = defaultBrief(id);
const briefIdx = rest.indexOf("--brief");
if (briefIdx >= 0) {
  const r = validateBrief(JSON.parse(readFileSync(rest[briefIdx + 1], "utf8")));
  if (!r.ok) {
    console.error(r.errors);
    process.exit(1);
  }
  brief = r.brief;
}
if (rest.includes("--stress")) brief = stressBrief(id);

mkdirSync(outDir, { recursive: true });
for (const f of files) {
  if (f.startsWith("partials/") || f === "shell.html") continue;
  mkdirSync(join(outDir, f, ".."), { recursive: true });
  cpSync(join(root, f), join(outDir, f));
}
writeFileSync(join(outDir, "index.html"), buildDocument(brief, sources));
if (rest.includes("--preview")) writeFileSync(join(outDir, "preview.html"), buildDocument(brief, sources, { preview: true }));
writeFileSync(join(outDir, "brief.json"), JSON.stringify(brief, null, 2));

const listed = new Set(template.files);
const unlisted = files.filter((f) => !listed.has(f) && !f.startsWith("thumbs/"));
const gone = template.files.filter((f) => !files.includes(f));
if (unlisted.length || gone.length) {
  console.warn("Registry `files` is out of date.");
  if (unlisted.length) console.warn("  In the folder, not listed:", unlisted.join(", "));
  if (gone.length) console.warn("  Listed, not in the folder:", gone.join(", "));
}
console.log(`Wrote ${join(outDir, "index.html")}`);
