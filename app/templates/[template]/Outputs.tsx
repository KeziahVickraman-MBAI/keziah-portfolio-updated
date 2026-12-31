"use client";

import { useRef, useState, useSyncExternalStore } from "react";
import { buildDocument } from "../lib/assemble.ts";
import { derive, type Brief } from "../lib/brief.ts";
import type { TemplateEntry } from "../lib/types.ts";
import type { Theme } from "../lib/theme.ts";
import { buildZipFiles, zipFiles, type Upload } from "../lib/zip.ts";
import { absoluteTemplateUrl, fetchBytes, loadSources, templateUrl } from "../sources";
import type { Uploads } from "./Builder";
import styles from "./builder.module.css";

const noop = () => () => {};

interface Props {
  template: TemplateEntry;
  theme: Theme | null;
  brief: Brief;
  uploads: Uploads;
  prompt: string;
  edited: boolean;
  onPromptChange: (v: string) => void;
  onRegenerate: () => void;
}

function save(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function printDocument(html: string, name: string) {
  const frame = document.createElement("iframe");
  frame.setAttribute("sandbox", "allow-same-origin allow-modals");
  frame.setAttribute("aria-hidden", "true");
  frame.tabIndex = -1;
  Object.assign(frame.style, { position: "fixed", left: "-10000px", top: "0", width: "1280px", height: "720px", border: "0" });
  frame.srcdoc = html;
  document.body.appendChild(frame);
  await new Promise<void>((resolve) => frame.addEventListener("load", () => resolve(), { once: true }));
  const doc = frame.contentDocument!;
  await doc.fonts?.ready;
  await Promise.all(
    Array.from(doc.images).map((img) =>
      img.complete
        ? null
        : new Promise((done) => {
            img.addEventListener("load", done, { once: true });
            img.addEventListener("error", done, { once: true });
          })
    )
  );
  const pageTitle = document.title;
  document.title = name;
  try {
    frame.contentWindow!.focus();
    frame.contentWindow!.print();
  } finally {
    // print() returns when the dialog closes; give Safari a moment before cleaning up.
    setTimeout(() => {
      document.title = pageTitle;
      frame.remove();
    }, 1000);
  }
}

export function Outputs({ template, theme, brief, uploads, prompt, edited, onPromptChange, onRegenerate }: Props) {
  const d = derive(brief);
  const isDeck = brief.kind === "deck";
  const [copied, setCopied] = useState(false);
  const [status, setStatus] = useState("");
  const [zipping, setZipping] = useState(false);
  const [printing, setPrinting] = useState(false);
  const safari = useSyncExternalStore(
    noop,
    () => /^((?!chrome|chromium|android|crios|edg).)*safari/i.test(navigator.userAgent),
    () => false
  );
  const area = useRef<HTMLTextAreaElement>(null);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(prompt);
      setCopied(true);
      setStatus("Prompt copied");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      area.current?.select();
      setStatus("Press Ctrl or Cmd + C to copy");
    }
  };

  const downloadZip = async () => {
    setZipping(true);
    setStatus("Preparing the project");
    try {
      const fetched: Record<string, Uint8Array> = {};
      await Promise.all(
        template.files.map(async (p) => {
          fetched[p] = await fetchBytes(templateUrl(template.id, p));
        })
      );
      const [claude, readme] = await Promise.all(
        [`shared/CLAUDE-${brief.kind}.md`, `shared/README-${brief.kind}.md`].map(async (p) => {
          const res = await fetch(`/template-src/${p}`);
          if (!res.ok) throw new Error(p);
          return res.text();
        })
      );
      const ups: Upload[] = [];
      for (const u of [uploads.logo, uploads.coverImage]) {
        if (u) ups.push({ path: u.path, bytes: new Uint8Array(await u.file.arrayBuffer()) });
      }
      const files = buildZipFiles(brief, fetched, { claude, readme }, ups, prompt, theme);
      save(await zipFiles(files), `${d.slug}_vercel.zip`);
      setStatus(`Downloaded ${d.slug}_vercel.zip`);
    } catch {
      setStatus("The project could not be built. Try again.");
    } finally {
      setZipping(false);
    }
  };

  const downloadPdf = async () => {
    setPrinting(true);
    try {
      const sources = await loadSources(template.id);
      const name = `${d.slug}_${isDeck ? "slides" : "report"}`;
      let html = buildDocument(brief, sources, {
        baseUrl: absoluteTemplateUrl(template.id),
        images: { logo: uploads.logo?.url ?? null, coverImage: uploads.coverImage?.url ?? null },
        title: name,
        theme,
      });
      html = html.replace(/<script\b[^>]*\bsrc=["'][^"']*deck\.js["'][^>]*>\s*<\/script>/gi, "");
      await printDocument(html, name);
    } catch {
      setStatus("The PDF could not be prepared. Try again.");
    } finally {
      setPrinting(false);
    }
  };

  return (
    <section className={styles.outputs} aria-labelledby="tp-out-title">
      <h2 id="tp-out-title" className={styles.panelTitle}>
        Kickoff prompt and downloads
      </h2>
      <label htmlFor="tp-prompt" className={styles.groupLabel}>
        Kickoff prompt
      </label>
      <textarea
        id="tp-prompt"
        ref={area}
        className={styles.promptText}
        rows={16}
        value={prompt}
        spellCheck={false}
        onChange={(e) => onPromptChange(e.target.value)}
      />
      <div className={styles.buttons}>
        <button type="button" className={styles.primary} onClick={copy}>
          {copied ? "Copied" : "Copy prompt"}
        </button>
        {edited && (
          <>
            <span className={styles.hint}>Edited by hand</span>
            <button type="button" className={styles.smallButton} onClick={onRegenerate}>
              Regenerate from the form
            </button>
          </>
        )}
      </div>

      <div className={styles.downloads}>
        <button type="button" className={styles.primary} onClick={downloadZip} disabled={zipping}>
          {zipping ? "Preparing…" : "Download project (.zip)"}
        </button>
        <button type="button" className={styles.secondary} onClick={downloadPdf} disabled={printing}>
          {isDeck ? "Download slides (PDF)" : "Download report (PDF)"}
        </button>
      </div>
      <p className={styles.hint}>
        The PDF opens your browser&rsquo;s print dialog. Choose &ldquo;Save as PDF&rdquo;
        {isDeck ? " and set margins to none." : "."}
        {safari && " For the PDF, use Chrome or Edge: Safari does not keep the page size."}
      </p>
      <ol className={styles.steps}>
        <li>Unzip the project.</li>
        <li>Open the folder in Claude Code.</li>
        <li>Paste the kickoff prompt.</li>
      </ol>
      <p className="sr-only" aria-live="polite">
        {status}
      </p>
      {status && !status.startsWith("Prompt") && <p className={styles.hint}>{status}</p>}
    </section>
  );
}
