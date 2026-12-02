import type { Metadata } from "next";
import Link from "next/link";
import { ProjectGallery, WorkFooter } from "@/components/ProjectGallery";
import styles from "@/components/Portfolio.module.css";

export const metadata: Metadata = {
  title: "Selected Work — Keziah Vickraman",
  description: "Explore AI products, sports research, and data analysis through live apps, visual studies, and interactive notebooks.",
};

export default function ProjectsPage() {
  return (
    <main className={styles.page} id="main-content">
      <header className={styles.workIntro}>
        <p className={styles.eyebrow}>PRODUCTS, PAPERS & PRACTICAL QUESTIONS</p>
        <h1>Ideas, <em>made tangible.</em></h1>
        <p>Things I’ve built and questions I’ve chased. Start with a project, explore the evidence, or go straight to the code.</p>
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
