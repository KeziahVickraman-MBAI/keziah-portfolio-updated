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
      <WindowBar>Gmail · Inbox</WindowBar>
      <div className={s.body}>
        <div className={s.mailHead}>
          <span className={s.mailAvatar} aria-hidden="true" />
          <div>
            <p className={s.mailSubject}>Daily transport news report</p>
            <p className={s.mailFrom}>Muse · to me</p>
          </div>
        </div>
        <div className={s.highlight}>
          <p className={s.tagLine}>SimplyGo highlight</p>
          <p className={s.storyTitle}>
            SimplyGo fixes two-day pre-peak discount glitch that affected 219,986 journeys a day
          </p>
          <span className={s.skel} style={{ width: "92%" }} />
          <span className={s.skel} style={{ width: "64%" }} />
        </div>
        <p className={s.tagLine}>Top 10 stories</p>
        <ol className={s.mailList}>
          <li>
            <span className={s.newsNum}>1</span>
            <div>
              <p className={s.storyTitle}>
                Facial recognition fare payment trial at Punggol Coast MRT station for selected public officers
              </p>
              <p className={s.meta}>date · link</p>
              <span className={s.skel} style={{ width: "86%" }} />
            </div>
          </li>
          <li>
            <span className={s.newsNum}>2</span>
            <div>
              <span className={s.skel} style={{ width: "70%", height: 9 }} />
              <p className={s.meta}>date · link</p>
              <span className={s.skel} style={{ width: "80%" }} />
            </div>
          </li>
        </ol>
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
  return (
    <div className={s.win}>
      <WindowBar>SimplyGo Transport News Watch</WindowBar>
      <div className={s.body}>
        <div className={s.dashTop}>
          <span className={s.filter}>All SimplyGo mentions</span>
          <span className={s.search}>Search past reports</span>
        </div>
        <ol className={s.cards}>
          <li className={s.cardPinned}>
            <p className={s.tagLine}>Pinned · SimplyGo</p>
            <p className={s.storyTitle}>
              SimplyGo fixes two-day pre-peak discount glitch that affected 219,986 journeys a day
            </p>
            <span className={s.chipRow}>
              <span className={s.chip}>SimplyGo</span>
            </span>
          </li>
          <li>
            <p className={s.storyTitle}>
              Facial recognition fare payment trial at Punggol Coast MRT station for selected public officers
            </p>
            <span className={s.chipRow}>
              <span className={s.chipSoft}>Grab</span>
              <span className={s.chipSoft}>TADA</span>
            </span>
          </li>
        </ol>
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
        <span className={s.note}>Illustrative mock-ups of each stage</span>
      </p>
    </div>
  );
}
