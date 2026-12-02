import Image from "next/image";
import Link from "next/link";
import styles from "./Portfolio.module.css";

export function ProjectGallery() {
  return (
    <div className={styles.gallery}>
      <article className={`${styles.project} ${styles.featured}`}>
        <div className={styles.appVisual}>
          <div className={styles.appWindow}>
            <div className={styles.windowBar}><span className={styles.windowDots} aria-hidden="true">● ● ●</span> CAREER COMPANION</div>
            <div className={styles.appCanvas}>
              <p className={styles.previewLabel}>FROM EXPLORING TO INTERVIEWING</p>
              <p className={styles.previewHeadline}>Your next role.<br /><em>Your own roadmap.</em></p>
              <div className={styles.workflow}>
                <div><span aria-hidden="true">⌘</span><strong>Discover</strong><small>Relevant GitHub repos</small></div>
                <div><span aria-hidden="true">✦</span><strong>Prepare</strong><small>Role-specific questions</small></div>
                <div><span aria-hidden="true">◎</span><strong>Apply</strong><small>Singapore job listings</small></div>
              </div>
              <p className={styles.previewFoot}>A personalised path from skills to opportunities.</p>
            </div>
          </div>
          <p className={styles.visualCaption}>Product workflow illustration · Explore the live app below</p>
        </div>
        <div className={styles.projectBody}>
          <div className={styles.projectMeta}><span>AI / PRODUCT</span><span className={styles.status}>Live app</span></div>
          <h3>Masters Career App</h3>
          <p>Turn the question “what should I prepare?” into a plan. Discover relevant repositories, practise interview questions, and explore jobs for your next role.</p>
          <div className={styles.tags}><span>AI-assisted preparation</span><span>SMU Masters</span></div>
          <div className={styles.actions}>
            <a className={styles.primaryLink} href="https://smu-masters-career-app.vercel.app/" target="_blank" rel="noopener noreferrer">Explore app<span className="sr-only"> (opens in a new tab)</span></a>
            <a className={styles.textLink} href="https://github.com/KeziahVickraman/smu-masters-career-app" target="_blank" rel="noopener noreferrer">View code<span className="sr-only"> (opens in a new tab)</span></a>
          </div>
        </div>
      </article>
      <article className={styles.project}>
        <a className={styles.chartVisual} href="https://keziahvickraman.github.io/ipl-impact-player/ipl_impact_player_paper.html" target="_blank" rel="noopener noreferrer" aria-label="Read the IPL Impact Player study (opens in a new tab)">
          <Image src="/images/projects/ipl-allrounders.png" alt="Actual IPL all-rounder usage falls after 2023 while the synthetic comparison rises. Chart from the research paper." width={1920} height={1152} sizes="(max-width: 760px) 100vw, 50vw" />
          <span className={styles.chartCaption}>IPL IMPACT PLAYER RULE · ACTUAL VS COUNTERFACTUAL</span>
        </a>
        <div className={styles.projectBody}>
          <div className={styles.projectMeta}><span>SPORTS / RESEARCH</span><span className={styles.status}>Paper · refining</span></div>
          <h3>Benching the All-Rounder</h3>
          <p>Did one rule change reshape cricket? An econometrics study of the IPL Impact Player rule, scoring, and the changing role of all-rounders.</p>
          <div className={styles.tags}><span>R</span><span>Synthetic control</span><span>Causal inference</span></div>
          <div className={styles.actions}>
            <a className={styles.textLink} href="https://keziahvickraman.github.io/ipl-impact-player/ipl_impact_player_paper.html" target="_blank" rel="noopener noreferrer">Read study<span className="sr-only"> (opens in a new tab)</span></a>
            <a className={styles.textLink} href="https://github.com/KeziahVickraman/ipl-impact-player" target="_blank" rel="noopener noreferrer">View code<span className="sr-only"> (opens in a new tab)</span></a>
          </div>
        </div>
      </article>
      <article className={styles.project}>
        <Link className={styles.chartVisual} href="/python#m3" aria-label="Explore the tutoring programme causal-inference analysis">
          <Image src="/images/python/dddm_m3_rdd.png" alt="Regression discontinuity analysis comparing exam outcomes around the tutoring eligibility threshold." width={627} height={377} sizes="(max-width: 760px) 100vw, 50vw" />
          <span className={styles.chartCaption}>TUTORING PROGRAMME · REGRESSION DISCONTINUITY</span>
        </Link>
        <div className={styles.projectBody}>
          <div className={styles.projectMeta}><span>DATA / DECISION-MAKING</span><span className={styles.status}>Completed analysis</span></div>
          <h3>Did the Programme Work?</h3>
          <p>Separate a programme’s effect from the differences already in the data. Exploring tutoring outcomes with regression discontinuity and other causal designs.</p>
          <div className={styles.tags}><span>Python</span><span>Policy evaluation</span><span>RDD</span></div>
          <div className={styles.actions}>
            <Link className={styles.textLink} href="/python#m3">Explore analysis</Link>
            <a className={styles.textLink} href="/notebooks/module3_assessment_econometrics_dddm25.html" target="_blank" rel="noopener noreferrer">Open notebook<span className="sr-only"> (opens in a new tab)</span></a>
          </div>
        </div>
      </article>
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
