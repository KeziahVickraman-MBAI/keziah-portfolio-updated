"use client";

import Link from "next/link";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useSearchParams } from "next/navigation";
import { defaultBrief, validateBrief, type Brief } from "../lib/brief.ts";
import { buildKickoff } from "../lib/prompt.ts";
import { getTemplate } from "../lib/registry.ts";
import { BriefForm } from "./BriefForm";
import { SchemaEditor } from "./SchemaEditor";
import { Preview } from "./Preview";
import { Outputs } from "./Outputs";
import { clearSeedLogo, dataUrlToFile, getCustomTemplate, logoPath, peekSeedLogo } from "../drafts";
import { briefFor, coverPathOf, hasReport, isRemotePhoto, reportDraftId, reportFor, reportThemeOf, themeOf, type CustomTemplate } from "../lib/custom.ts";
import { REPORT_TEMPLATE } from "../lib/report-from-deck.ts";
import styles from "./builder.module.css";

export interface UploadedImage {
  file: File;
  url: string; // object URL for the preview
  path: string; // where it goes in the zip, e.g. "assets/logo.png"
}
export type Uploads = { logo?: UploadedImage; coverImage?: UploadedImage };
export type Update = (fn: (draft: Brief) => void) => void;

const storageKey = (id: string) => `templates:brief:v2:${id}`;

function loadDraft(draftId: string): Brief | null {
  try {
    const raw = localStorage.getItem(storageKey(draftId));
    if (!raw) return null;
    const r = validateBrief(JSON.parse(raw));
    if (!r.ok) return null;
    // Uploaded images are not kept between visits.
    r.brief.brand.logo = null;
    // A picture that lives on its own site (Unsplash) is still there next time.
    if (!isRemotePhoto(r.brief.brand.coverImage)) r.brief.brand.coverImage = null;
    return r.brief;
  } catch {
    return null;
  }
}

// The cover picture saved with a studio template: a file for the zip when it was uploaded or
// read from a link, or left at its own address when it is an Unsplash picture.
function coverUpload(custom: CustomTemplate | null | undefined, b: Brief): Uploads {
  if (!custom?.cover) return {};
  if (custom.cover.credit && !b.brand.coverCredit) b.brand.coverCredit = custom.cover.credit;
  const path = coverPathOf(custom.cover);
  b.brand.coverImage = path;
  if (isRemotePhoto(custom.cover.url)) return {};
  const file = dataUrlToFile(custom.cover.url);
  if (!file) {
    b.brand.coverImage = null;
    return {};
  }
  return { coverImage: { file, url: URL.createObjectURL(file), path } };
}

const noop = () => () => {};

// The draft lives in localStorage, so the builder renders on the client only.
export function Builder({ id }: { id: string }) {
  const isClient = useSyncExternalStore(noop, () => true, () => false);
  const loading = <p className={styles.hint}>Loading the builder</p>;
  if (!isClient) return loading;
  return (
    <Suspense fallback={loading}>
      <WithParams id={id} />
    </Suspense>
  );
}

// The deck as it stands in the builder, for the report made from it.
function deckDraft(c: CustomTemplate) {
  const d = loadDraft(c.id);
  return d && d.kind === "deck" && d.template === c.base ? d : null;
}

// A template saved in the studio opens as /templates/<base>?t=<custom id>,
// and its report as /templates/brand-report?t=<the same id>.
// useSearchParams, not window.location: on client navigation the URL updates after render.
function WithParams({ id }: { id: string }) {
  const t = useSearchParams().get("t");
  return <BuilderInner key={t ?? ""} id={id} customId={t} />;
}

function BuilderInner({ id, customId }: { id: string; customId: string | null }) {
  const template = getTemplate(id)!;
  const [custom] = useState<CustomTemplate | null>(() => {
    const c = customId ? getCustomTemplate(customId) : null;
    if (!c) return null;
    return c.base === id || (id === REPORT_TEMPLATE && hasReport(c)) ? c : null;
  });
  // spun: this is the report made from a saved deck.
  const spun = !!custom && custom.base !== id;
  const draftId = custom ? (spun ? reportDraftId(custom.id) : custom.id) : id;
  const theme = useMemo(() => (custom ? (spun ? reportThemeOf(custom) : themeOf(custom)) : null), [custom, spun]);
  const fresh = useCallback(
    () => (custom ? (spun ? reportFor(custom, deckDraft(custom)) : briefFor(custom)) : defaultBrief(id)),
    [custom, spun, id]
  );
  const [initial] = useState(() => {
    const b = loadDraft(draftId) ?? fresh();
    const file = peekSeedLogo(id) ?? (custom?.logo ? dataUrlToFile(custom.logo) : null);
    let ups: Uploads = {};
    if (file) {
      const path = logoPath(file);
      ups = { logo: { file, url: URL.createObjectURL(file), path } };
      b.brand.logo = path;
    }
    ups = { ...ups, ...coverUpload(custom, b) };
    return { brief: b, uploads: ups };
  });
  const [brief, setBrief] = useState<Brief>(initial.brief);
  const [mode, setMode] = useState<"form" | "schema">("form");
  const [uploads, setUploads] = useState<Uploads>(initial.uploads);
  useEffect(() => clearSeedLogo(id), [id]);
  const [promptOverride, setPromptOverride] = useState<string | null>(null);

  // Save, debounced.
  useEffect(() => {
    const t = setTimeout(() => {
      try {
        localStorage.setItem(storageKey(draftId), JSON.stringify(brief));
      } catch {
        /* storage full or blocked */
      }
    }, 400);
    return () => clearTimeout(t);
  }, [brief, draftId]);

  // Revoke object URLs when they are replaced. (Not on unmount: React's development
  // mode mounts twice, and the browser frees them when the page closes.)
  const urls = useRef<string[]>([]);
  useEffect(() => {
    const now = [uploads.logo?.url, uploads.coverImage?.url].filter(Boolean) as string[];
    urls.current.filter((u) => !now.includes(u)).forEach((u) => URL.revokeObjectURL(u));
    urls.current = now;
  }, [uploads]);

  const update: Update = useCallback((fn) => {
    setBrief((prev) => {
      const next = structuredClone(prev);
      fn(next);
      return next;
    });
  }, []);

  const replace = useCallback((b: Brief) => setBrief(b), []);

  const reset = () => {
    const ask = spun
      ? "Rebuild the report from the deck as it is now? Your changes to the report will be lost."
      : "Reset the form to the example? Your changes on this template will be lost.";
    if (!window.confirm(ask)) return;
    localStorage.removeItem(storageKey(draftId));
    const b = fresh();
    const file = custom?.logo ? dataUrlToFile(custom.logo) : null;
    if (file) {
      const path = logoPath(file);
      b.brand.logo = path;
      setUploads({ logo: { file, url: URL.createObjectURL(file), path }, ...coverUpload(custom, b) });
    } else setUploads(coverUpload(custom, b));
    setBrief(b);
    setPromptOverride(null);
  };

  const generatedPrompt = useMemo(() => buildKickoff(brief), [brief]);

  return (
    <div className={styles.layout}>
      <a href="#tp-preview" className={styles.jump}>
        Jump to preview
      </a>
      <div className={styles.left}>
        <h2 className="sr-only">Edit the brief</h2>
        {custom && (
          <p className={styles.customNote}>
            <span className={styles.customDots} aria-hidden="true">
              {[custom.palette.primary, custom.palette.secondary, custom.palette.tertiary].map((h) => (
                <span key={h} style={{ background: h }} />
              ))}
            </span>
            {spun ? "Report made from your deck: " : "Your template: "}
            <strong>{custom.name}</strong> ·{" "}
            {spun ? (
              <Link href={`/templates/${custom.base}?t=${custom.id}`}>Back to the deck</Link>
            ) : (
              hasReport(custom) && (
                <>
                  <Link
                    href={`/templates/${REPORT_TEMPLATE}?t=${custom.id}`}
                    onClick={() => {
                      // The report reads the deck's draft, so store it now and not after the usual pause.
                      try {
                        localStorage.setItem(storageKey(draftId), JSON.stringify(brief));
                      } catch {
                        /* storage full or blocked */
                      }
                    }}
                  >
                    Make a report from this deck
                  </Link>{" "}
                  ·{" "}
                </>
              )
            )}
            {!spun && <Link href="/templates/studio">Studio</Link>}
            {spun && (
              <span className={styles.customHint}>
                It was made from the deck when you first opened it. If the deck has changed since, use &ldquo;Rebuild from the
                deck&rdquo;.
              </span>
            )}
          </p>
        )}
        <div className={styles.modeBar}>
          <div className={styles.toggle} role="group" aria-label="Edit with">
            <button type="button" aria-pressed={mode === "form"} onClick={() => setMode("form")}>
              Quick form
            </button>
            <button type="button" aria-pressed={mode === "schema"} onClick={() => setMode("schema")}>
              Schema
            </button>
          </div>
          <button type="button" className={styles.linkButton} onClick={reset}>
            {spun ? "Rebuild from the deck" : "Reset to example"}
          </button>
        </div>
        {mode === "form" ? (
          <BriefForm
            template={template}
            defaultAccent={theme?.accent ?? template.defaultAccent}
            brief={brief}
            update={update}
            uploads={uploads}
            setUploads={setUploads}
          />
        ) : (
          <SchemaEditor brief={brief} onValid={replace} />
        )}
      </div>
      <div className={styles.right}>
        <Preview template={template} brief={brief} uploads={uploads} theme={theme} />
        <Outputs
          theme={theme}
          template={template}
          brief={brief}
          uploads={uploads}
          prompt={promptOverride ?? generatedPrompt}
          edited={promptOverride !== null}
          onPromptChange={setPromptOverride}
          onRegenerate={() => setPromptOverride(null)}
        />
      </div>
    </div>
  );
}
