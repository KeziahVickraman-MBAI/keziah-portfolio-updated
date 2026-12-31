"use client";

import { useId, type ReactNode } from "react";
import { contrast, derive, inkFor, LIMITS, type Brief, type Output } from "../lib/brief.ts";
import type { TemplateEntry } from "../lib/types.ts";
import type { Update, Uploads } from "./Builder";
import { OutlineEditor } from "./OutlineEditor";
import styles from "./builder.module.css";

interface Props {
  template: TemplateEntry;
  defaultAccent: string;
  brief: Brief;
  update: Update;
  uploads: Uploads;
  setUploads: (fn: (u: Uploads) => Uploads) => void;
}

export function Field({
  label,
  hint,
  children,
  id,
}: {
  label: string;
  hint?: ReactNode;
  children: (id: string, hintId?: string) => ReactNode;
  id?: string;
}) {
  const auto = useId();
  const fid = id ?? auto;
  const hintId = hint ? `${fid}-hint` : undefined;
  return (
    <div className={styles.field}>
      <label htmlFor={fid}>{label}</label>
      {children(fid, hintId)}
      {hint && (
        <p className={styles.hint} id={hintId}>
          {hint}
        </p>
      )}
    </div>
  );
}

export function TextField({
  label,
  hint,
  value,
  onChange,
  placeholder,
  max = LIMITS.short,
  multiline,
  type = "text",
}: {
  label: string;
  hint?: ReactNode;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  max?: number;
  multiline?: boolean;
  type?: string;
}) {
  return (
    <Field label={label} hint={hint}>
      {(id, hintId) =>
        multiline ? (
          <textarea
            id={id}
            aria-describedby={hintId}
            value={value}
            maxLength={max}
            placeholder={placeholder}
            rows={3}
            onChange={(e) => onChange(e.target.value)}
          />
        ) : (
          <input
            id={id}
            type={type}
            aria-describedby={hintId}
            value={value}
            maxLength={max}
            placeholder={placeholder}
            onChange={(e) => onChange(e.target.value)}
          />
        )
      }
    </Field>
  );
}

const MAX_IMAGE = 2 * 1024 * 1024;
const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp", "image/svg+xml"];
const EXT: Record<string, string> = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp", "image/svg+xml": "svg" };

function ImageInput({
  label,
  kind,
  uploads,
  setUploads,
  update,
  remote,
}: {
  label: string;
  kind: "logo" | "coverImage";
  remote?: string | null; // a picture kept at its own address (https), shown when there is no upload
  uploads: Uploads;
  setUploads: Props["setUploads"];
  update: Update;
}) {
  const id = useId();
  const current = uploads[kind];
  const msgId = `${id}-msg`;
  const onFile = (file: File | undefined, input: HTMLInputElement) => {
    const msg = document.getElementById(msgId);
    if (!file) return;
    if (!IMAGE_TYPES.includes(file.type)) {
      if (msg) msg.textContent = "Use a PNG, JPEG, WebP or SVG file.";
      input.value = "";
      return;
    }
    if (file.size > MAX_IMAGE) {
      if (msg) msg.textContent = `That file is ${(file.size / 1024 / 1024).toFixed(1)} MB. The limit is 2 MB.`;
      input.value = "";
      return;
    }
    if (msg) msg.textContent = "";
    const path = `assets/${kind === "logo" ? "logo" : "cover"}.${EXT[file.type]}`;
    setUploads((u) => ({ ...u, [kind]: { file, url: URL.createObjectURL(file), path } }));
    update((b) => {
      b.brand[kind] = path;
      if (kind === "coverImage") delete b.brand.coverCredit;
    });
  };
  const remove = () => {
    setUploads((u) => ({ ...u, [kind]: undefined }));
    update((b) => {
      b.brand[kind] = null;
      if (kind === "coverImage") delete b.brand.coverCredit;
    });
  };
  return (
    <div className={styles.field}>
      <label htmlFor={id}>{label}</label>
      <div className={styles.imageRow}>
        {(current || remote) && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={current?.url ?? remote ?? ""} alt="" className={styles.imageThumb} />
        )}
        <input
          id={id}
          type="file"
          accept={IMAGE_TYPES.join(",")}
          aria-describedby={msgId}
          onChange={(e) => onFile(e.target.files?.[0], e.target)}
        />
        {(current || remote) && (
          <button type="button" className={styles.smallButton} onClick={remove}>
            Remove
          </button>
        )}
      </div>
      <p className={styles.error} id={msgId} aria-live="polite" />
    </div>
  );
}

export function BriefForm({ template, defaultAccent, brief, update, uploads, setUploads }: Props) {
  const d = derive(brief);
  const isDeck = brief.kind === "deck";
  const accent = brief.brand.accent ?? defaultAccent;
  const accentInk = inkFor(accent, template.ink);
  const lowContrast = contrast(accent, accentInk) < 4.5;
  const pdfName = `${d.slug}_${isDeck ? "slides" : "report"}.pdf`;
  const toggleOutput = (o: Output, on: boolean) =>
    update((b) => {
      b.build.outputs = on ? Array.from(new Set([...b.build.outputs, o])) : b.build.outputs.filter((x) => x !== o);
    });

  return (
    <form className={styles.form} onSubmit={(e) => e.preventDefault()}>
      <fieldset>
        <legend>The project</legend>
        <TextField
          label="What should the files be called?"
          hint={
            <>
              Downloads will be named <code>{d.slug}_vercel.zip</code> and <code>{pdfName}</code>
            </>
          }
          value={brief.project}
          max={60}
          onChange={(v) => update((b) => void (b.project = v))}
        />
        <TextField
          label="Which company or organisation is this about?"
          value={brief.company}
          onChange={(v) => update((b) => void (b.company = v))}
        />
        <TextField label="What is the title?" value={brief.cover.title} onChange={(v) => update((b) => void (b.cover.title = v))} />
        <TextField
          label="Which words in the title should stand out?"
          hint="Copy them exactly from the title. Leave empty for none."
          value={brief.cover.emphasis}
          onChange={(v) => update((b) => void (b.cover.emphasis = v))}
        />
        <TextField
          label="One line under the title"
          value={brief.cover.subtitle}
          max={240}
          onChange={(v) => update((b) => void (b.cover.subtitle = v))}
        />
        <TextField
          label="Line above the title"
          hint="For example: Group project, Final report, Pitch."
          value={brief.cover.eyebrow}
          onChange={(v) => update((b) => void (b.cover.eyebrow = v))}
        />
      </fieldset>

      <fieldset>
        <legend>Who and when</legend>
        <div className={styles.row3}>
          <TextField label="Course or occasion" value={brief.people.course} onChange={(v) => update((b) => void (b.people.course = v))} />
          <TextField label="Group or team" value={brief.people.group} onChange={(v) => update((b) => void (b.people.group = v))} />
          <TextField label="Date" value={brief.people.date} max={60} onChange={(v) => update((b) => void (b.people.date = v))} />
        </div>
        <div className={styles.field}>
          <span className={styles.groupLabel} id="tp-people">
            Who is it by?
          </span>
          <ul className={styles.people} aria-labelledby="tp-people">
            {brief.people.members.map((m, i) => (
              <li key={i} className={styles.personRow}>
                <input
                  aria-label={`Person ${i + 1} name`}
                  value={m.name}
                  maxLength={LIMITS.short}
                  placeholder="Name"
                  onChange={(e) => update((b) => void (b.people.members[i].name = e.target.value))}
                />
                {!isDeck && (
                  <input
                    aria-label={`Person ${i + 1} ID`}
                    value={m.id}
                    maxLength={40}
                    placeholder="ID (optional)"
                    className={styles.idInput}
                    onChange={(e) => update((b) => void (b.people.members[i].id = e.target.value))}
                  />
                )}
                <button
                  type="button"
                  className={styles.smallButton}
                  aria-label={`Remove ${m.name || `person ${i + 1}`}`}
                  onClick={() => update((b) => void b.people.members.splice(i, 1))}
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
          <button
            type="button"
            className={styles.addButton}
            disabled={brief.people.members.length >= LIMITS.members}
            onClick={() => update((b) => void b.people.members.push({ name: "", id: "" }))}
          >
            Add person
          </button>
          {brief.people.members.length >= LIMITS.members && <span className={styles.hint}> Up to {LIMITS.members} people.</span>}
        </div>
        {!isDeck && (
          <TextField
            label="Submitted to"
            value={brief.people.submittedTo}
            onChange={(v) => update((b) => void (b.people.submittedTo = v))}
          />
        )}
        <TextField
          label="Footer line"
          hint="Leave empty to use the title, group and course."
          placeholder={[brief.cover.title, brief.people.group, brief.people.course].filter(Boolean).join(" · ")}
          value={brief.footer}
          onChange={(v) => update((b) => void (b.footer = v))}
        />
      </fieldset>

      <OutlineEditor template={template} brief={brief} update={update} />

      <fieldset>
        <legend>Look</legend>
        <div className={styles.field}>
          <label htmlFor="tp-accent">Accent colour</label>
          <div className={styles.colorRow}>
            <input
              type="color"
              aria-label="Pick accent colour"
              value={accent}
              onChange={(e) => update((b) => void (b.brand.accent = e.target.value.toUpperCase()))}
            />
            <input
              id="tp-accent"
              value={brief.brand.accent ?? ""}
              placeholder={defaultAccent}
              maxLength={7}
              className={styles.hexInput}
              onChange={(e) => {
                const v = e.target.value.trim();
                if (v === "") update((b) => void (b.brand.accent = null));
                else if (/^#[0-9a-fA-F]{6}$/.test(v)) update((b) => void (b.brand.accent = v.toUpperCase()));
              }}
            />
            <button
              type="button"
              className={styles.smallButton}
              disabled={brief.brand.accent === null}
              onClick={() => update((b) => void (b.brand.accent = null))}
            >
              Use the template&rsquo;s colour
            </button>
          </div>
          {lowContrast && (
            <p className={styles.warn} role="status">
              Text on this colour has a contrast of {contrast(accent, accentInk).toFixed(1)}:1, under the 4.5:1 needed for
              easy reading.
            </p>
          )}
        </div>
        <ImageInput label="Logo" kind="logo" uploads={uploads} setUploads={setUploads} update={update} />
        <ImageInput
          label="Cover image"
          kind="coverImage"
          uploads={uploads}
          setUploads={setUploads}
          update={update}
          remote={/^https:\/\//.test(brief.brand.coverImage ?? "") ? brief.brand.coverImage : null}
        />
        <p className={styles.hint}>PNG, JPEG, WebP or SVG, up to 2 MB. Images stay in this browser until you download.</p>
      </fieldset>

      <details className={styles.details}>
        <summary>For the kickoff prompt</summary>
        <p className={styles.hint}>These answers shape the prompt, not the pages.</p>
        <TextField label="What must this achieve?" multiline max={LIMITS.long} value={brief.build.purpose} onChange={(v) => update((b) => void (b.build.purpose = v))} />
        <TextField label="Who is the audience?" multiline max={LIMITS.long} value={brief.build.audience} onChange={(v) => update((b) => void (b.build.audience = v))} />
        <TextField
          label="What is the one message people should leave with?"
          multiline
          max={LIMITS.long}
          value={brief.build.keyMessage}
          onChange={(v) => update((b) => void (b.build.keyMessage = v))}
        />
        <TextField label="Tone" placeholder="For example: confident and plain, no jargon" value={brief.build.tone} max={LIMITS.long} onChange={(v) => update((b) => void (b.build.tone = v))} />
        <TextField
          label="What source material will you give Claude Code?"
          multiline
          max={LIMITS.long}
          value={brief.build.sources}
          onChange={(v) => update((b) => void (b.build.sources = v))}
        />
        {brief.kind === "deck" ? (
          <div className={styles.row2}>
            <TextField
              label="How many minutes?"
              type="number"
              value={brief.minutes === null ? "" : String(brief.minutes)}
              onChange={(v) => update((b) => void (b.kind === "deck" && (b.minutes = v === "" ? null : Math.max(0, Math.round(Number(v)) || 0))))}
            />
            <label className={styles.check}>
              <input
                type="checkbox"
                checked={brief.speakerNotes}
                onChange={(e) => update((b) => void (b.kind === "deck" && (b.speakerNotes = e.target.checked)))}
              />
              Speaker notes
            </label>
          </div>
        ) : (
          <div className={styles.row2}>
            <TextField
              label="Word limit"
              type="number"
              value={brief.wordLimit === null ? "" : String(brief.wordLimit)}
              onChange={(v) => update((b) => void (b.kind === "report" && (b.wordLimit = v === "" ? null : Math.max(0, Math.round(Number(v)) || 0))))}
            />
            <TextField
              label="Citation style"
              value={brief.citationStyle}
              max={60}
              onChange={(v) => update((b) => void (b.kind === "report" && (b.citationStyle = v)))}
            />
          </div>
        )}
        <fieldset className={styles.inner}>
          <legend>Outputs</legend>
          <label className={styles.check}>
            <input type="checkbox" checked disabled /> The web version
          </label>
          <label className={styles.check}>
            <input type="checkbox" checked={brief.build.outputs.includes("pdf")} onChange={(e) => toggleOutput("pdf", e.target.checked)} /> PDF
          </label>
          {isDeck ? (
            <label className={styles.check}>
              <input type="checkbox" checked={brief.build.outputs.includes("pptx")} onChange={(e) => toggleOutput("pptx", e.target.checked)} /> PowerPoint
            </label>
          ) : (
            <label className={styles.check}>
              <input type="checkbox" checked={brief.build.outputs.includes("docx")} onChange={(e) => toggleOutput("docx", e.target.checked)} /> Word
            </label>
          )}
          <label className={styles.check}>
            <input
              type="checkbox"
              checked={brief.build.deploy === "vercel"}
              onChange={(e) => update((b) => void (b.build.deploy = e.target.checked ? "vercel" : "none"))}
            />{" "}
            Deploy to Vercel
          </label>
        </fieldset>
        <TextField label="Anything else?" multiline max={LIMITS.long} value={brief.build.extra} onChange={(v) => update((b) => void (b.build.extra = v))} />
      </details>
    </form>
  );
}
