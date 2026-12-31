// A small placeholder filler for the template files in public/template-src.
//
//   {{name}}                    value, HTML-escaped ("a.b" reads a nested field)
//   {{#each list}} … {{/each}}  repeat; inside, the item's fields, {{this}}, {{@index}} (1-based)
//   {{#if name}} … {{/if}}      kept for a non-empty string, a non-empty array, a number or true
//   {{{name}}}                  raw HTML, only for names passed in `raw` by the code
//
// Blocks nest to any depth. A name is looked up on the current item first,
// then on each enclosing scope.

export type Values = Record<string, unknown>;

export function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

type Node =
  | { kind: "text"; text: string }
  | { kind: "var"; name: string }
  | { kind: "raw"; name: string }
  | { kind: "each" | "if"; name: string; children: Node[] };

const TOKEN = /\{\{\{\s*([\w.@]+)\s*\}\}\}|\{\{\s*(#each|#if|\/each|\/if)?\s*([\w.@]*)\s*\}\}/g;

function parse(src: string): Node[] {
  const root: Node[] = [];
  const stack: { kind: "each" | "if"; children: Node[] }[] = [];
  let current = root;
  let last = 0;
  for (const m of src.matchAll(TOKEN)) {
    const at = m.index ?? 0;
    if (at > last) current.push({ kind: "text", text: src.slice(last, at) });
    last = at + m[0].length;
    if (m[1]) {
      current.push({ kind: "raw", name: m[1] });
      continue;
    }
    const tag = m[2];
    const name = m[3];
    if (tag === "#each" || tag === "#if") {
      const node: Node = { kind: tag === "#each" ? "each" : "if", name, children: [] };
      current.push(node);
      stack.push({ kind: node.kind as "each" | "if", children: current });
      current = (node as { children: Node[] }).children;
    } else if (tag === "/each" || tag === "/if") {
      const open = stack.pop();
      if (!open) {
        current.push({ kind: "text", text: m[0] });
        continue;
      }
      current = open.children;
    } else if (name) {
      current.push({ kind: "var", name });
    } else {
      current.push({ kind: "text", text: m[0] });
    }
  }
  if (last < src.length) current.push({ kind: "text", text: src.slice(last) });
  return root;
}

function lookup(scopes: unknown[], name: string): unknown {
  const parts = name.split(".");
  for (let i = scopes.length - 1; i >= 0; i--) {
    const scope = scopes[i];
    if (name === "this") return scope;
    if (scope && typeof scope === "object" && parts[0] in (scope as object)) {
      let v: unknown = scope;
      for (const p of parts) {
        if (v && typeof v === "object" && p in (v as object)) v = (v as Values)[p];
        else return undefined;
      }
      return v;
    }
  }
  return undefined;
}

function truthy(v: unknown): boolean {
  if (Array.isArray(v)) return v.length > 0;
  if (typeof v === "string") return v.trim().length > 0;
  if (typeof v === "number") return true;
  return v === true || (!!v && typeof v === "object");
}

function render(nodes: Node[], scopes: unknown[], raw: Record<string, string>): string {
  let out = "";
  for (const n of nodes) {
    if (n.kind === "text") out += n.text;
    else if (n.kind === "var") {
      const v = lookup(scopes, n.name);
      out += v === undefined || v === null || typeof v === "object" ? "" : escapeHtml(v);
    } else if (n.kind === "raw") out += raw[n.name] ?? "";
    else if (n.kind === "if") {
      if (truthy(lookup(scopes, n.name))) out += render(n.children, scopes, raw);
    } else {
      const list = lookup(scopes, n.name);
      if (!Array.isArray(list)) continue;
      list.forEach((item, i) => {
        const frame =
          item && typeof item === "object"
            ? { ...(item as Values), "@index": i + 1 }
            : { this: item, "@index": i + 1 };
        // A string item is still reachable as {{this}}.
        const scopesForItem = [...scopes, frame];
        if (!(item && typeof item === "object")) scopesForItem.push(item);
        out += render(n.children, scopesForItem, raw);
      });
    }
  }
  return out;
}

const cache = new Map<string, Node[]>();

export function fillTemplate(
  html: string,
  values: Values,
  raw: Record<string, string> = {}
): string {
  let tree = cache.get(html);
  if (!tree) {
    tree = parse(html);
    if (cache.size > 200) cache.clear();
    cache.set(html, tree);
  }
  return render(tree, [values], raw);
}
