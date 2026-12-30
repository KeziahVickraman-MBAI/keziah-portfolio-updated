import type { Metadata } from "next";
import Link from "next/link";
import { Studio } from "./Studio";
import styles from "./studio.module.css";

export const metadata: Metadata = {
  title: "Template studio — Keziah Vickraman",
  description: "Type a company name, get a colour palette and a rough deck in one of my layout styles, and save it as a template.",
};

export default function StudioPage() {
  return (
    <main className={styles.page} id="main-content">
      <Link href="/templates" className={styles.back}>
        ← Templates
      </Link>
      <h1 className={styles.title}>Template studio</h1>
      <p className={styles.intro}>
        Type a company name. The studio finds its logo, builds a colour palette from it, and lays out a rough deck in one
        of my layout styles. Save it to use it as a template.
      </p>
      <Studio />
    </main>
  );
}
