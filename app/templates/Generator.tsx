"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { TEMPLATES } from "./lib/registry.ts";
import type { TemplateKind } from "./lib/types.ts";
import { applySeed, clip, emptySeed, normaliseHex, type Seed, type SeedSource } from "./lib/seed.ts";
import { pastWorkFor } from "./lib/past-work.ts";
import { searchWikipedia, wikipediaSummary, type WikiHit } from "./lib/wiki.ts";
import { CoverThumb } from "./CoverThumb";
import { readCustomTemplates, readDraft, saveDraft, seedLogoKey } from "./drafts";
import { hasReport, reportFor, reportThemeOf, themeOf, type CustomTemplate } from "./lib/custom.ts";
import { REPORT_TEMPLATE } from "./lib/report-from-deck.ts";
import styles from "./generator.module.css";

type Tab = "links" | "lookup" | "skip";

interface LinkResult {
  url: string;
  state: "loading" | "ok" | "error";
  name?: string;
  title?: string;
  description?: string;
  themeColor?: string;
  icon?: string;
  error?: string;
}

const noop = () => () => {};

function useDebounced<T>(value: T, ms: number): T {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

function Drafts() {
  const drafts = useMemo(
    () =>
      TEMPLATES.map((t) => ({ t, brief: readDraft(t.id) }))
        .filter((d): d is { t: (typeof TEMPLATES)[number]; brief: NonNullable<ReturnType<typeof readDraft>> } => !!d.brief),
    []
  );
  if (!drafts.length) return null;
  return (
    <div className={styles.drafts}>
      <h3 className={styles.label}>Saved drafts</h3>
      <ul>
        {drafts.map(({ t, brief }) => (
          <li key={t.id}>
            <a href={`/templates/${t.id}`}>
              {brief.cover.title || "Untitled"} <span className={styles.muted}>· {t.name} {t.kind}</span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Generator() {
  const router = useRouter();
  const isClient = useSyncExternalStore(noop, () => true, () => false);
  const [kind, setKind] = useState<TemplateKind>("deck");
  const [tab, setTab] = useState<Tab>("links");
  const [seed, setSeed] = useState<Seed>(emptySeed);
  const [logo, setLogo] = useState<string>("");
  const [useLogo, setUseLogo] = useState(true);
  const [useAccent, setUseAccent] = useState(true);

  const [linksText, setLinksText] = useState("");
  const [links, setLinks] = useState<LinkResult[]>([]);
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<WikiHit[] | null>(null);
  const [lookupState, setLookupState] = useState<"" | "loading" | "error">("");
  const [status, setStatus] = useState("");
  const abort = useRef<AbortController | null>(null);

  const set = (patch: Partial<Seed>) => setSeed((s) => ({ ...s, ...patch }));
  const addSource = (src: SeedSource) =>
    setSeed((s) => (s.sources.some((x) => x.url === src.url) ? s : { ...s, sources: [...s.sources, src].slice(0, 12) }));

  const readLinks = async () => {
    const urls = Array.from(
      new Set(
        linksText
          .split(/[\s,]+/)
          .map((s) => s.trim())
          .filter(Boolean)
      )
    ).slice(0, 6);
    if (!urls.length) return;
    setLinks(urls.map((url) => ({ url, state: "loading" })));
    setStatus(`Reading ${urls.length} link${urls.length > 1 ? "s" : ""}`);
    let first = true;
    await Promise.all(
      urls.map(async (url, i) => {
        let r: LinkResult;
        try {
          const res = await fetch(`/api/link-preview?url=${encodeURIComponent(url)}`);
          const data = await res.json();
          r = res.ok ? { url: data.url, state: "ok", ...data } : { url, state: "error", error: data.error ?? "That link could not be read." };
        } catch {
          r = { url, state: "error", error: "That link could not be read." };
        }
        setLinks((prev) => prev.map((p, j) => (j === i ? r : p)));
        if (r.state === "ok") {
          addSource({ url: r.url, title: r.title ?? "", note: r.description ?? "" });
          // The first page that answers fills the empty fields.
          if (first) {
            first = false;
            setSeed((s) => ({
              ...s,
              company: s.company || clip(r.name ?? "", 80),
              summary: s.summary || clip(r.description ?? "", 200),
              accent: s.accent ?? normaliseHex(r.themeColor),
            }));
            if (r.icon) setLogo((l) => l || r.icon!);
          }
        }
      })
    );
    setStatus("Links read. Check the details below.");
  };

  const search = async () => {
    if (!query.trim()) return;
    abort.current?.abort();
    abort.current = new AbortController();
    setLookupState("loading");
    try {
      setHits(await searchWikipedia(query.trim(), abort.current.signal));
      setLookupState("");
    } catch (e) {
      if ((e as Error).name !== "AbortError") setLookupState("error");
    }
  };

  const pick = async (hit: WikiHit) => {
    const extract = await wikipediaSummary(hit.title).catch(() => "");
    setSeed((s) => ({
      ...s,
      company: hit.title,
      summary: clip(extract || hit.description || hit.excerpt, 200),
    }));
    addSource({ url: hit.url, title: `Wikipedia: ${hit.title}`, note: clip(extract || hit.excerpt, 300) });
    setStatus(`Using ${hit.title}. Check the details below.`);
  };

  const effectiveSeed: Seed = useMemo(
    () => ({ ...seed, accent: useAccent ? seed.accent : null, hasLogo: useLogo && !!logo }),
    [seed, useAccent, useLogo, logo]
  );
  // The studio's own deck is opened from the studio, with content; it is not one of my past decks.
  const choices = useMemo(() => TEMPLATES.filter((t) => t.kind === kind && !!pastWorkFor(t.id)), [kind]);
  const briefs = useMemo(
    () => Object.fromEntries(choices.map((t) => [t.id, applySeed(t.id, effectiveSeed)])),
    [choices, effectiveSeed]
  );
  // The cover previews follow the fields after a short pause, not on every key.
  const previewBriefs = useDebounced(briefs, 350);

  const customs = useMemo<CustomTemplate[]>(() => (isClient && kind === "deck" ? readCustomTemplates() : []), [isClient, kind]);
  // Reports made from saved studio decks. They keep their own content, so they open as they are.
  const studioReports = useMemo(
    () =>
      (isClient && kind === "report" ? readCustomTemplates() : [])
        .filter(hasReport)
        .map((c) => ({ c, brief: reportFor(c), theme: reportThemeOf(c) })),
    [isClient, kind]
  );
  const customBriefs = useMemo(
    () =>
      Object.fromEntries(
        customs.map((c) => {
          const b = applySeed(c.base, { ...effectiveSeed, company: effectiveSeed.company || c.company });
          if (!effectiveSeed.accent) b.brand.accent = null; // the template's palette supplies it
          return [c.id, b];
        })
      ),
    [customs, effectiveSeed]
  );
  const previewCustomBriefs = useDebounced(customBriefs, 350);
  const customThemes = useMemo(() => Object.fromEntries(customs.map((c) => [c.id, themeOf(c)])), [customs]);

  const startCustom = (c: CustomTemplate) => {
    if (readDraft(c.id) && !window.confirm("You have a saved draft on this template. Replace it with this new one?")) return;
    saveDraft(c.id, customBriefs[c.id]);
    try {
      if (useLogo && logo) sessionStorage.setItem(seedLogoKey(c.base), logo);
      else sessionStorage.removeItem(seedLogoKey(c.base));
    } catch {
      /* ignore */
    }
    router.push(`/templates/${c.base}?t=${c.id}`);
  };

  const start = (id: string) => {
    if (readDraft(id) && !window.confirm("You have a saved draft on this template. Replace it with this new one?")) return;
    saveDraft(id, briefs[id]);
    try {
      if (useLogo && logo) sessionStorage.setItem(seedLogoKey(id), logo);
      else sessionStorage.removeItem(seedLogoKey(id));
    } catch {
      /* ignore */
    }
    router.push(`/templates/${id}`);
  };

  return (
    <section className={styles.gen} aria-label="Start a deck or report">
      <ol className={styles.steps}>
        <li className={styles.step}>
          <h2 className={styles.subhead}>1. Deck or report?</h2>
          <div className={styles.toggle} role="group" aria-label="What are you making?">
            <button type="button" aria-pressed={kind === "deck"} onClick={() => setKind("deck")}>
              A deck
            </button>
            <button type="button" aria-pressed={kind === "report"} onClick={() => setKind("report")}>
              A report
            </button>
          </div>
        </li>

        <li className={styles.step}>
          <h2 className={styles.subhead}>2. What is it about?</h2>
          <p className={styles.hint}>Optional. The covers in step 3 fill in as you type.</p>
          <div className={styles.tabs} role="group" aria-label="Start from">
            <button type="button" aria-pressed={tab === "links"} onClick={() => setTab("links")}>
              Paste links
            </button>
            <button type="button" aria-pressed={tab === "lookup"} onClick={() => setTab("lookup")}>
              Look it up
            </button>
            <button type="button" aria-pressed={tab === "skip"} onClick={() => setTab("skip")}>
              Type it in
            </button>
          </div>

          {tab === "links" && (
            <div className={styles.panel}>
              <label htmlFor="gen-links">Links about the company or topic, one per line</label>
              <textarea
                id="gen-links"
                rows={3}
                value={linksText}
                placeholder={"https://www.company.com\nhttps://news-article.com/story"}
                onChange={(e) => setLinksText(e.target.value)}
              />
              <p className={styles.hint}>
                Reads each page&rsquo;s own title, description, colour and icon. The links also go into the kickoff prompt as
                sources. Up to 6.
              </p>
              <button type="button" className={styles.action} onClick={readLinks} disabled={!linksText.trim()}>
                Read links
              </button>
              {links.length > 0 && (
                <ul className={styles.results}>
                  {links.map((l, i) => (
                    <li key={i} className={styles.result}>
                      {l.icon ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={l.icon} alt="" width={24} height={24} />
                      ) : (
                        <span className={styles.iconBlank} aria-hidden="true" />
                      )}
                      <span className={styles.resultText}>
                        <strong>{l.state === "ok" ? l.title || l.name : l.url}</strong>
                        <span className={l.state === "error" ? styles.error : styles.muted}>
                          {l.state === "loading" ? "Reading…" : l.state === "error" ? l.error : l.description || l.url}
                        </span>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {tab === "lookup" && (
            <div className={styles.panel}>
              <form
                className={styles.searchRow}
                role="search"
                onSubmit={(e) => {
                  e.preventDefault();
                  search();
                }}
              >
                <label htmlFor="gen-q" className="sr-only">
                  Company or topic
                </label>
                <input
                  id="gen-q"
                  value={query}
                  placeholder="Company or topic, for example: Grab"
                  onChange={(e) => setQuery(e.target.value)}
                />
                <button type="submit" className={styles.action} disabled={!query.trim()}>
                  Look up
                </button>
              </form>
              <p className={styles.hint}>Searches Wikipedia. Pick a result to fill in the name and a one-line summary.</p>
              {lookupState === "loading" && <p className={styles.muted}>Searching…</p>}
              {lookupState === "error" && <p className={styles.error}>The search did not work. Try again.</p>}
              {hits && hits.length === 0 && <p className={styles.muted}>Nothing found. Try another name.</p>}
              {hits && hits.length > 0 && (
                <ul className={styles.results}>
                  {hits.map((h) => (
                    <li key={h.url}>
                      <button type="button" className={styles.hit} aria-pressed={seed.company === h.title} onClick={() => pick(h)}>
                        {h.thumb ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={h.thumb} alt="" width={40} height={40} />
                        ) : (
                          <span className={styles.iconBlank} aria-hidden="true" />
                        )}
                        <span className={styles.resultText}>
                          <strong>{h.title}</strong>
                          <span className={styles.muted}>{h.description || clip(h.excerpt, 90)}</span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          <div className={styles.details}>
            <div className={styles.grid2}>
              <label>
                Company or subject
                <input value={seed.company} maxLength={140} onChange={(e) => set({ company: e.target.value })} />
              </label>
              <label>
                Working title
                <input
                  value={seed.title}
                  maxLength={140}
                  placeholder={seed.company ? `For example: Growing ${seed.company} in Singapore` : ""}
                  onChange={(e) => set({ title: e.target.value })}
                />
              </label>
              <label className={styles.wide}>
                One line under the title
                <input value={seed.summary} maxLength={240} onChange={(e) => set({ summary: e.target.value })} />
              </label>
              <label>
                Course or occasion
                <input value={seed.course} maxLength={140} onChange={(e) => set({ course: e.target.value })} />
              </label>
              <label>
                Who is it by?
                <input value={seed.people} placeholder="Names, separated by commas" onChange={(e) => set({ people: e.target.value })} />
              </label>
            </div>
            {(seed.accent || logo) && (
              <div className={styles.found}>
                {seed.accent && (
                  <label className={styles.check}>
                    <input type="checkbox" checked={useAccent} onChange={(e) => setUseAccent(e.target.checked)} />
                    <span className={styles.swatch} style={{ background: seed.accent }} aria-hidden="true" />
                    Use the site&rsquo;s colour {seed.accent}
                  </label>
                )}
                {logo && (
                  <label className={styles.check}>
                    <input type="checkbox" checked={useLogo} onChange={(e) => setUseLogo(e.target.checked)} />
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={logo} alt="" width={24} height={24} className={styles.logo} />
                    Use the site&rsquo;s icon as the logo
                  </label>
                )}
              </div>
            )}
            {seed.sources.length > 0 && (
              <div className={styles.sources}>
                <h4>Sources for the kickoff prompt</h4>
                <ul>
                  {seed.sources.map((s) => (
                    <li key={s.url}>
                      <span>{s.title || s.url}</span>
                      <button
                        type="button"
                        className={styles.small}
                        aria-label={`Remove ${s.title || s.url}`}
                        onClick={() => setSeed((x) => ({ ...x, sources: x.sources.filter((y) => y.url !== s.url) }))}
                      >
                        Remove
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </li>

        <li className={styles.step}>
          <h2 className={styles.subhead}>3. Pick a style</h2>
          <p className={styles.hint}>
            &ldquo;Use this style&rdquo; starts a new draft with your details. &ldquo;Example&rdquo; opens the template as it comes.
          </p>
          <h3 className={styles.label}>From my past {kind}s</h3>
          <ul className={styles.choices}>
            {choices.map((t) => {
              const past = pastWorkFor(t.id);
              return (
                <li key={t.id} className={styles.choice}>
                  {isClient ? (
                    <CoverThumb
                      id={t.id}
                      brief={previewBriefs[t.id] ?? briefs[t.id]}
                      logo={useLogo && logo ? logo : null}
                      className={`${styles.thumb} ${kind === "report" ? styles.thumbReport : ""}`}
                    />
                  ) : (
                    <div className={styles.thumb} style={{ aspectRatio: kind === "deck" ? "16 / 9" : "794 / 674" }} />
                  )}
                  <div className={styles.choiceBody}>
                    <span className={styles.choiceName}>{t.name}</span>
                    <span className={styles.meta}>{past ? `${past.title} · ${past.course}` : t.basedOn}</span>
                    <div className={styles.actions}>
                      <button type="button" className={styles.use} onClick={() => start(t.id)} aria-label={`Use the ${t.name} style`}>
                        Use this style
                      </button>
                      <Link href={`/templates/${t.id}`} className={styles.quiet} aria-label={`Open the ${t.name} example`}>
                        Example
                      </Link>
                      {t.liveUrl && (
                        <a href={t.liveUrl} target="_blank" rel="noopener noreferrer" className={styles.quiet} aria-label={`See ${past?.title ?? t.name} live`}>
                          Live ↗<span className="sr-only"> (opens in a new tab)</span>
                        </a>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
          {(customs.length > 0 || studioReports.length > 0) && (
            <>
              <h3 className={styles.label}>Made in the studio</h3>
              <ul className={styles.choices}>
                {customs.map((c) => (
                  <li key={c.id} className={styles.choice}>
                    <CoverThumb
                      id={c.base}
                      brief={previewCustomBriefs[c.id] ?? customBriefs[c.id]}
                      logo={useLogo && logo ? logo : c.logo}
                      cover={c.cover?.url}
                      theme={customThemes[c.id]}
                      className={styles.thumb}
                    />
                    <div className={styles.choiceBody}>
                      <span className={styles.choiceName}>{c.name}</span>
                      {!c.name.toLowerCase().includes(c.company.toLowerCase()) && <span className={styles.meta}>{c.company}</span>}
                      <div className={styles.actions}>
                        <button type="button" className={styles.use} onClick={() => startCustom(c)} aria-label={`Use the ${c.name} style`}>
                          Use this style
                        </button>
                      </div>
                    </div>
                  </li>
                ))}
                {studioReports.map(({ c, brief, theme }) => (
                  <li key={c.id} className={styles.choice}>
                    <CoverThumb id={REPORT_TEMPLATE} brief={brief} logo={c.logo} cover={c.cover?.url} theme={theme} className={`${styles.thumb} ${styles.thumbReport}`} />
                    <div className={styles.choiceBody}>
                      <span className={styles.choiceName}>{c.name}</span>
                      <span className={styles.meta}>Report from the {c.company} deck</span>
                      <div className={styles.actions}>
                        <Link href={`/templates/${REPORT_TEMPLATE}?t=${c.id}`} className={styles.use}>
                          Open the report
                        </Link>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </>
          )}
          {isClient && <Drafts />}
        </li>
      </ol>
      <p className="sr-only" aria-live="polite">
        {status}
      </p>
    </section>
  );
}

