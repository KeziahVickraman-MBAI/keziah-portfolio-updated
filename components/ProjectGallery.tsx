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
    id: "news",
    category: "AI AGENTS / NEWS MONITORING",
    status: "Live dashboard",
    title: "SimplyGo Transport News Watch",
    description: "A daily transport-news briefing for Singapore. The agent selects and summarises stories, highlights SimplyGo mentions, and feeds a searchable dashboard with competitor tags and source links.",
    tags: ["Muse", "GitHub Actions", "Daily monitoring"],
    previewTitle: "TRANSPORT NEWS WATCH",
    previewLabel: "SINGAPORE TRANSPORT · DAILY BRIEFING",
    headline: "Follow the stories.",
    emphasis: "Find what matters.",
    stages: [
      { icon: "⌕", title: "Collect", detail: "Transport news & mentions" },
      { icon: "≡", title: "Summarise", detail: "Top stories with sources" },
      { icon: "◎", title: "Monitor", detail: "Searchable daily dashboard" },
    ],
    foot: "SimplyGo first. Competitor tags. A traceable daily archive.",
    caption: "Agent workflow illustration · Explore the dashboard below",
    href: "https://keziahvickraman-mbai.github.io/simplygo-news-dashboard/",
    action: "Explore news dashboard",
    detailHref: "/ai/autonomous-ai-agents",
    detailLabel: "How the pipeline works",
    code: null,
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
          <div className={`${styles.appVisual} ${project.id === "news" ? styles.newsVisual : ""}`}>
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
