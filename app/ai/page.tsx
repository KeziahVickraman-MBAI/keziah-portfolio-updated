import type { Metadata } from "next";
import Link from "next/link";
import { CoursePreview, COURSE_PREVIEWS } from "./CoursePreview";
import {
  COURSE_GROUPS,
  hasPortfolioContent,
  type Course,
  type CourseGroup,
} from "./courses";

export const metadata: Metadata = {
  title: "AI — Keziah Vickraman",
  description:
    "Exploring AI through professional learning and the SMU Master of Science in Business AI.",
};

// ── Course row ─────────────────────────────────────────────────────────────
// Courses with content link to their own page; the rest show a placeholder.

function CourseRow({ course }: { course: Course }) {
  if (!course.externalUrl && !hasPortfolioContent(course)) {
    return (
      <li className="ai-row ai-row--soon">
        <h3 className="ai-row-title">{course.title}</h3>
        <span className="ai-row-soon">Coming soon</span>
      </li>
    );
  }

  const preview = COURSE_PREVIEWS[course.id];
  const content = <>
    <CoursePreview id={course.id} />
    <div className="ai-entry-copy">
      <span className="ai-entry-label">{preview?.label ?? "Explore the work"}</span>
      <h3 className="ai-row-title">{course.title}</h3>
      <p className="ai-entry-summary">{preview?.summary ?? course.overview}</p>
      <span className={course.externalUrl ? "ai-feature-btn" : "ai-row-cta"}>
        {course.externalUrl ? "Open guide" : "Read & explore"}
        {course.externalUrl && <span className="sr-only"> (opens in a new tab)</span>}
      </span>
    </div>
  </>;

  return (
    <li>
      {course.externalUrl ? (
        <a href={course.externalUrl} target="_blank" rel="noopener noreferrer" className="ai-feature ai-entry">{content}</a>
      ) : (
        <Link href={`/ai/${course.id}`} className="ai-row ai-row--link ai-entry">{content}</Link>
      )}
    </li>
  );
}

// ── Course group ───────────────────────────────────────────────────────────

function CourseGroupList({ group }: { group: CourseGroup }) {
  const headingId = `${group.id}-heading`;

  return (
    <section
      aria-labelledby={headingId}
      className={`ai-group ai-group--${group.accent}`}
    >
      <h2 id={headingId} className="ai-group-title">
        {group.title}
      </h2>
      <p className="ai-group-meta">
        {group.label}
        {group.period && (
          <>
            {" · "}
            {group.period.dates}
            {group.period.status && <> · {group.period.status.toLowerCase()}</>}
          </>
        )}
      </p>
      {group.description && (
        <p className="ai-group-desc">{group.description}</p>
      )}
      <ul className="ai-rows">
        {group.courses.map((course) => (
          <CourseRow key={course.id} course={course} />
        ))}
      </ul>
    </section>
  );
}

// ── Page ───────────────────────────────────────────────────────────────────

export default function AIPage() {
  return (
    <main className="ai-page">
      <style>{`
        .ai-page {
          max-width: 1180px;
          margin: 0 auto;
          padding: 104px 40px 64px;
          background: var(--bg);
        }
        .ai-title {
          font-family: var(--font-playfair), Georgia, serif;
          font-style: italic;
          font-weight: 700;
          font-size: clamp(2.4rem, 4vw, 3.25rem);
          line-height: 1.1;
          color: var(--accent);
        }
        .ai-intro {
          margin-top: 8px;
          max-width: 60ch;
          font-family: var(--font-playfair), Georgia, serif;
          font-size: 1.05rem;
          line-height: 1.6;
          color: var(--subtle);
        }
        .ai-groups {
          margin-top: 40px;
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 40px 64px;
          align-items: start;
        }
        /* three groups: the first fills the left column, the other two stack on the right */
        .ai-groups > :first-child:nth-last-child(3) { grid-row: 1 / span 2; }

        /* each group: a heading, one line of context, a ruled list */
        .ai-group--gold { --ai-accent: var(--accent); }
        .ai-group--teal { --ai-accent: var(--accent2); }
        .ai-group--coral { --ai-accent: var(--accent3); }
        /* the third colour marks a standout section: tinted panel, coloured edge */
        .ai-group--coral {
          padding: 22px 24px 8px;
          background: color-mix(in srgb, var(--ai-accent) 8%, var(--surface));
          border-left: 3px solid var(--ai-accent);
          border-radius: 0 6px 6px 0;
        }
        .ai-group--coral .ai-group-meta { color: var(--ai-accent); }
        /* the guide is a project, not a course: a framed card with a filled button */
        .ai-group--coral .ai-rows { border-top: none; margin-top: 18px; }
        .ai-feature {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
          margin-bottom: 18px;
          padding: 16px 18px;
          background: var(--bg);
          border: 1px solid var(--ai-accent);
          border-radius: 6px;
          text-decoration: none;
          transition: background 0.2s ease;
        }
        .ai-feature:hover { background: color-mix(in srgb, var(--ai-accent) 12%, var(--bg)); }
        .ai-feature-text { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
        .ai-feature-tag {
          font-size: 11px;
          letter-spacing: 0.12em;
          text-transform: uppercase;
          color: var(--ai-accent);
        }
        .ai-feature-title {
          font-family: var(--font-playfair), Georgia, serif;
          font-size: 1.15rem;
          font-weight: 700;
          line-height: 1.3;
          color: var(--text);
        }
        .ai-feature-btn {
          flex-shrink: 0;
          padding: 9px 16px;
          border-radius: 4px;
          background: var(--ai-accent);
          color: var(--bg);
          font-size: 12.5px;
          font-weight: 700;
          white-space: nowrap;
        }
        .ai-feature:hover .ai-row-arrow--ext { transform: translate(2px, -2px); }
        .ai-feature:focus-visible { outline: 2px solid var(--ai-accent); outline-offset: 3px; }
        .ai-group-title {
          font-family: var(--font-playfair), Georgia, serif;
          font-weight: 700;
          font-size: 1.5rem;
          line-height: 1.25;
          color: var(--text);
        }
        .ai-group-meta {
          margin-top: 4px;
          font-size: 13px;
          line-height: 1.5;
          color: var(--subtle);
        }
        .ai-group-desc {
          margin-top: 12px;
          max-width: 62ch;
          font-size: 13px;
          line-height: 1.7;
          color: var(--text);
        }
        .ai-rows {
          list-style: none;
          margin-top: 16px;
          border-top: 1px solid var(--ai-accent);
        }
        .ai-row {
          display: flex;
          align-items: baseline;
          justify-content: space-between;
          gap: 16px;
          padding: 14px 2px;
          border-bottom: 1px solid var(--border);
          text-decoration: none;
        }
        .ai-row-title {
          font-family: var(--font-jetbrains), ui-monospace, monospace;
          font-size: 14px;
          font-weight: 400;
          line-height: 1.5;
          color: var(--text);
        }
        .ai-row-soon,
        .ai-row-cta {
          flex-shrink: 0;
          font-family: var(--font-jetbrains), ui-monospace, monospace;
          font-size: 12px;
          white-space: nowrap;
        }
        .ai-row-soon { color: var(--subtle); }
        .ai-row-cta { color: var(--ai-accent); }
        .ai-row-arrow {
          display: inline-block;
          transition: transform 0.2s ease;
        }
        .ai-row--link .ai-row-title { transition: color 0.2s ease; }
        .ai-row--link:hover .ai-row-title { color: var(--ai-accent); }
        .ai-row--link:hover .ai-row-arrow { transform: translateX(4px); }
        .ai-row--link:hover .ai-row-arrow--ext { transform: translate(2px, -2px); }
        .ai-row--link:focus-visible {
          outline: 2px solid var(--ai-accent);
          outline-offset: 2px;
          border-radius: 2px;
        }

        @media (max-width: 860px) {
          .ai-groups { grid-template-columns: minmax(0, 1fr); gap: 36px; }
          .ai-groups > :first-child:nth-last-child(3) { grid-row: auto; }
        }
        @media (max-width: 640px) {
          .ai-page { padding: 92px 16px 48px; }
          .ai-groups { margin-top: 28px; }
          .ai-row { padding: 12px 0; }
          .ai-row-title { font-size: 13.5px; }
          .ai-group--coral { padding: 18px 16px 6px; }
          .ai-feature { flex-wrap: wrap; padding: 14px; }
          .ai-feature-btn { width: 100%; text-align: center; }
        }

        /* Compact visual previews preserve the existing course groups and guide treatment. */
        .ai-groups { gap: 40px 36px; }
        .ai-entry { display: grid; grid-template-columns: 112px minmax(0, 1fr); align-items: start; gap: 18px; padding: 22px 0; }
        .ai-entry-copy { min-width: 0; }
        .ai-entry .ai-row-title { font-family: var(--font-playfair), Georgia, serif; font-size: 1.18rem; font-weight: 700; line-height: 1.3; margin: 5px 0 8px; }
        .ai-entry-label { display: block; font-size: .7rem; letter-spacing: .06em; text-transform: uppercase; color: var(--ai-accent); }
        .ai-entry-summary { font-family: Arial, Helvetica, sans-serif; font-size: 1rem; line-height: 1.5; color: var(--subtle); }
        .ai-entry .ai-row-cta { display: inline-block; font-size: .8rem; margin-top: 12px; text-decoration: underline; text-underline-offset: 4px; }
        .ai-preview { --preview-paper: #f3f4ee; --preview-ink: #356753; --preview-line: #b9cfc2; --preview-tint: #d4e5d7; display: block; width: 112px; border-radius: 7px; background: #203a32; padding: 8px 2px; overflow: hidden; }
        .ai-preview svg { display: block; width: 100%; height: auto; }
        .ai-preview text { fill: var(--preview-ink); font: 8px Arial, sans-serif; letter-spacing: 1px; }
        .ai-preview--vibe-coding, .ai-preview--human-ai-collaboration { --preview-ink: #62508b; --preview-line: #c9bddc; --preview-tint: #e0d8ed; background: #322a46; }
        .ai-preview--autonomous-ai-agents { --preview-ink: #315c85; --preview-line: #b7cbde; --preview-tint: #d5e2ef; background: #22374c; }
        .ai-preview--github-collaboration-guide { --preview-ink: #965438; --preview-line: #ddc3b4; --preview-tint: #efded0; background: #4c3026; }
        .ai-feature.ai-entry { padding: 16px; grid-template-columns: 88px minmax(0, 1fr); }
        .ai-feature .ai-preview { width: 88px; }
        .ai-feature .ai-feature-btn { display: inline-block; margin-top: 12px; width: auto; font-size: .8rem; }
        .ai-row--soon { padding: 18px 0; }
        .ai-row--soon .ai-row-title { color: var(--subtle); }
        @media (max-width: 760px) { .ai-page { padding-top: 32px; } }
        @media (max-width: 420px) {
          .ai-entry { grid-template-columns: 80px minmax(0, 1fr); gap: 12px; }
          .ai-preview { width: 80px; padding: 4px 0; }
          .ai-feature.ai-entry { grid-template-columns: 64px minmax(0, 1fr); padding: 12px; gap: 12px; }
          .ai-feature .ai-preview { width: 64px; }
          .ai-group--coral { padding: 16px 12px 4px; }
          .ai-row--soon { flex-wrap: wrap; gap: 4px 12px; }
        }
        @media (prefers-reduced-motion: reduce) {
          .ai-page .animate-fade-up { animation: none; opacity: 1; }
          .ai-page a, .ai-page .ai-row-title { transition: none; }
        }
      `}</style>

      <header className="animate-fade-up">
        <h1 className="ai-title">AI</h1>
        <p className="ai-intro">
          Exploring AI through professional learning and the SMU Master of
          Science in Business AI. Start with a preview, then explore what I built and learned.
        </p>
      </header>

      <div className="ai-groups">
        {COURSE_GROUPS.map((group) => (
          <CourseGroupList key={group.id} group={group} />
        ))}
      </div>
    </main>
  );
}
