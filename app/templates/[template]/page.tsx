import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { TEMPLATES, getTemplate } from "../lib/registry.ts";
import { Builder } from "./Builder";
import styles from "./builder.module.css";

export const dynamicParams = false;

export function generateStaticParams() {
  return TEMPLATES.map((t) => ({ template: t.id }));
}

export async function generateMetadata(props: PageProps<"/templates/[template]">): Promise<Metadata> {
  const { template: id } = await props.params;
  const t = getTemplate(id);
  if (!t) return {};
  return {
    title: `${t.name} ${t.kind} template — Keziah Vickraman`,
    description: `${t.description} Based on ${t.basedOn}.`,
  };
}

export default async function TemplateBuilderPage(props: PageProps<"/templates/[template]">) {
  const { template: id } = await props.params;
  const t = getTemplate(id);
  if (!t) notFound();

  return (
    <main className={styles.page} id="main-content">
      <Link href="/templates" className={styles.back}>
        ← Templates
      </Link>
      <header className={styles.header}>
        <h1 className={styles.title}>
          {t.name} <span className={styles.kind}>{t.kind}</span>
        </h1>
        <p className={styles.based}>
          Based on {t.basedOn}
          {t.liveUrl && (
            <>
              {" · "}
              <a href={t.liveUrl} target="_blank" rel="noopener noreferrer">
                See the full example ↗<span className="sr-only"> (opens in a new tab)</span>
              </a>
            </>
          )}
        </p>
      </header>
      <Builder id={t.id} />
    </main>
  );
}
