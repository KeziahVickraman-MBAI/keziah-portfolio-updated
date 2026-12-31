import type { Metadata } from "next";
import Link from "next/link";
import { Generator } from "./Generator";
import styles from "./templates.module.css";

export const metadata: Metadata = {
  title: "Templates — Keziah Vickraman",
  description:
    "Start a deck or report in the style of one of my past projects, then download it to finish in Claude Code.",
};

export default function TemplatesPage() {
  return (
    <main className={styles.page} id="main-content">
      <h1 className={styles.title}>Templates</h1>
      <p className={styles.intro}>
        Start a deck or report in the style of one of my past projects, then download it to finish in Claude Code.
      </p>
      <div className={styles.cta}>
        <Link href="/templates/studio" className={styles.ctaButton}>
          Generate new template
        </Link>
        <span className={styles.ctaNote}>Or build one in a company&rsquo;s own colours.</span>
      </div>

      <Generator />
    </main>
  );
}
