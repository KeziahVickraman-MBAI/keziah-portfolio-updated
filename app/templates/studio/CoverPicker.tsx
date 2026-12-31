"use client";

import { useEffect, useId, useRef, useState } from "react";
import { MAX_PHOTO_CHARS, type CoverPhoto } from "../lib/custom.ts";
import { photoQuery, type PhotoChoice } from "../lib/photos.ts";
import styles from "./studio.module.css";

// Draws a picture no larger than the cover needs and returns it as a JPEG data: URL,
// so a saved template stays small enough for the browser's storage.
export function shrinkPicture(src: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      for (const [side, quality] of [[1600, 0.82], [1280, 0.76], [1000, 0.7]] as const) {
        const scale = Math.min(1, side / Math.max(img.naturalWidth, img.naturalHeight));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
        const ctx = canvas.getContext("2d");
        if (!ctx) break;
        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const out = canvas.toDataURL("image/jpeg", quality);
        if (out.length <= MAX_PHOTO_CHARS) return resolve(out);
      }
      reject(new Error("That picture is too large to keep. Try a smaller one."));
    };
    img.onerror = () => reject(new Error("That file could not be read as a picture."));
    img.src = src;
  });
}

interface Props {
  value: CoverPhoto | null;
  onChange: (cover: CoverPhoto | null) => void;
  company: string;
  description: string;
}

export function CoverPicker({ value, onChange, company, description }: Props) {
  const id = useId();
  const [canSearch, setCanSearch] = useState<boolean | null>(null);
  const [query, setQuery] = useState(() => photoQuery(company, description));
  const [photos, setPhotos] = useState<PhotoChoice[]>([]);
  const [link, setLink] = useState("");
  const [busy, setBusy] = useState<"" | "search" | "link" | "file">("");
  const [message, setMessage] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let live = true;
    fetch("/api/photos")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { search?: boolean } | null) => live && setCanSearch(!!data?.search))
      .catch(() => live && setCanSearch(false));
    return () => {
      live = false;
    };
  }, []);

  const search = async () => {
    if (!query.trim() || busy) return;
    setBusy("search");
    setMessage("");
    try {
      const res = await fetch(`/api/photos?q=${encodeURIComponent(query.trim())}`);
      const data = (await res.json().catch(() => null)) as { photos?: PhotoChoice[]; error?: string } | null;
      if (!res.ok) throw new Error(data?.error ?? "The search did not work. Try again.");
      setPhotos(data?.photos ?? []);
      if (!data?.photos?.length) setMessage("No pictures found for those words. Try others.");
    } catch (e) {
      setMessage((e as Error).message);
    } finally {
      setBusy("");
    }
  };

  const choose = (p: PhotoChoice) => {
    onChange({ url: p.url, credit: p.credit, link: p.link });
    setMessage("");
    // Unsplash asks to be told when one of its pictures is put to use.
    fetch("/api/photos", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ track: p.track }) }).catch(() => {});
  };

  const readLink = async () => {
    if (!link.trim() || busy) return;
    setBusy("link");
    setMessage("");
    try {
      const res = await fetch(`/api/photos?link=${encodeURIComponent(link.trim())}`);
      const data = (await res.json().catch(() => null)) as { url?: string; credit?: string; link?: string; error?: string } | null;
      if (!res.ok || !data?.url) throw new Error(data?.error ?? "That link could not be read.");
      onChange({ url: await shrinkPicture(data.url), credit: data.credit ?? "", link: data.link ?? "" });
      setLink("");
    } catch (e) {
      setMessage((e as Error).message);
    } finally {
      setBusy("");
    }
  };

  const onFile = async (file: File | undefined) => {
    if (!file || busy) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setMessage("Use a JPEG, PNG or WebP picture.");
      return;
    }
    setBusy("file");
    setMessage("");
    const objectUrl = URL.createObjectURL(file);
    try {
      onChange({ url: await shrinkPicture(objectUrl), credit: "", link: "" });
    } catch (e) {
      setMessage((e as Error).message);
    } finally {
      URL.revokeObjectURL(objectUrl);
      if (fileInput.current) fileInput.current.value = "";
      setBusy("");
    }
  };

  return (
    <div className={styles.picker}>
      {value && (
        <div className={styles.picked}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={value.url} alt="The chosen cover picture" />
          <div>
            <p>On the cover of the deck and the report.</p>
            {value.credit && (
              <p className={styles.muted}>
                {value.link ? (
                  <a href={value.link} target="_blank" rel="noopener noreferrer" className={styles.link}>
                    {value.credit}
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                ) : (
                  value.credit
                )}
              </p>
            )}
            <button type="button" className={styles.textButton} onClick={() => onChange(null)}>
              Remove the picture
            </button>
          </div>
        </div>
      )}

      <div className={styles.pickRow}>
        <label htmlFor={`${id}-q`}>Search Unsplash</label>
        <input
          id={`${id}-q`}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && search()}
          placeholder="e.g. milk tea, city skyline, delivery rider"
          maxLength={80}
          disabled={canSearch === false}
        />
        <button type="button" className={styles.secondary} onClick={search} disabled={!canSearch || busy !== "" || !query.trim()}>
          {busy === "search" ? "Searching" : "Search"}
        </button>
      </div>
      {canSearch === false && (
        <p className={styles.hint}>
          Unsplash search is off until the site has an Unsplash key (UNSPLASH_ACCESS_KEY on the server). A link or an upload
          works without it.
        </p>
      )}
      {photos.length > 0 && (
        <ul className={styles.photoGrid} aria-label="Pictures found on Unsplash">
          {photos.map((p) => (
            <li key={p.id}>
              <button type="button" onClick={() => choose(p)} aria-pressed={value?.url === p.url} aria-label={`Use this picture: ${p.alt || "untitled"}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.thumb} alt="" loading="lazy" />
              </button>
              <p className={styles.photoBy}>
                {p.by ? (
                  <a href={p.by} target="_blank" rel="noopener noreferrer">
                    {p.credit.replace(/^Photo: /, "").replace(/ \/ Unsplash$/, "")}
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                ) : (
                  p.credit.replace(/^Photo: /, "").replace(/ \/ Unsplash$/, "")
                )}
                {p.link && (
                  <>
                    {" / "}
                    <a href={p.link} target="_blank" rel="noopener noreferrer">
                      Unsplash
                      <span className="sr-only"> (opens in a new tab)</span>
                    </a>
                  </>
                )}
              </p>
            </li>
          ))}
        </ul>
      )}

      <div className={styles.pickRow}>
        <label htmlFor={`${id}-l`}>Or paste a link</label>
        <input
          id={`${id}-l`}
          value={link}
          onChange={(e) => setLink(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && readLink()}
          placeholder="A Pinterest pin, or the address of any picture"
          maxLength={1000}
          inputMode="url"
        />
        <button type="button" className={styles.secondary} onClick={readLink} disabled={busy !== "" || !link.trim()}>
          {busy === "link" ? "Reading" : "Use the link"}
        </button>
      </div>

      <div className={styles.pickRow}>
        <label htmlFor={`${id}-f`}>Or upload one</label>
        <input id={`${id}-f`} ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => onFile(e.target.files?.[0])} />
        <span />
      </div>

      <p className={styles.status} role="status" aria-live="polite">
        {message}
      </p>
      <p className={styles.hint}>
        Unsplash pictures are free to use and stay credited on the cover. A picture from Pinterest or another site belongs to
        whoever made it: fine for coursework, but ask before you publish it. Pinterest has no open search, so it works by link.
      </p>
    </div>
  );
}
