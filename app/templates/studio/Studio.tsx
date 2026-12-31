"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { buildDocument } from "../lib/assemble.ts";
import { derive, contrast, validateBrief, type DeckBrief } from "../lib/brief.ts";
import { briefFor, hasReport, newCustomId, reportFor, reportThemeOf, themeOf, type CoverPhoto, type CustomTemplate } from "../lib/custom.ts";
import { REPORT_TEMPLATE } from "../lib/report-from-deck.ts";
import { brandColors, buildPalette, dominantColors, type Harmony, type Palette } from "../lib/palette.ts";
import { RESEARCH_TEMPLATE, deckFromResearch, type Research, type ResearchEvent } from "../lib/research.ts";
import { clip, normaliseHex } from "../lib/seed.ts";
import { LOOKS, type Look } from "../lib/theme.ts";
import { SlideFrame } from "../SlideFrame";
import { absoluteTemplateUrl, useSources } from "../sources";
import { deleteCustomTemplate, readCustomTemplates, saveCustomTemplate } from "../drafts";
import { CoverPicker } from "./CoverPicker";
import styles from "./studio.module.css";

type Step = Extract<ResearchEvent, { type: "step" }>;

interface AiStatus {
  available: boolean;
  passcode: boolean;
}
const PASS_KEY = "templates:studio-pass";

// A deck sent by the server is checked like any other brief before it is used.
function modelDeck(v: unknown): DeckBrief | null {
  if (!v) return null;
  const r = validateBrief(v);
  return r.ok && r.brief.kind === "deck" && r.brief.template === RESEARCH_TEMPLATE ? r.brief : null;
}

// Reads the research route's stream: one JSON object per line.
async function readEvents(res: Response, onEvent: (e: ResearchEvent) => void): Promise<void> {
  const reader = res.body?.getReader();
  if (!reader) throw new Error("The lookup did not answer.");
  const dec = new TextDecoder();
  let buf = "";
  for (;;) {
    const { done, value } = await reader.read();
    buf += dec.decode(value ?? new Uint8Array(), { stream: !done });
    const lines = buf.split("\n");
    buf = lines.pop() ?? "";
    for (const line of lines) if (line.trim()) onEvent(JSON.parse(line) as ResearchEvent);
    if (done) break;
  }
  if (buf.trim()) onEvent(JSON.parse(buf) as ResearchEvent);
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

// Templates saved before the studio built its own deck used one of these layouts.
const STYLE_NAMES: Record<string, string> = {
  "ember-deck": "Ember layouts",
  "teahouse-deck": "Teahouse layouts",
  "tidepool-deck": "Tidepool layouts",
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
    const opts = { preview: true, baseUrl: absoluteTemplateUrl(custom.base), theme, images: { logo: custom.logo, coverImage: custom.cover?.url ?? null } };
    return Array.from({ length: count }, (_, i) => buildDocument(brief, sources, { ...opts, only: i }));
  }, [sources, brief, theme, count, custom.base, custom.logo, custom.cover]);

  if (error) return <p className={styles.error}>The preview could not load.</p>;
  if (!docs.length) return <div className={styles.loading}>Building the deck</div>;
  return (
    <ol className={styles.deck} aria-label="Generated deck, all slides">
      {docs.map((doc, i) => (
        <li key={i} className={styles.slide}>
          <SlideFrame doc={doc} title={`Slide ${i + 1}`} naturalWidth={1280} naturalHeight={720} />
        </li>
      ))}
    </ol>
  );
}

// The same content as the deck, laid out as an A4 report.
function RoughReport({ custom }: { custom: CustomTemplate }) {
  const { sources, error } = useSources(REPORT_TEMPLATE);
  const doc = useMemo(() => {
    if (!sources) return "";
    return buildDocument(reportFor(custom), sources, {
      preview: true,
      baseUrl: absoluteTemplateUrl(REPORT_TEMPLATE),
      theme: reportThemeOf(custom),
      images: { logo: custom.logo, coverImage: custom.cover?.url ?? null },
    });
  }, [sources, custom]);

  if (error) return <p className={styles.error}>The preview could not load.</p>;
  if (!doc) return <div className={styles.loading}>Building the report</div>;
  return (
    <div className={styles.report} tabIndex={0} role="group" aria-label="Generated report, scrollable">
      <SlideFrame doc={doc} title="Report made from the deck" naturalWidth={794} />
    </div>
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
              {c.name}{" "}
              <span className={styles.muted}>
                · {c.base === RESEARCH_TEMPLATE ? LOOKS.find((l) => l.id === c.look)?.name : STYLE_NAMES[c.base]}
              </span>
            </span>
            <Link href={`/templates/${c.base}?t=${c.id}`} className={styles.link}>
              Open<span className="sr-only"> {c.name}</span>
            </Link>
            {hasReport(c) && (
              <Link href={`/templates/${REPORT_TEMPLATE}?t=${c.id}`} className={styles.link}>
                Report<span className="sr-only"> made from {c.name}</span>
              </Link>
            )}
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

function Findings({ r }: { r: Research }) {
  const empty = !r.facts.length && !r.numbers.length && !r.timeline.length && !r.offerings.length;
  return (
    <div className={styles.findings}>
      {(r.facts.length > 0 || r.numbers.length > 0) && (
        <div>
          <h3>Facts</h3>
          <dl className={styles.factList}>
            {[...r.facts, ...r.numbers].map((f) => (
              <div key={f.label}>
                <dt>{f.label}</dt>
                <dd>
                  {f.value}
                  {f.note && <span className={styles.muted}> ({f.note})</span>}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      )}
      {r.timeline.length > 0 && (
        <div>
          <h3>Timeline</h3>
          <ul className={styles.plainList}>
            {r.timeline.map((t) => (
              <li key={t.year}>
                <b>{t.year}</b> {t.text}
              </li>
            ))}
          </ul>
        </div>
      )}
      {r.offerings.length > 0 && (
        <div>
          <h3>Products and services</h3>
          <ul className={styles.plainList}>
            {r.offerings.map((o) => (
              <li key={o.title}>
                <b>{o.title}</b> {o.text}
              </li>
            ))}
          </ul>
        </div>
      )}
      {empty && <p className={styles.hint}>No facts, dates or products were found, so the deck has only a cover and an overview.</p>}
      {r.sources.length > 0 && (
        <div>
          <h3>Sources</h3>
          <ul className={styles.plainList}>
            {r.sources.map((s) => (
              <li key={s.url}>
                <a href={s.url} target="_blank" rel="noopener noreferrer" className={styles.link}>
                  {s.title}
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export function Studio() {
  const isClient = useSyncExternalStore(noop, () => true, () => false);
  const [name, setName] = useState("");
  const [website, setWebsite] = useState("");
  const [state, setState] = useState<"" | "loading" | "error">("");
  const [error, setError] = useState("");
  const [steps, setSteps] = useState<Step[]>([]);
  const [research, setResearch] = useState<Research | null>(null);
  const [seeds, setSeeds] = useState<string[]>([]);
  const [harmony, setHarmony] = useState<Harmony>("brand");
  const [overrides, setOverrides] = useState<Partial<Palette>>({});
  const [look, setLook] = useState<Look>("clean");
  const [useLogo, setUseLogo] = useState(true);
  const [templateName, setTemplateName] = useState("");
  const [savedId, setSavedId] = useState<string | null>(null);
  const [refresh, setRefresh] = useState(0);
  const [status, setStatus] = useState("");
  const [ai, setAi] = useState<AiStatus>({ available: false, passcode: false });
  const [useAi, setUseAi] = useState(true);
  const [pass, setPass] = useState("");
  const [aiDeck, setAiDeck] = useState<DeckBrief | null>(null);
  const [writer, setWriter] = useState("");
  const [view, setView] = useState<"deck" | "report">("deck");
  const [cover, setCover] = useState<CoverPhoto | null>(null);

  // Ask the server once whether the AI option is set up.
  useEffect(() => {
    let live = true;
    fetch("/api/generate")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: AiStatus | null) => {
        if (!live || !data?.available) return;
        setAi({ available: true, passcode: !!data.passcode });
        setPass(localStorage.getItem(PASS_KEY) ?? "");
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);
  const withAi = ai.available && useAi;

  const generate = async (title?: string) => {
    if (!name.trim() && !website.trim()) return;
    setState("loading");
    setError("");
    setSteps([]);
    setSavedId(null);
    setStatus("");
    try {
      const q = new URLSearchParams({ name: name.trim(), website: website.trim() });
      if (title) q.set("title", title);
      const res = withAi
        ? await fetch("/api/generate", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ name: name.trim(), website: website.trim(), title: title ?? "", passcode: pass }),
          })
        : await fetch(`/api/research?${q}`);
      if (!res.ok) throw new Error((await res.json().catch(() => null))?.error ?? "The lookup did not work.");
      if (withAi && ai.passcode) localStorage.setItem(PASS_KEY, pass);
      let result: Research | null = null;
      let written: DeckBrief | null = null;
      let by = "";
      let failure = "";
      await readEvents(res, (e) => {
        if (e.type === "step") setSteps((all) => [...all, e]);
        else if (e.type === "result") {
          result = e.research;
          written = modelDeck(e.deck);
          by = written ? e.writer ?? "" : "";
        }
        else failure = e.message;
      });
      if (failure) throw new Error(failure);
      const data = result as Research | null;
      if (!data) throw new Error("The lookup stopped before it finished. Try again.");
      const colours = data.logo ? await logoColors(data.logo) : [];
      const theme = normaliseHex(data.themeColor);
      const s = Array.from(new Set([...colours, ...(theme ? [theme] : [])]));
      setResearch(data);
      setAiDeck(written);
      setCover(null);
      setWriter(by);
      setSeeds(s);
      setOverrides({});
      setHarmony("brand");
      setTemplateName(`${data.name || name} deck`);
      setState("");
      setStatus(
        s.length
          ? `Palette made from ${colours.length ? data.logoSource : "the website's theme colour"}.`
          : "No logo found, so the palette is made from the name. Pick colours below if you know them."
      );
    } catch (e) {
      setState("error");
      setError((e as Error).message);
    }
  };

  const generated = useMemo(() => buildPalette(seeds, harmony, research?.name || name), [seeds, harmony, research, name]);
  const palette: Palette = { ...generated, ...overrides };
  const deck = useMemo(() => aiDeck ?? (research ? deckFromResearch(research) : null), [aiDeck, research]);

  const custom: CustomTemplate | null = useMemo(() => {
    if (!research || !deck) return null;
    return {
      id: savedId ?? "custom-preview",
      name: templateName || `${research.name} deck`,
      base: RESEARCH_TEMPLATE,
      company: research.name,
      summary: clip(research.summary || research.description || "", 200),
      website: research.website,
      sourceUrl: research.wikiUrl,
      harmony,
      palette,
      logo: useLogo && research.logo ? research.logo : null,
      created: new Date().toISOString(),
      look,
      cover,
      brief: deck,
    };
    // palette is rebuilt each render from generated + overrides
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [research, deck, templateName, harmony, generated, overrides, useLogo, savedId, look, cover]);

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
  const slideCount = deck ? derive(deck).slides.length : 0;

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
            {state === "loading" ? (withAi ? "Researching…" : "Looking it up…") : "Generate"}
          </button>
        </form>
        {ai.available && (
          <div className={styles.aiRow}>
            <label className={styles.check}>
              <input type="checkbox" checked={useAi} onChange={(e) => setUseAi(e.target.checked)} /> Write the deck with Claude
              <span className={styles.muted}> (searches the web; takes a minute or two)</span>
            </label>
            {useAi && ai.passcode && (
              <label className={styles.passLabel}>
                Passcode
                <input type="password" value={pass} onChange={(e) => setPass(e.target.value)} autoComplete="off" maxLength={200} />
              </label>
            )}
          </div>
        )}
        <p className={styles.hint}>
          Reads the company&rsquo;s Wikipedia article, its Wikidata record and its website
          {withAi ? ", then Claude searches the web and writes the deck." : ", then builds a deck from what it finds."} Each step is
          listed below with a link to the source.
        </p>

        {(steps.length > 0 || state === "loading") && (
          <ol className={styles.log} aria-label="Lookup steps" aria-live="polite">
            {steps.map((s, i) => (
              <li key={`${s.id}-${i}`} className={s.found ? styles.logDone : styles.logNone}>
                <span className={styles.logMark} aria-hidden="true">
                  {s.found ? "✓" : "–"}
                </span>
                <div>
                  <p className={styles.logLabel}>
                    {s.url ? (
                      <a href={s.url} target="_blank" rel="noopener noreferrer" className={styles.link}>
                        {s.label}
                        <span className="sr-only"> (opens in a new tab)</span>
                      </a>
                    ) : (
                      s.label
                    )}
                  </p>
                  {s.detail && <p className={styles.muted}>{s.detail}</p>}
                </div>
              </li>
            ))}
            {state === "loading" && (
              <li className={styles.logBusy}>
                <span className={styles.logMark} aria-hidden="true">
                  …
                </span>
                <p className={styles.logLabel}>Working</p>
              </li>
            )}
          </ol>
        )}
        {state === "error" && <p className={styles.error}>{error}</p>}

        {research && state !== "loading" && (
          <>
            <div className={styles.found}>
              {research.logo && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={research.logo} alt={`${research.name} logo`} className={styles.logo} />
              )}
              <div>
                <p className={styles.foundName}>
                  {research.name}
                  {research.description && <span className={styles.muted}> · {research.description}</span>}
                </p>
                {research.summary && <p className={styles.summary}>{clip(research.summary, 320)}</p>}
                {research.others.length > 0 && (
                  <p className={styles.muted}>
                    Not this one?{" "}
                    {research.others.slice(0, 3).map((o, i) => (
                      <span key={o.title}>
                        {i > 0 && ", "}
                        <button type="button" className={styles.textButton} onClick={() => generate(o.title)}>
                          {o.title}
                        </button>
                      </span>
                    ))}
                  </p>
                )}
                {research.logo && (
                  <label className={styles.check}>
                    <input type="checkbox" checked={useLogo} onChange={(e) => setUseLogo(e.target.checked)} /> Put the logo on the
                    slides
                  </label>
                )}
              </div>
            </div>
            <h3 className={styles.subStep}>What it found</h3>
            <Findings r={research} />
          </>
        )}
      </section>

      {research && custom && state !== "loading" && (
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
              <p className={styles.hint}>
                The primary colour is light, so the deck uses a darker shade of it wherever it is set as text.
              </p>
            )}
          </section>

          <section className={styles.block} aria-labelledby="st-3">
            <h2 id="st-3" className={styles.step}>
              3. Look
            </h2>
            <div className={styles.styles} role="radiogroup" aria-label="Look">
              {LOOKS.map((l) => (
                <label key={l.id} className={styles.styleCard}>
                  <input type="radio" name="st-look" value={l.id} checked={look === l.id} onChange={() => setLook(l.id)} />
                  <span className={styles.styleName}>{l.name}</span>
                  <span className={styles.muted}>{l.note}</span>
                  <span className={styles.muted}>Report: {l.report}</span>
                </label>
              ))}
            </div>
          </section>

          <section className={styles.block} aria-labelledby="st-pic">
            <h2 id="st-pic" className={styles.step}>
              4. Cover picture
            </h2>
            <p className={styles.hint}>
              Optional. A picture takes the place of the shapes on the cover of the deck and the report, with the first key
              figures beside it. Leave it out to keep the plain cover.
            </p>
            <CoverPicker
              key={research.name}
              value={cover}
              onChange={setCover}
              company={research.name}
              description={research.description || research.summary || ""}
            />
          </section>

          <section className={styles.block} aria-labelledby="st-4">
            <h2 id="st-4" className={styles.step}>
              5. The deck and its report
            </h2>
            <div className={styles.tabs} role="group" aria-label="Show as">
              <button type="button" aria-pressed={view === "deck"} onClick={() => setView("deck")}>
                Deck
              </button>
              <button type="button" aria-pressed={view === "report"} onClick={() => setView("report")}>
                Report
              </button>
            </div>
            <p className={styles.hint}>
              {aiDeck
                ? `${slideCount} slides, written by Claude${writer ? ` (${writer})` : ""} from the lookup and its own web searches. Check the figures against the sources on the last slide before you present it.`
                : `${slideCount} slides, built from what was found. The wording is taken from the sources, not rewritten, and a slide is left out when nothing was found for it.`}{" "}
              Edit any of it in the builder.
            </p>
            {view === "report" && (
              <p className={styles.hint}>
                The report is made from the deck: each section of the deck is a section, each slide a part of it with the same
                content, and the sources slide is the reference list. Nothing is added or reworded.
              </p>
            )}
            {previewCustom && (view === "deck" ? <RoughDeck custom={previewCustom} /> : <RoughReport custom={previewCustom} />)}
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
                <Link href={`/templates/${RESEARCH_TEMPLATE}?t=${savedId}`} className={styles.secondary}>
                  Open in the builder
                </Link>
              )}
              {savedId && (
                <Link href={`/templates/${REPORT_TEMPLATE}?t=${savedId}`} className={styles.secondary}>
                  Open the report
                </Link>
              )}
            </div>
            <p className={styles.hint}>
              Saved in this browser with its content, palette and look. The deck and the report open from the same saved
              template. It then appears on the Templates page under
              &ldquo;Pick a previous template&rdquo;.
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
