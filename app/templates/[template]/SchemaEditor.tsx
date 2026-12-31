"use client";

import { useState } from "react";
import { validateBrief, type Brief, type BriefError } from "../lib/brief.ts";
import styles from "./builder.module.css";

export function SchemaEditor({ brief, onValid }: { brief: Brief; onValid: (b: Brief) => void }) {
  const [text, setText] = useState(() => JSON.stringify(brief, null, 2));
  const [errors, setErrors] = useState<BriefError[]>([]);
  const [status, setStatus] = useState("");
  // The brief this editor last sent up. If the brief changes from elsewhere (a reset), show it.
  const [sent, setSent] = useState<Brief>(brief);
  if (brief !== sent) {
    setSent(brief);
    setText(JSON.stringify(brief, null, 2));
    setErrors([]);
  }

  const apply = (value: string) => {
    setText(value);
    let parsed: unknown;
    try {
      parsed = JSON.parse(value);
    } catch (e) {
      setErrors([{ path: "", message: `Not valid JSON: ${(e as Error).message}` }]);
      return;
    }
    // Images are set with the form's file inputs, never from here.
    if (parsed && typeof parsed === "object" && "brand" in parsed) {
      const brand = (parsed as { brand: Record<string, unknown> }).brand;
      if (brand && typeof brand === "object") {
        brand.logo = brief.brand.logo;
        brand.coverImage = brief.brand.coverImage;
      }
    }
    const r = validateBrief(parsed);
    if (r.ok) {
      setErrors([]);
      setSent(r.brief);
      onValid(r.brief);
    } else setErrors(r.errors);
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setStatus("JSON copied");
    } catch {
      setStatus("Copy failed. Select the text and press Ctrl or Cmd + C.");
    }
  };
  const paste = async () => {
    try {
      apply(await navigator.clipboard.readText());
      setStatus("Pasted from the clipboard");
    } catch {
      setStatus("The browser did not allow reading the clipboard. Paste into the box instead.");
    }
  };

  return (
    <div className={styles.schema}>
      <p className={styles.hint}>
        The same data as the form, as JSON. Changes apply as soon as they are valid. Logo and cover image are set in the
        form.
      </p>
      <label htmlFor="tp-schema" className="sr-only">
        Brief as JSON
      </label>
      <textarea
        id="tp-schema"
        className={styles.schemaText}
        spellCheck={false}
        value={text}
        onChange={(e) => apply(e.target.value)}
        aria-describedby="tp-schema-errors"
        aria-invalid={errors.length > 0}
      />
      <div className={styles.buttons}>
        <button type="button" className={styles.smallButton} onClick={copy}>
          Copy JSON
        </button>
        <button
          type="button"
          className={styles.smallButton}
          onClick={() => {
            try {
              setText(JSON.stringify(JSON.parse(text), null, 2));
            } catch {
              /* errors already shown */
            }
          }}
        >
          Format
        </button>
        <button type="button" className={styles.smallButton} onClick={paste}>
          Paste a brief
        </button>
      </div>
      <div id="tp-schema-errors" aria-live="polite">
        {errors.length > 0 && (
          <>
            <p className={styles.error}>The preview shows the last valid version. Fix these to update it:</p>
            <ul className={styles.errorList}>
              {errors.slice(0, 12).map((e, i) => (
                <li key={i}>
                  {e.path && <code>{e.path}</code>} {e.message}
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
      <p className="sr-only" aria-live="polite">
        {status}
      </p>
      {status && <p className={styles.hint}>{status}</p>}
    </div>
  );
}
