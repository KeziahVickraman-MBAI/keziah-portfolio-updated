"use client";

import { useId } from "react";
import { LIMITS, type Brief } from "../lib/brief.ts";
import type { TemplateEntry } from "../lib/types.ts";
import { templateUrl } from "../sources";
import type { Update } from "./Builder";
import { TextField } from "./BriefForm";
import styles from "./builder.module.css";

function move<T>(list: T[], from: number, to: number) {
  if (to < 0 || to >= list.length) return;
  const [item] = list.splice(from, 1);
  list.splice(to, 0, item);
}

function LayoutPicker({
  template,
  value,
  onChange,
  label,
}: {
  template: TemplateEntry;
  value: string;
  onChange: (v: string) => void;
  label: string;
}) {
  const name = useId();
  return (
    <div role="radiogroup" aria-label={label} className={styles.picker}>
      {template.layouts.map((l) => (
        <label key={l.id} className={styles.pick}>
          <input type="radio" name={name} value={l.id} checked={value === l.id} onChange={() => onChange(l.id)} />
          <span
            className={`${styles.pickThumb} ${template.kind === "report" ? styles.pickThumbReport : ""}`}
            style={{
              WebkitMaskImage: `url(${templateUrl(template.id, `thumbs/${l.id}.svg`)})`,
              maskImage: `url(${templateUrl(template.id, `thumbs/${l.id}.svg`)})`,
            }}
            aria-hidden="true"
          />
          <span className={styles.pickLabel}>{l.label}</span>
        </label>
      ))}
    </div>
  );
}

function RowControls({
  index,
  count,
  noun,
  onMove,
  onRemove,
}: {
  index: number;
  count: number;
  noun: string;
  onMove: (to: number) => void;
  onRemove: () => void;
}) {
  return (
    <div className={styles.rowControls}>
      <button type="button" className={styles.smallButton} disabled={index === 0} onClick={() => onMove(index - 1)} aria-label={`Move ${noun} up`}>
        ↑
      </button>
      <button
        type="button"
        className={styles.smallButton}
        disabled={index === count - 1}
        onClick={() => onMove(index + 1)}
        aria-label={`Move ${noun} down`}
      >
        ↓
      </button>
      <button type="button" className={styles.smallButton} disabled={count <= 1} onClick={onRemove} aria-label={`Remove ${noun}`}>
        Remove
      </button>
    </div>
  );
}

export function OutlineEditor({ template, brief, update }: { template: TemplateEntry; brief: Brief; update: Update }) {
  const firstLayout = template.layouts[0]?.id ?? "";

  return (
    <fieldset>
      <legend>Outline</legend>
      <div className={styles.row2}>
        {brief.kind === "deck" ? (
          <>
            <TextField label="Agenda heading" value={brief.agenda.heading} onChange={(v) => update((b) => void (b.kind === "deck" && (b.agenda.heading = v)))} />
            <TextField
              label="Line under the agenda heading"
              value={brief.agenda.tagline}
              max={240}
              onChange={(v) => update((b) => void (b.kind === "deck" && (b.agenda.tagline = v)))}
            />
          </>
        ) : (
          <>
            <TextField
              label="Contents heading"
              value={brief.contents.heading}
              onChange={(v) => update((b) => void (b.kind === "report" && (b.contents.heading = v)))}
            />
            <TextField
              label="Line under the contents heading"
              value={brief.contents.tagline}
              max={240}
              onChange={(v) => update((b) => void (b.kind === "report" && (b.contents.tagline = v)))}
            />
          </>
        )}
      </div>

      <ol className={styles.sections}>
        {brief.sections.map((s, i) => {
          const noun = `section ${i + 1}`;
          return (
            <li key={i} className={styles.section}>
              <div className={styles.sectionHead}>
                <h3>Section {String(i + 1).padStart(2, "0")}</h3>
                <RowControls
                  index={i}
                  count={brief.sections.length}
                  noun={noun}
                  onMove={(to) => update((b) => move(b.sections as unknown[], i, to))}
                  onRemove={() => update((b) => void b.sections.splice(i, 1))}
                />
              </div>
              <TextField label="Section title" value={s.title} onChange={(v) => update((b) => void (b.sections[i].title = v))} />
              <TextField label="One-line note" max={240} value={s.note} onChange={(v) => update((b) => void (b.sections[i].note = v))} />

              {brief.kind === "deck" && "slides" in s && (
                <>
                  <label className={styles.check}>
                    <input
                      type="checkbox"
                      checked={s.divider}
                      onChange={(e) => update((b) => void (b.kind === "deck" && (b.sections[i].divider = e.target.checked)))}
                    />
                    Start with a divider slide
                  </label>
                  <ol className={styles.items}>
                    {s.slides.map((sl, j) => (
                      <li key={j} className={styles.item}>
                        <div className={styles.itemHead}>
                          <span>Slide {j + 1}</span>
                          <RowControls
                            index={j}
                            count={s.slides.length}
                            noun={`slide ${j + 1} of ${noun}`}
                            onMove={(to) => update((b) => void (b.kind === "deck" && move(b.sections[i].slides, j, to)))}
                            onRemove={() => update((b) => void (b.kind === "deck" && b.sections[i].slides.splice(j, 1)))}
                          />
                        </div>
                        <LayoutPicker
                          template={template}
                          value={sl.layout}
                          label={`Layout for slide ${j + 1} of ${noun}`}
                          onChange={(v) => update((b) => void (b.kind === "deck" && (b.sections[i].slides[j].layout = v)))}
                        />
                        <TextField
                          label="What does this slide claim?"
                          value={sl.headline}
                          onChange={(v) => update((b) => void (b.kind === "deck" && (b.sections[i].slides[j].headline = v)))}
                        />
                      </li>
                    ))}
                  </ol>
                  <button
                    type="button"
                    className={styles.addButton}
                    disabled={s.slides.length >= LIMITS.slidesPerSection}
                    onClick={() => update((b) => void (b.kind === "deck" && b.sections[i].slides.push({ layout: firstLayout, headline: "" })))}
                  >
                    Add slide
                  </button>
                  {s.slides.length >= LIMITS.slidesPerSection && <span className={styles.hint}> Up to {LIMITS.slidesPerSection} slides per section.</span>}
                </>
              )}

              {brief.kind === "report" && "blocks" in s && (
                <>
                  <TextField
                    label="Subsection headings, one per line"
                    multiline
                    max={1000}
                    value={s.subsections.join("\n")}
                    onChange={(v) =>
                      update(
                        (b) =>
                          void (b.kind === "report" &&
                            (b.sections[i].subsections = v.split("\n").slice(0, LIMITS.subsections)))
                      )
                    }
                    hint={`Up to ${LIMITS.subsections}.`}
                  />
                  <ol className={styles.items}>
                    {s.blocks.map((bl, j) => (
                      <li key={j} className={styles.item}>
                        <div className={styles.itemHead}>
                          <span>Block {j + 1}</span>
                          <RowControls
                            index={j}
                            count={s.blocks.length}
                            noun={`block ${j + 1} of ${noun}`}
                            onMove={(to) => update((b) => void (b.kind === "report" && move(b.sections[i].blocks, j, to)))}
                            onRemove={() => update((b) => void (b.kind === "report" && b.sections[i].blocks.splice(j, 1)))}
                          />
                        </div>
                        <LayoutPicker
                          template={template}
                          value={bl.type}
                          label={`Type of block ${j + 1} of ${noun}`}
                          onChange={(v) => update((b) => void (b.kind === "report" && (b.sections[i].blocks[j].type = v)))}
                        />
                        <TextField
                          label="Caption or label"
                          value={bl.caption}
                          onChange={(v) => update((b) => void (b.kind === "report" && (b.sections[i].blocks[j].caption = v)))}
                        />
                      </li>
                    ))}
                  </ol>
                  <button
                    type="button"
                    className={styles.addButton}
                    disabled={s.blocks.length >= LIMITS.blocksPerSection}
                    onClick={() => update((b) => void (b.kind === "report" && b.sections[i].blocks.push({ type: firstLayout, caption: "" })))}
                  >
                    Add block
                  </button>
                  {s.blocks.length >= LIMITS.blocksPerSection && <span className={styles.hint}> Up to {LIMITS.blocksPerSection} blocks per section.</span>}
                </>
              )}
            </li>
          );
        })}
      </ol>
      <button
        type="button"
        className={styles.addButton}
        disabled={brief.sections.length >= LIMITS.sections}
        onClick={() =>
          update((b) => {
            if (b.kind === "deck") b.sections.push({ title: "New section", note: "", divider: true, slides: [{ layout: firstLayout, headline: "" }] });
            else b.sections.push({ title: "New section", note: "", subsections: [], blocks: [{ type: firstLayout, caption: "" }] });
          })
        }
      >
        Add section
      </button>
      {brief.sections.length >= LIMITS.sections && <span className={styles.hint}> Up to {LIMITS.sections} sections.</span>}

      <div className={styles.field}>
        <label className={styles.check}>
          <input type="checkbox" checked={brief.appendix.include} onChange={(e) => update((b) => void (b.appendix.include = e.target.checked))} />
          Include an appendix
        </label>
      </div>
      {brief.appendix.include && (
        <TextField
          label="Appendix items, one per line"
          multiline
          max={2000}
          value={brief.appendix.items.join("\n")}
          onChange={(v) => update((b) => void (b.appendix.items = v.split("\n").slice(0, LIMITS.appendixItems)))}
        />
      )}
      {brief.kind === "deck" ? (
        <div className={styles.row2}>
          <TextField label="Closing line" value={brief.closing.line} onChange={(v) => update((b) => void (b.kind === "deck" && (b.closing.line = v)))} />
          <TextField label="Closing note" max={240} value={brief.closing.note} onChange={(v) => update((b) => void (b.kind === "deck" && (b.closing.note = v)))} />
        </div>
      ) : (
        <label className={styles.check}>
          <input
            type="checkbox"
            checked={brief.references}
            onChange={(e) => update((b) => void (b.kind === "report" && (b.references = e.target.checked)))}
          />
          Include a references section
        </label>
      )}
    </fieldset>
  );
}
