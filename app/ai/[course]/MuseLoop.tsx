"use client";

import { useState } from "react";
import type { ToolchainStage } from "../courses";
import s from "./MuseLoop.module.css";

// The daily SimplyGo pipeline as a visual loop. Muse travels along the track
// to the selected stage; the window beside it shows an illustrative mock-up of
// what that stage produces (the news scan, the email, the repo, the workflow
// run, the deploy and the dashboard). The mock-ups are decorative and
// aria-hidden: the stage description carries the same information as text.

const STORY_WIDTHS = [88, 72, 80, 64, 90, 70, 78, 66, 84, 74];
const COMPETITORS = ["Grab", "Gojek", "TADA", "Charge+"];

function WindowBar({ children }: { children: React.ReactNode }) {
  return (
    <div className={s.bar}>
      <span className={s.dots} aria-hidden="true">
        <i /> <i /> <i />
      </span>
      <span className={s.barTitle}>{children}</span>
    </div>
  );
}

function CollectScreen() {
  return (
    <div className={s.win}>
      <WindowBar>The Straits Times · Transport</WindowBar>
      <div className={s.body}>
        <ol className={s.news}>
          {STORY_WIDTHS.map((w, i) => (
            <li key={i} className={i === 3 ? s.newsHit : undefined}>
              <span className={s.newsNum}>{i + 1}</span>
              <span className={s.newsBar} style={{ width: `${w}%` }} />
              {i === 3 && <span className={s.chip}>SimplyGo</span>}
            </li>
          ))}
          <span className={s.scan} />
        </ol>
        <p className={s.screenFoot}>Top 10 picked · each checked for SimplyGo</p>
      </div>
    </div>
  );
}

function ReportScreen() {
  return (
    <div className={s.win}>
      <WindowBar>Gmail · Draft · Plain text</WindowBar>
      <div className={`${s.body} ${s.mailBody}`}>
        <p className={s.field}>Keziah Vickraman (gmail.com)</p>
        <p className={`${s.field} ${s.fieldSubject}`}>ST Transport — SimplyGo — Top 10 — 2026-12-02</p>
        <div className={s.plain}>
          <p>ST Transport — SimplyGo — Top 10 — 2 December 2026</p>
          <p>Date covered: 4 August – 30 November 2026</p>
          <p>Checked: The Straits Times public transport pages, 2 December 2026, about 9.00am SGT. No sign-in, no paywall bypass.</p>
          <p className={s.plainHead}>SIMPLYGO HIGHLIGHT</p>
          <p>Four of the top 10 mention SimplyGo, but none is new: there was no SimplyGo article at all in November 2026. The most recent mention is from 23 November, when a bus engine fire in Braddell Road delayed eight bus services by up to 50 minutes…</p>
          <p className={s.plainHead}>TOP 10</p>
          <p>1. Bus catches fire in Braddell Road, causing evening rush-hour jam; no injuries reported</p>
          <p>Date: 23 November 2026, 9.46pm</p>
          <p>Link: https://www.straitstimes.com/singapore/bus-catches-fire-in-braddell-road-…</p>
          <p>Summary: A bus engine compartment caught fire in Braddell Road on 23 November; SCDF was alerted at 6.55pm and put the fire out with one water jet…</p>
        </div>
      </div>
    </div>
  );
}

function SaveScreen() {
  return (
    <div className={s.win}>
      <WindowBar>GitHub · repository / reports</WindowBar>
      <div className={s.body}>
        <ul className={s.files}>
          <li className={s.fileNew}>
            <span className={s.fileIcon} aria-hidden="true" />
            <span className={s.fileName}>YYYY-MM-DD.txt</span>
            <span className={s.chip}>Added today</span>
          </li>
          {[0, 1, 2].map((i) => (
            <li key={i} className={s.fileOld}>
              <span className={s.fileIcon} aria-hidden="true" />
              <span className={s.fileName}>YYYY-MM-DD.txt</span>
            </li>
          ))}
        </ul>
        <p className={s.screenFoot}>One dated text file per daily report</p>
      </div>
    </div>
  );
}

function TransformScreen() {
  const steps = [
    "New report file triggers the workflow",
    "Python parser reads every report",
    "Tags competitor apps",
    "Combines everything into one data file",
  ];
  return (
    <div className={s.win}>
      <WindowBar>GitHub Actions · workflow run</WindowBar>
      <div className={s.body}>
        <ul className={s.steps}>
          {steps.map((text, i) => (
            <li key={text} style={{ animationDelay: `${i * 0.7}s` }}>
              <span className={s.tick} aria-hidden="true">✓</span>
              <span>
                {text}
                {i === 2 && (
                  <span className={s.chipRow}>
                    {COMPETITORS.map((c) => (
                      <span key={c} className={s.chipSoft}>{c}</span>
                    ))}
                  </span>
                )}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function PublishScreen() {
  return (
    <div className={s.win}>
      <WindowBar>GitHub Pages · deployment</WindowBar>
      <div className={s.body}>
        <div className={s.deploy}>
          <p className={s.deployState}>
            <span className={s.pulse} aria-hidden="true" /> Republishing the dashboard
          </p>
          <div className={s.progress} aria-hidden="true">
            <span />
          </div>
          <p className={s.meta}>Live about a minute after the report lands</p>
          <p className={s.url}>keziahvickraman-mbai.github.io/simplygo-news-dashboard</p>
        </div>
      </div>
    </div>
  );
}

function MonitorScreen() {
  const days = [
    ["Wed, 2 Dec", "4 SimplyGo, 1 other app story"],
    ["Tue, 1 Dec", "4 SimplyGo, 1 other app story"],
    ["Mon, 30 Nov", "2 SimplyGo, 1 other app story"],
  ];
  return (
    <div className={s.win}>
      <WindowBar>SimplyGo Transport News Watch</WindowBar>
      <div className={s.body}>
        <div className={s.dashTop}>
          <div>
            <p className={s.dashTitle}>Transport news watch</p>
            <p className={s.meta}>Straits Times transport stories, checked daily for SimplyGo and other transport apps.</p>
          </div>
          <span className={s.search}>Search all reports</span>
        </div>
        <div className={s.dashGrid}>
          <div className={s.timeline}>
            <span className={s.filter}>All SimplyGo mentions</span>
            <ol>
              {days.map(([d, n], i) => (
                <li key={d} className={i === 0 ? s.dayOn : undefined}>
                  <strong>{d}</strong>
                  <span>{n}</span>
                </li>
              ))}
            </ol>
          </div>
          <div>
            <p className={s.dashDate}>Wednesday, 2 December 2026</p>
            <p className={s.meta}>10 stories. 4 mention SimplyGo. 1 mentions other transport apps.</p>
            <div className={s.news2}>
              <p className={s.newsHead}>SimplyGo in the news</p>
              <p className={s.newsLink}>Bus catches fire in Braddell Road, causing evening rush-hour jam; no injuries reported</p>
              <p className={s.meta}>23 November 2026, 9.46pm</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

const SCREENS = [CollectScreen, ReportScreen, SaveScreen, TransformScreen, PublishScreen, MonitorScreen];

export function MuseLoop({
  stages,
  loopLabel,
}: {
  stages: ToolchainStage[];
  loopLabel?: string;
}) {
  const [active, setActive] = useState(0);
  const count = stages.length;
  const current = stages[active];
  const next = stages[(active + 1) % count];
  const isLast = active === count - 1;
  const Screen = SCREENS[active] ?? CollectScreen;

  return (
    <div className={s.muse}>
      {/* Track: Muse moves to the selected stage */}
      <div className={s.track} style={{ "--n": count, "--i": active } as React.CSSProperties}>
        <div className={s.muser} aria-hidden="true">
          <span className={s.museFace} />
        </div>
        <ol className={s.nodes}>
          {stages.map((st, i) => (
            <li key={st.stage} className={i === active ? s.nodeOn : undefined}>
              <button
                type="button"
                className={s.nodeBtn}
                aria-pressed={i === active}
                onClick={() => setActive(i)}
              >
                <span className={s.dot}>{i + 1}</span>
                <span className={s.nodeName}>{st.stage}</span>
                <span className={s.nodeTool}>{st.tool}</span>
              </button>
            </li>
          ))}
        </ol>
      </div>

      <div className={s.stage}>
        <div className={s.caption}>
          <p className={s.capKicker}>
            Stage {active + 1} of {count} · {current.tool}
          </p>
          <h3 className={s.capTitle}>{current.stage}</h3>
          <p className={s.capText}>{current.description}</p>
          <div className={s.controls}>
            <button
              type="button"
              className={s.step}
              onClick={() => setActive((active - 1 + count) % count)}
            >
              <span aria-hidden="true">←</span> Previous
            </button>
            <button
              type="button"
              className={`${s.step} ${s.stepPrimary}`}
              onClick={() => setActive((active + 1) % count)}
            >
              {isLast ? `Back to ${next.stage}` : "Next stage"}{" "}
              <span aria-hidden="true">{isLast ? "↺" : "→"}</span>
            </button>
          </div>
          <p className="sr-only" aria-live="polite">
            Stage {active + 1} of {count}: {current.stage} — {current.tool}.{" "}
            {isLast ? `Next: back to ${next.stage}.` : `Next: ${next.stage}.`}
          </p>
        </div>

        <div className={s.screen} aria-hidden="true" key={active}>
          <Screen />
        </div>
      </div>

      <p className={s.foot}>
        <span>{loopLabel}</span>
        <span className={s.note}>Mock-ups based on the real email and dashboard</span>
      </p>
    </div>
  );
}
