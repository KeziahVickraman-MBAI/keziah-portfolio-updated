import Image from "next/image";
import Link from "next/link";
import styles from "./Portfolio.module.css";

const PROJECTS = [
  {
    id: "earnings",
    category: "AI AGENTS / FINANCIAL RESEARCH",
    status: "In development",
    title: "Earnings Call Watcher and Assessor",
    description: "Two agents, two perspectives on an earnings release. A watcher extracts figures and management commentary; an assessor checks the evidence against SEC filings and quarterly data, ready for my review.",
    tags: ["Claude Routines", "SEC filings", "Evidence checking"],
    previewTitle: "EARNINGS INTELLIGENCE",
    previewLabel: "FROM SEC RELEASE TO REVIEW",
    headline: "Read the numbers.",
    emphasis: "Question the narrative.",
    stages: [
      { icon: "⌕", title: "Watch", detail: "Extract figures & quotations" },
      { icon: "✓", title: "Assess", detail: "Check against SEC filings" },
      { icon: "◎", title: "Review", detail: "Evidence-backed briefing" },
    ],
    foot: "Source-linked evidence. Human judgment at the final step.",
    caption: "Planned agent workflow · In development",
    href: "https://keziahvickraman-mbai.github.io/extract-earnings-assessor-1/",
    action: "View report dashboard",
    detailHref: "/ai/accounting-with-ai#earnings-watcher-assessor-heading",
    detailLabel: "How the agents work",
    code: "https://github.com/KeziahVickraman-MBAI/extract-earnings-assessor-1",
  },
  {
    id: "cricket",
    category: "SPORTS / RESEARCH",
    status: "Paper · refining",
    title: "Benching the All-Rounder",
    description: "Did one rule change reshape cricket? An econometrics study of the IPL Impact Player rule, scoring, and the changing role of all-rounders.",
    tags: ["R", "Synthetic control", "Causal inference"],
    previewTitle: "",
    previewLabel: "",
    headline: "",
    emphasis: "",
    stages: [],
    foot: "",
    caption: "",
    href: "https://keziahvickraman.github.io/ipl-impact-player/ipl_impact_player_paper.html",
    action: "Read study",
    detailHref: null,
    detailLabel: null,
    code: "https://github.com/KeziahVickraman/ipl-impact-player",
  },
  {
    id: "career",
    category: "AI / PRODUCT",
    status: "Under maintenance",
    title: "Masters Career App",
    description: "A career-preparation app connecting relevant repositories, interview practice, and job discovery. I’m currently fixing the app; some features may not work as expected.",
    tags: ["AI-assisted preparation", "SMU Masters"],
    previewTitle: "CAREER COMPANION",
    previewLabel: "FROM EXPLORING TO INTERVIEWING",
    headline: "Your next role.",
    emphasis: "Your own roadmap.",
    stages: [
      { icon: "⌘", title: "Discover", detail: "Relevant GitHub repos" },
      { icon: "✦", title: "Prepare", detail: "Role-specific questions" },
      { icon: "◎", title: "Apply", detail: "Singapore job listings" },
    ],
    foot: "A personalised path from skills to opportunities.",
    caption: "Product workflow illustration · App under maintenance",
    href: "https://smu-masters-career-app.vercel.app/",
    action: "Preview app · being fixed",
    detailHref: null,
    detailLabel: null,
    code: "https://github.com/KeziahVickraman/smu-masters-career-app",
  },
];

export function ProjectGallery() {
  return (
    <div className={styles.gallery}>
      {PROJECTS.map((project, index) => (
        <article key={project.id} className={`${styles.project} ${index === 0 ? styles.featured : ""}`}>
          {project.id === "cricket" ? (
            <a className={styles.chartVisual} href={project.href} target="_blank" rel="noopener noreferrer" aria-label="Read the IPL Impact Player study (opens in a new tab)">
              <Image src="/images/projects/ipl-allrounders.png" alt="Actual IPL all-rounder usage falls after 2023 while the synthetic comparison rises. Chart from the research paper." width={1920} height={1152} sizes="(max-width: 760px) 100vw, 50vw" />
              <span className={styles.chartCaption}>IPL IMPACT PLAYER RULE · ACTUAL VS COUNTERFACTUAL</span>
            </a>
          ) : (
          <div className={styles.appVisual}>
            <div className={styles.appWindow}>
              <div className={styles.windowBar}><span className={styles.windowDots} aria-hidden="true">● ● ●</span> {project.previewTitle}</div>
              <div className={styles.appCanvas}>
                <p className={styles.previewLabel}>{project.previewLabel}</p>
                <p className={styles.previewHeadline}>{project.headline}<br /><em>{project.emphasis}</em></p>
                <div className={styles.workflow}>
                  {project.stages.map((stage) => (
                    <div key={stage.title}><span aria-hidden="true">{stage.icon}</span><strong>{stage.title}</strong><small>{stage.detail}</small></div>
                  ))}
                </div>
                <p className={styles.previewFoot}>{project.foot}</p>
              </div>
            </div>
            <p className={styles.visualCaption}>{project.caption}</p>
          </div>
          )}
          <div className={styles.projectBody}>
            <div className={styles.projectMeta}><span>{project.category}</span><span className={styles.status}>{project.status}</span></div>
            <h3>{project.title}</h3>
            <p>{project.description}</p>
            <div className={styles.tags}>{project.tags.map((tag) => <span key={tag}>{tag}</span>)}</div>
            <div className={styles.actions}>
              <a className={project.id === "career" ? styles.textLink : styles.primaryLink} href={project.href} target="_blank" rel="noopener noreferrer">{project.action}<span className="sr-only"> (opens in a new tab)</span></a>
              {project.detailHref && <Link className={styles.textLink} href={project.detailHref}>{project.detailLabel}</Link>}
              {project.code && <a className={styles.textLink} href={project.code} target="_blank" rel="noopener noreferrer">View code<span className="sr-only"> (opens in a new tab)</span></a>}
            </div>
          </div>
          {project.id === "earnings" && (
            <section className={styles.relatedProject} aria-labelledby="related-project-title">
              <div>
                <p className={styles.eyebrow}>SIMILAR PROJECT SPIN-OFFS</p>
                <h4 id="related-project-title">SimplyGo Transport News Watch</h4>
                <p>A related monitoring workflow for Singapore transport news: daily summaries, SimplyGo mentions, competitor tags, and a searchable archive.</p>
              </div>
              <div className={styles.actions}>
                <a className={styles.textLink} href="https://keziahvickraman-mbai.github.io/simplygo-news-dashboard/" target="_blank" rel="noopener noreferrer">Explore news dashboard<span className="sr-only"> (opens in a new tab)</span></a>
                <Link className={styles.textLink} href="/ai/autonomous-ai-agents">How the pipeline works</Link>
              </div>
            </section>
          )}
        </article>
      ))}
    </div>
  );
}

export function WorkFooter() {
  return (
    <footer className={styles.footer}>
      <div><p className={styles.eyebrow}>LET’S CONNECT</p><h2>Have a question worth exploring?</h2></div>
      <Link className={styles.primaryLink} href="/contact">Get in touch</Link>
    </footer>
  );
}
