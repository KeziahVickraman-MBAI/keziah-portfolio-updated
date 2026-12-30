"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { buildDocument, type Sources } from "../lib/assemble.ts";
import { derive, type Brief } from "../lib/brief.ts";
import type { TemplateEntry } from "../lib/types.ts";
import type { Theme } from "../lib/theme.ts";
import { SlideFrame } from "../SlideFrame";
import { absoluteTemplateUrl, useSources } from "../sources";
import type { Uploads } from "./Builder";
import styles from "./builder.module.css";

function useDebounced<T>(value: T, ms: number): T {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

function Lazy({ children, className }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { rootMargin: "200px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} className={className}>
      {seen ? children : <div style={{ aspectRatio: "16 / 9" }} />}
    </div>
  );
}

const TYPE_LABEL: Record<string, string> = {
  cover: "Cover",
  agenda: "Agenda",
  divider: "Divider",
  closing: "Closing",
  appendix: "Appendix",
};

function DeckPreview({ template, brief, sources, opts }: { template: TemplateEntry; brief: Brief; sources: Sources; opts: Opts }) {
  const d = useMemo(() => derive(brief), [brief]);
  const [selected, setSelected] = useState(0);
  const sel = Math.min(selected, d.slides.length - 1);
  const label = (type: string) => TYPE_LABEL[type] ?? template.layouts.find((l) => l.id === type)?.label ?? type;
  const docFor = (i: number) => buildDocument(brief, sources, { ...opts, preview: true, only: i });
  const stageDoc = useMemo(
    () => buildDocument(brief, sources, { ...opts, preview: true, only: sel }),
    [brief, sources, opts, sel]
  );

  return (
    <>
      <div className={styles.stage}>
        <SlideFrame doc={stageDoc} title={`Slide ${sel + 1} preview`} naturalWidth={1280} naturalHeight={720} />
      </div>
      <p className={styles.stageCaption}>
        Slide {sel + 1} of {d.slides.length}: {label(d.slides[sel]?.type ?? "")}
      </p>
      <ol className={styles.filmstrip} aria-label="All slides">
        {d.slides.map((s, i) => (
          <li key={i}>
            <button
              type="button"
              className={styles.film}
              aria-current={i === sel ? "true" : undefined}
              aria-label={`Slide ${i + 1}: ${label(s.type)}`}
              onClick={() => setSelected(i)}
            >
              <Lazy>
                <SlideFrame doc={docFor(i)} title="" naturalWidth={1280} naturalHeight={720} />
              </Lazy>
              <span className={styles.filmNum} aria-hidden="true">
                {i + 1}
              </span>
            </button>
          </li>
        ))}
      </ol>
      <p className={styles.hint}>Every slide in your outline, with placeholder content.</p>
    </>
  );
}

function ReportPreview({ brief, sources, opts }: { brief: Brief; sources: Sources; opts: Opts }) {
  const doc = useMemo(() => buildDocument(brief, sources, { ...opts, preview: true }), [brief, sources, opts]);
  const scroller = useRef<HTMLDivElement>(null);
  const inner = useRef<Document | null>(null);
  const [scale, setScale] = useState(1);
  const d = useMemo(() => derive(brief), [brief]);

  const jumps = [
    { key: "cover", label: "Cover", sel: ".sheet--cover" },
    { key: "contents", label: "Contents", sel: ".sheet--contents" },
    ...d.contentsRows.map((r, i) => ({ key: `s${i}`, label: r.num, sel: `.section:nth-of-type(1)`, index: i })),
    ...(brief.kind === "report" && brief.references ? [{ key: "refs", label: "References", sel: ".section--references" }] : []),
    ...(d.appendixRows.length ? [{ key: "app", label: "Appendix", sel: ".section--appendix" }] : []),
  ];

  const jump = (j: (typeof jumps)[number]) => {
    const doc = inner.current;
    const box = scroller.current;
    if (!doc || !box) return;
    let el: Element | null = null;
    if ("index" in j && typeof j.index === "number") {
      const sections = Array.from(doc.querySelectorAll(".section")).filter(
        (s) => !s.classList.contains("section--references") && !s.classList.contains("section--appendix")
      );
      el = sections[j.index] ?? null;
    } else el = doc.querySelector(j.sel);
    if (el) box.scrollTo({
      top: (el as HTMLElement).offsetTop * scale,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    });
  };

  return (
    <>
      <div className={styles.jumps} role="group" aria-label="Go to">
        {jumps.map((j) => (
          <button key={j.key} type="button" className={styles.smallButton} onClick={() => jump(j)}>
            {j.label}
          </button>
        ))}
      </div>
      <div ref={scroller} className={styles.reportScroll} tabIndex={0} aria-label="Report preview, scrollable">
        <SlideFrame
          doc={doc}
          title="Report preview"
          naturalWidth={794}
          onMeasure={({ doc }) => {
            inner.current = doc;
            const w = scroller.current?.clientWidth ?? 794;
            setScale(w / 794);
          }}
        />
      </div>
      <p className={styles.hint}>Page breaks are set when the PDF is made, so they are not shown here.</p>
    </>
  );
}

type Opts = { baseUrl: string; images: { logo: string | null; coverImage: string | null }; theme: Theme | null };

export function Preview({
  template,
  brief,
  uploads,
  theme,
}: {
  template: TemplateEntry;
  brief: Brief;
  uploads: Uploads;
  theme: Theme | null;
}) {
  const { sources, error } = useSources(template.id);
  const debounced = useDebounced(brief, 150);
  // Builder renders on the client only, so window is available here.
  const base = absoluteTemplateUrl(template.id);
  const opts = useMemo<Opts>(
    () => ({ baseUrl: base, images: { logo: uploads.logo?.url ?? null, coverImage: uploads.coverImage?.url ?? null }, theme }),
    [base, uploads, theme]
  );

  return (
    <section id="tp-preview" className={styles.preview} aria-labelledby="tp-preview-title">
      <h2 id="tp-preview-title" className={styles.panelTitle}>
        Preview
      </h2>
      {error ? (
        <p className={styles.error}>Preview could not load. The form still works.</p>
      ) : !sources ? (
        <div className={styles.loading}>Loading preview</div>
      ) : template.kind === "deck" ? (
        <DeckPreview template={template} brief={debounced} sources={sources} opts={opts} />
      ) : (
        <ReportPreview brief={debounced} sources={sources} opts={opts} />
      )}
    </section>
  );
}
