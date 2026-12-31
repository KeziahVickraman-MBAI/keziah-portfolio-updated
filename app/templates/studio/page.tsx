import type { Metadata } from "next";
import Link from "next/link";
import { Studio } from "./Studio";
import styles from "./studio.module.css";

export const metadata: Metadata = {
  title: "Template studio — Keziah Vickraman",
  description: "Type a company name. The studio looks it up, shows what it found with sources, and builds a deck and a matching report from it in the company's colours.",
};

export default function StudioPage() {
  return (
    <main className={styles.page} id="main-content">
      <Link href="/templates" className={styles.back}>
        ← Templates
      </Link>
      <h1 className={styles.title}>Template studio</h1>
      <p className={styles.intro}>
        Type a company name. The studio looks the company up, shows what it found and where, and builds a deck from it in
        the company&rsquo;s colours. The same content also comes as a report. Save it to keep both as a template.
      </p>
      <Studio />
    </main>
  );
}
