"use client";

import { useEffect, useState } from "react";
import { sourcePaths, type Sources } from "./lib/assemble.ts";
import { TEMPLATE_ROOT, getTemplate } from "./lib/registry.ts";

const cache = new Map<string, Promise<Sources>>();

export function templateUrl(id: string, path = ""): string {
  return `${TEMPLATE_ROOT}/${id}/${path}`;
}

// Absolute URL of a template folder, for <base href> inside srcdoc frames
// (Chrome does not apply a root-relative <base> to images and stylesheets there).
// Call only in the browser.
export function absoluteTemplateUrl(id: string): string {
  return new URL(templateUrl(id), window.location.origin).href;
}

// Fetches shell.html, styles.css and the partials of a template, once per page load.
export function loadSources(id: string): Promise<Sources> {
  let p = cache.get(id);
  if (!p) {
    const t = getTemplate(id);
    if (!t) return Promise.reject(new Error(`Unknown template ${id}`));
    p = Promise.all(
      sourcePaths(t.files).map(async (path) => {
        const res = await fetch(templateUrl(id, path));
        if (!res.ok) throw new Error(`${path}: ${res.status}`);
        return [path, await res.text()] as const;
      })
    ).then((pairs) => Object.fromEntries(pairs));
    p.catch(() => cache.delete(id));
    cache.set(id, p);
  }
  return p;
}

export function useSources(id: string) {
  const [state, setState] = useState<{ sources: Sources | null; error: string | null }>({
    sources: null,
    error: null,
  });
  useEffect(() => {
    let live = true;
    loadSources(id).then(
      (sources) => live && setState({ sources, error: null }),
      (e: Error) => live && setState({ sources: null, error: e.message })
    );
    return () => {
      live = false;
    };
  }, [id]);
  return state;
}

export async function fetchBytes(url: string): Promise<Uint8Array> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: ${res.status}`);
  return new Uint8Array(await res.arrayBuffer());
}
