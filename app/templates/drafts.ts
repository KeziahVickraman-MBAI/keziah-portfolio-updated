"use client";

import { validateBrief, type Brief } from "./lib/brief.ts";
import { reportDraftId, validateCustom, type CustomTemplate } from "./lib/custom.ts";

export const draftKey = (id: string) => `templates:brief:v2:${id}`;
export const seedLogoKey = (id: string) => `templates:seed-logo:${id}`;

export function readDraft(id: string): Brief | null {
  try {
    const raw = localStorage.getItem(draftKey(id));
    if (!raw) return null;
    const r = validateBrief(JSON.parse(raw));
    return r.ok ? r.brief : null;
  } catch {
    return null;
  }
}

export function saveDraft(id: string, brief: Brief) {
  try {
    localStorage.setItem(draftKey(id), JSON.stringify(brief));
  } catch {
    /* storage full or blocked */
  }
}

const EXT: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/svg+xml": "svg",
  "image/x-icon": "ico",
  "image/vnd.microsoft.icon": "ico",
};

export function clearSeedLogo(id: string) {
  try {
    sessionStorage.removeItem(seedLogoKey(id));
  } catch {
    /* ignore */
  }
}

// A logo found by the generator, handed to the builder through sessionStorage.
// Read it here; clear it with clearSeedLogo once the builder has mounted.
export function peekSeedLogo(id: string): File | null {
  try {
    const data = sessionStorage.getItem(seedLogoKey(id));
    return data ? dataUrlToFile(data) : null;
  } catch {
    return null;
  }
}

export function dataUrlToFile(data: string): File | null {
  try {
    const m = data.match(/^data:([^;]+);base64,(.*)$/);
    if (!m || !EXT[m[1]]) return null;
    const bin = atob(m[2]);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new File([bytes], `logo.${EXT[m[1]]}`, { type: m[1] });
  } catch {
    return null;
  }
}

export function logoPath(file: File): string {
  return `assets/logo.${EXT[file.type] ?? "png"}`;
}

// ---------------------------------------------------------------- studio templates

const CUSTOM_KEY = "templates:custom:v1";

export function readCustomTemplates(): CustomTemplate[] {
  try {
    const raw = JSON.parse(localStorage.getItem(CUSTOM_KEY) ?? "[]");
    return Array.isArray(raw) ? raw.map(validateCustom).filter((c): c is CustomTemplate => !!c) : [];
  } catch {
    return [];
  }
}

export function getCustomTemplate(id: string): CustomTemplate | null {
  return readCustomTemplates().find((c) => c.id === id) ?? null;
}

// Returns false when the browser refuses to store it (usually storage full).
export function saveCustomTemplate(c: CustomTemplate): boolean {
  try {
    const all = readCustomTemplates().filter((x) => x.id !== c.id);
    localStorage.setItem(CUSTOM_KEY, JSON.stringify([c, ...all].slice(0, 30)));
    return true;
  } catch {
    return false;
  }
}

export function deleteCustomTemplate(id: string) {
  try {
    localStorage.setItem(CUSTOM_KEY, JSON.stringify(readCustomTemplates().filter((x) => x.id !== id)));
    localStorage.removeItem(draftKey(id));
    localStorage.removeItem(draftKey(reportDraftId(id)));
  } catch {
    /* ignore */
  }
}
