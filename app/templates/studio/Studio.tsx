"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { buildDocument } from "../lib/assemble.ts";
import { derive, contrast } from "../lib/brief.ts";
import { briefFor, newCustomId, themeOf, type CustomTemplate } from "../lib/custom.ts";
import { brandColors, buildPalette, dominantColors, type Harmony, type Palette } from "../lib/palette.ts";
import { pastWorkFor } from "../lib/past-work.ts";
import { getTemplate } from "../lib/registry.ts";
import { clip, normaliseHex } from "../lib/seed.ts";
import { THEMEABLE } from "../lib/theme.ts";
import { SlideFrame } from "../SlideFrame";
import { absoluteTemplateUrl, useSources } from "../sources";
import { deleteCustomTemplate, readCustomTemplates, saveCustomTemplate } from "../drafts";
import styles from "./studio.module.css";

interface BrandResult {
  name: string;
  description: string;
  summary: string;
  wikiUrl: string;
  website: string;
  themeColor: string;
  logo: string;
  logoSource: string;
  others: { title: string; description: string }[];
}

const HARMONIES: { id: Harmony; label: string }[] = [
  { id: "brand", label: "From the logo" },
  { id: "complementary", label: "Complementary" },
  { id: "analogous", label: "Analogous" },
  { id: "triadic", label: "Triadic" },
  { id: "mono", label: "Single colour" },
];

const ROLES: { key: keyof Palette; label: string }[] = [
  { key: "primary", label: "Primary" },
  { key: "secondary", label: "Secondary" },
  { key: "tertiary", label: "Highlight" },
  { key: "ink", label: "Text" },
  { key: "paper", label: "Page" },
  { key: "surface", label: "Panels" },
  { key: "muted", label: "Notes" },
  { key: "line", label: "Lines" },
];

const STYLE_NAMES: Record<string, string> = {
  "ember-deck": "Editorial",
  "teahouse-deck": "Classic",
  "tidepool-deck": "Playful",
};

// Reads the logo's pixels in the browser (the server returns it as a data: URL, so the canvas is not tainted).
function logoColors(dataUrl: string): Promise<string[]> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const size = 96;
        const canvas = document.createElement("canvas");
        const scale = Math.min(1, size / Math.max(img.naturalWidth || size, img.naturalHeight || size));
        canvas.width = Math.max(1, Math.round((img.naturalWidth || size) * scale));
        canvas.height = Math.max(1, Math.round((img.naturalHeight || size) * scale));
        const ctx = canvas.getContext("2d");
        if (!ctx) return resolve([]);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
        resolve(brandColors(dominantColors(data, 6)));
      } catch {
        resolve([]);
      }
    };
    img.onerror = () => resolve([]);
    img.src = dataUrl;
  });
}

function RoughDeck({ custom }: { custom: CustomTemplate }) {
  const { sources, error } = useSources(custom.base);
  const brief = useMemo(() => briefFor(custom), [custom]);
  const theme = useMemo(() => themeOf(custom), [custom]);
  const count = useMemo(() => derive(brief).slides.length, [brief]);
  const docs = useMemo(() => {
    if (!sources) return [];
    const opts = { preview: true, baseUrl: absoluteTemplateUrl(custom.base), theme, images: { logo: custom.logo } };
    return Array.from({ length: count }, (_, i) => buildDocument(brief, sources, { ...opts, only: i }));
  }, [sources, brief, theme, count, custom.base, custom.logo]);

  if (error) return <p className={styles.error}>The preview could not load.</p>;
  if (!docs.length) return <div className={styles.loading}>Building the deck</div>;
  return (
    <ol className={styles.slides} aria-label="Rough deck, all slides">
      {docs.map((doc, i) => (
        <li key={i} className={i === 0 ? styles.slideWide : styles.slide}>
          <SlideFrame doc={doc} title={`Slide ${i + 1}`} naturalWidth={1280} naturalHeight={720} />
        </li>
      ))}
    </ol>
  );
}

function SavedList({ refresh, onDelete }: { refresh: number; onDelete: () => void }) {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const saved = useMemo(() => readCustomTemplates(), [refresh]);
  if (!saved.length) return null;
  return (
    <div className={styles.saved}>
      <h3>Your saved templates</h3>
      <ul>
        {saved.map((c) => (
          <li key={c.id}>
            <span className={styles.dots} aria-hidden="true">
              {[c.palette.primary, c.palette.secondary, c.palette.tertiary].map((h) => (
                <span key={h} style={{ background: h }} />
              ))}
            </span>
            <span className={styles.savedName}>
              {c.name} <span className={styles.muted}>· {STYLE_NAMES[c.base]}</span>
            </span>
            <Link href={`/templates/${c.base}?t=${c.id}`} className={styles.link}>
              Open
            </Link>
            <button
              type="button"
              className={styles.small}
              onClick={() => {
                if (!window.confirm(`Delete "${c.name}"? Its draft is deleted too.`)) return;
                deleteCustomTemplate(c.id);
                onDelete();
              }}
            >
              Delete
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

const noop = () => () => {};

export function Studio() {
  const isClient = useSyncExternalStore(noop, () => true, () => false);
  const [name, setName] = useState("");
  const [website, setWebsite] = useState("");
  const [state, setState] = useState<"" | "loading" | "error">("");
  const [error, setError] = useState("");
  const [brand, setBrand] = useState<BrandResult | null>(null);
  const [seeds, setSeeds] = useState<string[]>([]);
  const [harmony, setHarmony] = useState<Harmony>("brand");
  const [overrides, setOverrides] = useState<Partial<Palette>>({});
  const [base, setBase] = useState<string>("ember-deck");
  const [useLogo, setUseLogo] = useState(true);
  const [templateName, setTemplateName] = useState("");
  const [savedId, setSavedId] = useState<string | null>(null);
  const [refresh, setRefresh] = useState(0);
  const [status, setStatus] = useState("");

  const generate = async (title?: string) => {
    if (!name.trim() && !website.trim()) return;
    setState("loading");
    setError("");
    setSavedId(null);
    try {
      const q = new URLSearchParams({ name: name.trim(), website: website.trim() });
      if (title) q.set("title", title);
      const res = await fetch(`/api/brand?${q}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "The lookup did not work.");
      const colours = data.logo ? await logoColors(data.logo) : [];
      const theme = normaliseHex(data.themeColor);
      const s = Array.from(new Set([...(colours.length ? colours : []), ...(theme ? [theme] : [])]));
      setBrand(data);
      setSeeds(s);
      setOverrides({});
      setHarmony("brand");
      setTemplateName(`${data.name || name} deck`);
      setState("");
      setStatus(
        s.length
          ? `Palette made from ${data.logoSource || "the website"}.`
          : "No logo found, so the palette is made from the name. Pick colours below if you know them."
      );
    } catch (e) {
      setState("error");
      setError((e as Error).message);
    }
  };

  const generated = useMemo(() => buildPalette(seeds, harmony, brand?.name || name), [seeds, harmony, brand, name]);
  const palette: Palette = { ...generated, ...overrides };
  const company = brand?.name || name.trim();

  const custom: CustomTemplate | null = useMemo(() => {
    if (!company) return null;
    return {
      id: savedId ?? "custom-preview",
      name: templateName || `${company} deck`,
      base,
      company,
      summary: clip(brand?.summary || brand?.description || "", 200),
      website: brand?.website || website,
      sourceUrl: brand?.wikiUrl || "",
      harmony,
      palette,
      logo: useLogo && brand?.logo ? brand.logo : null,
      created: new Date().toISOString(),
    };
    // palette is rebuilt each render from generated + overrides
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [company, templateName, base, brand, website, harmony, generated, overrides, useLogo, savedId]);

  // Preview follows edits after a short pause.
  const [previewCustom, setPreviewCustom] = useState<CustomTemplate | null>(null);
  useEffect(() => {
    const t = setTimeout(() => setPreviewCustom(custom), 300);
    return () => clearTimeout(t);
  }, [custom]);

  const save = () => {
    if (!custom) return;
    const id = savedId ?? newCustomId();
    const ok = saveCustomTemplate({ ...custom, id, name: templateName.trim() || custom.name, created: new Date().toISOString() });
    if (!ok) {
      setStatus("The browser would not store the template. Its storage may be full.");
      return;
    }
    setSavedId(id);
    setRefresh((r) => r + 1);
    setStatus(`Saved "${templateName.trim() || custom.name}".`);
  };

  const lowPrimary = contrast(palette.primary, palette.paper) < 3;

  return (
    <div className={styles.studio}>
      <section className={styles.block} aria-labelledby="st-1">
        <h2 id="st-1" className={styles.step}>
          1. Which company is it for?
        </h2>
        <form
          className={styles.lookup}
          onSubmit={(e) => {
            e.preventDefault();
            generate();
          }}
        >
          <label>
            Company name
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="For example: Grab" maxLength={120} />
          </label>
          <label>
            Website <span className={styles.muted}>(optional)</span>
            <input value={website} onChange={(e) => setWebsite(e.target.value)} placeholder="grab.com" maxLength={300} />
          </label>
          <button type="submit" className={styles.primary} disabled={state === "loading" || (!name.trim() && !website.trim())}>
            {state === "loading" ? "Generating…" : "Generate"}
          </button>
        </form>
        <p className={styles.hint}>
          Looks the company up on Wikipedia and Wikidata for its summary, logo and website, then builds a palette from the
          logo&rsquo;s colours.
        </p>
        {state === "error" && <p className={styles.error}>{error}</p>}
        {brand && (
          <div className={styles.found}>
            {brand.logo && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={brand.logo} alt={`${brand.name} logo`} className={styles.logo} />
            )}
            <div>
              <p className={styles.foundName}>
                {brand.name}
                {brand.description && <span className={styles.muted}> · {brand.description}</span>}
              </p>
              {brand.summary && <p className={styles.summary}>{clip(brand.summary, 260)}</p>}
              <p className={styles.muted}>
                {brand.wikiUrl && (
                  <a href={brand.wikiUrl} target="_blank" rel="noopener noreferrer" className={styles.link}>
                    Wikipedia<span className="sr-only"> (opens in a new tab)</span>
                  </a>
                )}
                {brand.website && (
                  <>
                    {brand.wikiUrl && " · "}
                    <a href={brand.website} target="_blank" rel="noopener noreferrer" className={styles.link}>
                      {brand.website.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")}
                      <span className="sr-only"> (opens in a new tab)</span>
                    </a>
                  </>
                )}
              </p>
              {brand.others.length > 0 && (
                <p className={styles.muted}>
                  Not this one?{" "}
                  {brand.others.slice(0, 3).map((o, i) => (
                    <span key={o.title}>
                      {i > 0 && ", "}
                      <button type="button" className={styles.textButton} onClick={() => generate(o.title)}>
                        {o.title}
                      </button>
                    </span>
                  ))}
                </p>
              )}
              {brand.logo && (
                <label className={styles.check}>
                  <input type="checkbox" checked={useLogo} onChange={(e) => setUseLogo(e.target.checked)} /> Put the logo on the
                  slides
                </label>
              )}
            </div>
          </div>
        )}
      </section>

      {company && custom && (
        <>
          <section className={styles.block} aria-labelledby="st-2">
            <h2 id="st-2" className={styles.step}>
              2. Colour palette
            </h2>
            <div className={styles.tabs} role="group" aria-label="Palette style">
              {HARMONIES.map((h) => (
                <button
                  key={h.id}
                  type="button"
                  aria-pressed={harmony === h.id}
                  onClick={() => {
                    setHarmony(h.id);
                    setOverrides({});
                  }}
                >
                  {h.label}
                </button>
              ))}
            </div>
            <ul className={styles.palette}>
              {ROLES.map((r) => (
                <li key={r.key}>
                  <label className={styles.swatch}>
                    <span className={styles.chip} style={{ background: palette[r.key] }}>
                      <input
                        type="color"
                        value={palette[r.key]}
                        aria-label={`${r.label} colour`}
                        onChange={(e) => setOverrides((o) => ({ ...o, [r.key]: e.target.value.toUpperCase() }))}
                      />
                    </span>
                    <span className={styles.role}>{r.label}</span>
                    <span className={styles.hex}>{palette[r.key]}</span>
                  </label>
                </li>
              ))}
            </ul>
            <p className={styles.hint}>
              Click a colour to change it. Text, notes and panels are kept readable against the page.
              {Object.keys(overrides).length > 0 && (
                <>
                  {" "}
                  <button type="button" className={styles.textButton} onClick={() => setOverrides({})}>
                    Undo my changes
                  </button>
                </>
              )}
            </p>
            {lowPrimary && (
              <p className={styles.warn}>The primary colour is light on the page. Text set in it will be hard to read.</p>
            )}
          </section>

          <section className={styles.block} aria-labelledby="st-3">
            <h2 id="st-3" className={styles.step}>
              3. Layout style
            </h2>
            <div className={styles.styles} role="radiogroup" aria-label="Layout style">
              {THEMEABLE.map((id) => {
                const past = pastWorkFor(id);
                return (
                  <label key={id} className={styles.styleCard}>
                    <input type="radio" name="st-base" value={id} checked={base === id} onChange={() => setBase(id)} />
                    <span className={styles.styleName}>{STYLE_NAMES[id] ?? getTemplate(id)?.name}</span>
                    <span className={styles.muted}>Layouts from {past?.title ?? getTemplate(id)?.basedOn}</span>
                  </label>
                );
              })}
            </div>
          </section>

          <section className={styles.block} aria-labelledby="st-4">
            <h2 id="st-4" className={styles.step}>
              4. Rough template
            </h2>
            <p className={styles.hint}>
              Every slide of the deck in your palette, with the company filled in. Content is placeholder text until you
              finish it in the builder or Claude Code.
            </p>
            {previewCustom && <RoughDeck custom={previewCustom} />}
          </section>

          <section className={`${styles.block} ${styles.saveBar}`} aria-labelledby="st-5">
            <h2 id="st-5" className={styles.step}>
              Save template
            </h2>
            <div className={styles.saveRow}>
              <label>
                Template name
                <input value={templateName} maxLength={80} onChange={(e) => setTemplateName(e.target.value)} />
              </label>
              <button type="button" className={styles.primary} onClick={save}>
                {savedId ? "Save changes" : "Save template"}
              </button>
              {savedId && (
                <Link href={`/templates/${base}?t=${savedId}`} className={styles.secondary}>
                  Open in the builder
                </Link>
              )}
            </div>
            <p className={styles.hint}>
              Saved in this browser. It then appears on the Templates page under &ldquo;Pick a previous template&rdquo;.
            </p>
          </section>
        </>
      )}

      {isClient && <SavedList refresh={refresh} onDelete={() => setRefresh((r) => r + 1)} />}
      <p className="sr-only" aria-live="polite">
        {status}
      </p>
      {status && <p className={styles.status}>{status}</p>}
    </div>
  );
}
