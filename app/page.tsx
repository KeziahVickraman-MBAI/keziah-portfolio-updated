"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { CursorNote } from "@/components/CursorNote";
import Link from "next/link";
import { ProjectGallery, WorkFooter } from "@/components/ProjectGallery";
import styles from "@/components/Portfolio.module.css";

const PHOTOS = [
  { src: "/images/travel.jpg",        alt: "Travel"      },
  { src: "/images/personal_grad.jpg", alt: "Graduation"  },
  { src: "/images/family.jpg",        alt: "Family"      },
  { src: "/images/goat.jpg",          alt: "Goat"        },
  { src: "/images/coach.jpg",         alt: "Coaching"    },
  { src: "/images/handball.jpg",      alt: "Handball"    },
  { src: "/images/ball.jpg",           alt: "Ball"        },
];

const DESCRIPTORS = [
  "Quantitative Poet",
  "SMU MSc Masters of Business AI (MBAI) Candidate · August 2026",
  "Handball Goalkeeper | Sports Fanatic",
];

const CREDENTIALS = [
  { year: "2020–2024", desc: "BBM · SMU · Quantitative Finance + Communications Management" },
  { year: "2025–Present", desc: "Teaching Assistant · SMU Academy & SMU Masters · Python, R, Machine Learning, Causal Inference, CX/UX, Agentic AI" },
  { year: "2025", desc: "Advanced Certifications · Python · R" },
  { year: "Sep 2025 – Jul 2026", desc: "Business Analyst"},
  { year: "2026", desc: "Databricks Certified Data Analyst · AI Partner Technical Pool" },
  { year: "Present", desc: "MSc Business AI Candidate · August 2026 Intake" },
];

export default function Home() {
  const [current, setCurrent] = useState(0);

  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => {
      setCurrent((prev) => (prev + 1) % PHOTOS.length);
    }, 3000);
    return () => clearInterval(timer);
  }, [paused]);

  return (
    <main className={styles.page} id="main-content">
      <header className={styles.hero}>
        <div>
          <p className={styles.eyebrow}>KEZIAH VICKRAMAN · SINGAPORE</p>
          <h1>Quantitative rigour.<br /><em>Human meaning.</em></h1>
          <p className={styles.heroDescription}>I build AI tools and use data to explore the decisions that shape our work, our lives, and our games.</p>
          <div className={styles.actions}>
            <a className={styles.primaryLink} href="#selected-work">Explore my work</a>
            <a className={styles.textLink} href="#about">Meet the person</a>
          </div>
        </div>
        <div className={styles.heroNote}>
          <span className={styles.noteMark} aria-hidden="true">“</span>
          <p>I build things that think,<br />and I think about things<br />that matter.</p>
          <span className={styles.eyebrow}>THE QUANTITATIVE POET</span>
        </div>
      </header>
      <section id="selected-work" className={styles.selected} aria-labelledby="selected-title">
        <div className={styles.sectionHeading}>
          <div><p className={styles.eyebrow}>A FEW THINGS I’VE MADE</p><h2 id="selected-title">Selected <em>work.</em></h2></div>
          <Link className={styles.textLink} href="/projects">All work & notebooks</Link>
        </div>
        <ProjectGallery />
      </section>
      <div className="hp" id="about">
      <style>{`
        /* Centred two-column page: text on the left, a framed photo and
           the timeline beside it, so most of it is visible at once. */
        .hp {
          max-width: 1180px;
          margin: 0 auto;
          padding: 72px 0 48px;
          border-top: 1px solid var(--border);
          scroll-margin-top: 110px;
          display: grid;
          grid-template-columns: minmax(0, 1fr) 320px;
          grid-template-areas:
            "intro aside"
            "about aside";
          grid-template-rows: auto 1fr;
          gap: 0 48px;
        }
        .hp-intro { grid-area: intro; }
        .hp-about { grid-area: about; margin-top: 36px; }
        .hp-aside {
          grid-area: aside;
          align-self: start;
          position: sticky;
          top: 96px;
        }

        .hp-eyebrow {
          font-family: var(--font-jetbrains), ui-monospace, monospace;
          font-size: 11px;
          letter-spacing: 0.12em;
          text-transform: uppercase;
          color: var(--subtle);
        }
        .hp-name {
          margin-top: 10px;
          font-family: var(--font-playfair), Georgia, serif;
          font-weight: 700;
          font-size: clamp(2.6rem, 5vw, 4.25rem);
          line-height: 0.98;
          letter-spacing: -0.01em;
        }
        .hp-name span { display: block; }
        .hp-name-first { color: var(--text); }
        .hp-name-last { color: var(--accent); font-style: italic; }
        .hp-roles {
          list-style: none;
          margin-top: 22px;
          display: flex;
          flex-direction: column;
          gap: 4px;
          font-family: var(--font-jetbrains), ui-monospace, monospace;
          font-size: 13px;
          line-height: 1.6;
          color: var(--subtle);
        }
        .hp-roles li { display: flex; gap: 10px; }
        .hp-roles span[aria-hidden] { color: var(--accent); flex-shrink: 0; }

        .hp-heading {
          font-family: var(--font-playfair), Georgia, serif;
          font-style: italic;
          font-weight: 400;
          font-size: 1.25rem;
          color: var(--accent);
          padding-bottom: 8px;
          margin-bottom: 14px;
          border-bottom: 1px solid var(--border);
        }
        .hp-prose p {
          max-width: 64ch;
          font-family: Arial, Helvetica, sans-serif;
          font-size: 1rem;
          line-height: 1.7;
          color: var(--text);
        }
        .hp-prose p + p { margin-top: 1em; }
        .hp-prose .hp-closing { font-style: italic; color: var(--accent); }

        /* framed photo with plain dots underneath */
        .hp-photo {
          position: relative;
          aspect-ratio: 4 / 5;
          max-height: 440px;
          width: 100%;
          border-radius: 6px;
          overflow: hidden;
          background: var(--panel);
        }
        .hp-slide {
          position: absolute;
          inset: 0;
          transition: opacity 0.7s ease;
        }
        .hp-dots {
          display: flex;
          justify-content: center;
          gap: 4px;
          margin-top: 6px;
        }
        .hp-dot {
          width: 20px;
          height: 20px;
          display: grid;
          place-items: center;
          background: none;
          border: none;
          padding: 0;
          cursor: inherit;
          border-radius: 50%;
        }
        .hp-dot::before {
          content: "";
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: var(--border);
          transition: background 0.2s ease;
        }
        .hp-dot[aria-current="true"]::before { background: var(--accent); }
        .hp-dot:focus-visible {
          outline: 2px solid var(--accent);
          outline-offset: 1px;
        }

        .hp-timeline { margin-top: 20px; }
        .hp-timeline .hp-heading { margin-bottom: 4px; }
        .hp-timeline ul { list-style: none; }
        .hp-timeline li {
          display: grid;
          grid-template-columns: 142px minmax(0, 1fr);
          gap: 10px;
          padding: 7px 0;
          border-bottom: 1px solid var(--border);
          font-family: var(--font-jetbrains), ui-monospace, monospace;
          font-size: 11.5px;
          line-height: 1.5;
        }
        .hp-timeline li:last-child { border-bottom: none; }
        .hp-year { color: var(--accent); }
        .hp-desc { color: var(--text); }

        /* Phone and narrow tablet: one column — intro, photo, about, timeline */
        @media (max-width: 959px) {
          .hp {
            padding: 48px 0;
            grid-template-columns: minmax(0, 1fr);
            grid-template-areas: "intro" "aside" "about";
            grid-template-rows: auto;
          }
          .hp-aside {
            position: static;
            margin-top: 28px;
            display: grid;
            grid-template-columns: minmax(0, 1fr);
            gap: 0 32px;
          }
          .hp-photo { max-height: none; aspect-ratio: 4 / 3; }
          .hp-about { margin-top: 32px; }
        }
        @media (min-width: 640px) and (max-width: 959px) {
          /* tablet: photo and timeline side by side under the intro */
          .hp-aside { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); align-items: start; }
          .hp-photo { aspect-ratio: 4 / 5; }
          .hp-timeline { margin-top: 0; }
        }
      `}</style>

      {/* ── Name and roles ── */}
      <div className="hp-intro animate-fade-up">
        <p className="hp-eyebrow">
          Singapore · Data Science · AI/ML · Intelligence Systems
        </p>
        <h2 className="hp-name">
          <span className="hp-name-first">KEZIAH</span>
          <span className="hp-name-last">Vickraman</span>
        </h2>
        <ul className="hp-roles">
          {DESCRIPTORS.map((item) => (
            <li key={item}>
              <span aria-hidden="true">—</span>
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* ── Photo and timeline ── */}
      <aside className="hp-aside animate-fade-up" style={{ animationDelay: "120ms" }}>
        <div>
          <div className="hp-photo">
            {PHOTOS.map((photo, i) => (
              <div
                key={photo.src}
                className="hp-slide"
                style={{ opacity: i === current ? 1 : 0 }}
              >
                <Image
                  src={photo.src}
                  alt={photo.alt}
                  fill
                  sizes="(min-width: 960px) 360px, (min-width: 640px) 50vw, 100vw"
                  className="object-cover object-center"
                  loading="lazy"
                />
              </div>
            ))}
          </div>
          <div className="hp-dots">
            <button type="button" onClick={() => setPaused(!paused)} aria-label={paused ? "Play photo slideshow" : "Pause photo slideshow"} style={{ color: "var(--subtle)", background: "none", border: 0, padding: "0 8px", cursor: "pointer" }}>{paused ? "Play" : "Pause"}</button>
            {PHOTOS.map((photo, i) => (
              <button
                key={photo.src}
                type="button"
                className="hp-dot"
                onClick={() => { setCurrent(i); setPaused(true); }}
                aria-label={`Go to photo ${i + 1}`}
                aria-current={i === current}
              />
            ))}
          </div>
        </div>

        <section className="hp-timeline" aria-labelledby="timeline-heading">
          <h2 id="timeline-heading" className="hp-heading">Timeline</h2>
          <ul>
            {CREDENTIALS.map((c) => (
              <li key={c.year + c.desc}>
                <span className="hp-year">{c.year}</span>
                <span className="hp-desc">{c.desc}</span>
              </li>
            ))}
          </ul>
        </section>
      </aside>

      {/* ── About ── */}
      <section
        className="hp-about animate-fade-up"
        style={{ animationDelay: "200ms" }}
        aria-labelledby="about-heading"
      >
        <h2 id="about-heading" className="hp-heading">About</h2>
        <div className="hp-prose">
          <p>
            I sit at the intersection of quantitative rigour and human meaning — what I call being a quantitative poet.
          </p>
          <p>
            At Unison Group, I bridged Finance and IT on regulatory and systems projects, and independently built internal AI agents for document parsing, automation, and retrieval-based chatbots.
          </p>
          <p>
            As a Teaching Assistant at SMU Academy and the SMU Masters programmes, I help people make sense of Python, R, machine learning, causal inference, and CX/UX.
          </p>
          <p>
            As a handball goalkeeper, I&rsquo;m drawn to decisions made under pressure. My sports research explores what data can reveal about the things we often leave to instinct.
          </p>
          <p className="hp-closing">
            I build things that think, and I think about things that matter.
          </p>
        </div>
        <CursorNote />
      </section>
      </div>
      <WorkFooter />
    </main>
  );
}
