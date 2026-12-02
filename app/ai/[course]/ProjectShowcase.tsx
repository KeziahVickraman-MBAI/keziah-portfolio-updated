"use client";

import { useState } from "react";
import styles from "./ProjectShowcase.module.css";

type Preview = { title: string; url: string; caption: string; lookFor: string; status?: string };
const PREVIEWS: Record<string, Preview[]> = {
  "agentic-ai-rag": [
    {
      title: "RAG Guessing Game",
      url: "https://rag-guess.vercel.app/",
      caption: "The agent-based guessing-game exercise, shown here as a live project.",
      lookFor: "How a game turns a knowledge-retrieval exercise into something you can try.",
    },
  ],
  "vibe-coding": [
    {
      title: "ASL Translator App",
      url: "https://asl-translator-app.vercel.app/",
      caption: "The application from my idea-to-product workflow, from design through deployment.",
      lookFor: "The interface and interaction design. Open the full app for any features that need device permissions.",
    },
  ],
  "autonomous-ai-agents": [
    {
      title: "SimplyGo Transport News Watch",
      url: "https://keziahvickraman-mbai.github.io/simplygo-news-dashboard/",
      caption: "The output of the daily monitoring pipeline: a live archive of transport-news briefings.",
      lookFor: "SimplyGo highlights, competitor tags, dated reports, and links back to the original stories.",
    },
  ],
  "human-ai-collaboration": [
    {
      title: "AI Job Scouter",
      url: "https://keziahvickraman-mbai.github.io/ai-job-scout/",
      caption: "An agent project for recurring job research, with my judgment guiding which roles to pursue.",
      lookFor: "How the research is organised for review, rather than leaving it as a long chat response.",
    },
    {
      title: "Group UI Comparison",
      url: "https://mgmt6110week05group2comparison.vercel.app/",
      caption: "The group’s interface-comparison work from the usability-heuristics exercise.",
      lookFor: "The interfaces being compared and the reasoning behind the review.",
    },
  ],
  "accounting-with-ai": [
    {
      title: "Earnings Call Watcher and Assessor",
      url: "https://keziahvickraman-mbai.github.io/extract-earnings-assessor-1/",
      caption: "The report dashboard for a two-agent workflow: extraction followed by independent assessment.",
      lookFor: "How reported figures and management commentary are presented alongside the evidence used to assess them.",
      status: "In development",
    },
  ],
};

export function ProjectShowcase({ courseId }: { courseId: string }) {
  const [active, setActive] = useState(0);
  const projects = PREVIEWS[courseId];
  if (!projects?.length) return null;
  const project = projects[active];

  return (
    <section className={styles.showcase} aria-labelledby="work-preview-heading">
      <header className={styles.heading}>
        <div>
          <p className={styles.eyebrow}>SEE THE WORK</p>
          <h2 id="work-preview-heading">From the idea to the actual project.</h2>
        </div>
        <a className={styles.jumpLink} href="#course-writeup">Read the write-up</a>
      </header>
      {projects.length > 1 && (
        <div className={styles.selector} role="group" aria-label="Choose a project to preview">
          {projects.map((item, index) => (
            <button key={item.url} type="button" aria-pressed={active === index} aria-controls="live-project-preview" onClick={() => setActive(index)}>{item.title}</button>
          ))}
        </div>
      )}
      <div className={styles.frame} id="live-project-preview">
        <div className={styles.toolbar}>
          <div><strong>{project.title}</strong><span>{project.status ?? "Live project"}</span></div>
          <a href={project.url} target="_blank" rel="noopener noreferrer">Open full project<span className="sr-only"> (opens in a new tab)</span></a>
        </div>
        <iframe
          key={project.url}
          title={`${project.title} — live project preview`}
          src={project.url}
          loading="lazy"
          referrerPolicy="strict-origin-when-cross-origin"
          sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox"
          className={styles.preview}
        />
      </div>
      <div className={styles.caption}>
        <p>{project.caption}</p>
        <p><strong>Look for</strong> {project.lookFor}</p>
      </div>
      <p className={styles.hint}>Scroll inside the preview to explore. If it doesn’t load here, use “Open full project”.</p>
    </section>
  );
}
