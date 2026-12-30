import type { Metadata } from "next";
import Link from "next/link";
import { TEMPLATES } from "./lib/registry.ts";
import type { TemplateEntry } from "./lib/types.ts";
import { CoverThumb } from "./CoverThumb";
import styles from "./templates.module.css";

export const metadata: Metadata = {
  title: "Templates — Keziah Vickraman",
  description: "Deck and report templates made from my own projects. Fill in a short form, build the outline, and download a project to finish in Claude Code.",
};

function Card({ t }: { t: TemplateEntry }) {
  return (
    <li>
      <Link href={`/templates/${t.id}`} className={styles.card}>
        <CoverThumb id={t.id} className={`${styles.thumb} ${t.kind === "report" ? styles.thumbReport : ""}`} />
        <span className={styles.cardBody}>
          <span className={styles.cardName}>{t.name}</span>
          <span className={styles.cardBased}>Based on: {t.basedOn}</span>
          <span className={styles.cardDesc}>{t.description}</span>
        </span>
      </Link>
    </li>
  );
}

export default function TemplatesPage() {
  const decks = TEMPLATES.filter((t) => t.kind === "deck");
  const reports = TEMPLATES.filter((t) => t.kind === "report");
  return (
    <main className={styles.page} id="main-content">
      <h1 className={styles.title}>Templates</h1>
      <p className={styles.intro}>
        Decks and reports I have built, turned into templates. Fill in a short form, build the outline, and download a
        project to finish in Claude Code.
      </p>

      <section aria-labelledby="tp-decks" className={styles.group}>
        <h2 id="tp-decks" className={styles.groupTitle}>Presentations</h2>
        <ul className={styles.grid}>{decks.map((t) => <Card key={t.id} t={t} />)}</ul>
      </section>

      <section aria-labelledby="tp-reports" className={styles.group}>
        <h2 id="tp-reports" className={styles.groupTitle}>Reports</h2>
        <ul className={styles.grid}>{reports.map((t) => <Card key={t.id} t={t} />)}</ul>
      </section>
    </main>
  );
}
