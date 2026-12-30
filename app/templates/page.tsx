import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { PAST_WORK } from "./lib/past-work.ts";
import { getTemplate } from "./lib/registry.ts";
import { Generator } from "./Generator";
import styles from "./templates.module.css";

export const metadata: Metadata = {
  title: "Templates — Keziah Vickraman",
  description:
    "Start a deck or report from links or a quick lookup, in the style of one of my past projects, and download it to finish in Claude Code.",
};

export default function TemplatesPage() {
  return (
    <main className={styles.page} id="main-content">
      <h1 className={styles.title}>Templates</h1>
      <p className={styles.intro}>
        Start a deck or report from a few links or a quick lookup, pick the style of one of my past projects, and download
        a project to finish in Claude Code.
      </p>
      <div className={styles.cta}>
        <Link href="/templates/studio" className={styles.ctaButton}>
          Generate new template
        </Link>
        <span className={styles.ctaNote}>Type a company name to get its colour palette and a rough deck.</span>
      </div>

      <Generator />

      <section aria-labelledby="tp-past" className={styles.group}>
        <h2 id="tp-past" className={styles.groupTitle}>
          Past work
        </h2>
        <p className={styles.groupIntro}>The decks and reports these templates come from. Edit opens the template builder.</p>
        <ul className={styles.grid}>
          {PAST_WORK.map((p) => {
            const t = getTemplate(p.template);
            if (!t) return null;
            return (
              <li key={p.template} className={styles.work}>
                <div className={`${styles.workImage} ${t.kind === "report" ? styles.workImageReport : ""}`}>
                  <Image src={p.image} alt={`First page of ${p.title}`} fill sizes="(min-width: 960px) 340px, 100vw" />
                </div>
                <div className={styles.cardBody}>
                  <span className={styles.workMeta}>
                    {p.kind} · {p.course}
                  </span>
                  <h3 className={styles.cardName}>{p.title}</h3>
                  <p className={styles.cardDesc}>{p.line}</p>
                  <div className={styles.workActions}>
                    <Link href={`/templates/${t.id}`} className={styles.edit} aria-label={`Edit ${p.title} as a template`}>
                      Edit
                    </Link>
                    {t.liveUrl && (
                      <a href={t.liveUrl} target="_blank" rel="noopener noreferrer" className={styles.view}>
                        View the live deck ↗<span className="sr-only"> (opens in a new tab)</span>
                      </a>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </section>
    </main>
  );
}
