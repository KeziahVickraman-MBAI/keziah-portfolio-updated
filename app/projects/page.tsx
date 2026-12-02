import type { Metadata } from "next";
import Link from "next/link";
import { ProjectGallery, WorkFooter } from "@/components/ProjectGallery";
import styles from "@/components/Portfolio.module.css";

export const metadata: Metadata = {
  title: "Selected Work — Keziah Vickraman",
  description: "Explore SEC earnings agents and related news-monitoring workflows, IPL sports research, and a career-preparation app under maintenance.",
};

export default function ProjectsPage() {
  return (
    <main className={styles.page} id="main-content">
      <header className={styles.workIntro}>
        <p className={styles.eyebrow}>AI AGENTS, RESEARCH & PRODUCTS</p>
        <h1>Ideas, <em>made tangible.</em></h1>
        <p>AI agents that check evidence, research that questions intuition, and tools built around practical problems. Explore the projects and the work behind them.</p>
      </header>
      <ProjectGallery />
      <section className={styles.library} aria-labelledby="library-title">
        <div><p className={styles.eyebrow}>KEEP EXPLORING</p><h2 id="library-title">Inside the notebooks</h2><p>More experiments, visualisations, and learning in practice.</p></div>
        <div className={styles.libraryLinks}>
          <Link href="/python"><strong>Python</strong><span>Machine learning, causal inference & finance</span></Link>
          <Link href="/r"><strong>R</strong><span>Statistical analysis & visual storytelling</span></Link>
          <Link href="/ai"><strong>AI</strong><span>Applied tools, workflows & learning</span></Link>
        </div>
      </section>
      <WorkFooter />
    </main>
  );
}
