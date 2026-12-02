// ── Types ──────────────────────────────────────────────────────────────────
// Only `id` and `title` are required. Add the optional fields as portfolio
// content becomes available; empty or missing fields are never rendered.

export interface CourseScreenshot {
  src: string;
  alt: string;
}

export interface CourseLink {
  label: string;
  href: string;
  kind: "project" | "code" | "demo";
}

export interface CourseExercise {
  label: string;
  purpose: string[]; // paragraphs
  learned?: string[];
  setup?: string;
  // What the code actually demonstrates, kept separate from the intent above
  implementation?: string;
  links: CourseLink[];
}

// A numbered section on the course page; `id` doubles as its #anchor.
export interface CourseSection {
  id: string;
  title: string;
  context?: string;
  description?: string;
  contribution?: string; // my own role, shown apart from the learning points
  learned?: string[];
  links?: CourseLink[];
  continuesIn?: { text: string; sectionId: string };
  agents?: AgentCard[];
}

// A project card for an agent; `details` are only facts confirmed in its repo.
export interface AgentCard {
  id: string;
  title: string;
  description: string;
  details?: string[];
  humanRole?: string; // where my judgment stays in the loop
  status?: string; // e.g. "In development"
  builtWith?: string;
  writeup?: { heading: string; text: string }[];
  tags?: string[];
  links: CourseLink[];
}

// An iterative workflow shown as a loop: the last stage leads back to the first.
export interface ToolchainStage {
  stage: string;
  tool: string;
  description: string;
}

export interface CourseToolchain {
  label: string;
  hint?: string; // line under the heading
  loopLabel?: string; // line under the stages, about the last stage leading back to the first
  stages: ToolchainStage[];
}

export interface CourseReflection {
  label: string;
  text: string;
}

export interface CourseProject {
  title: string;
  href: string;
  linkText: string;
}

export interface Course {
  id: string;
  title: string;
  // An item that links straight to an external page instead of a course page
  externalUrl?: string;
  overview?: string;
  toolchain?: CourseToolchain;
  built?: string[];
  learned?: string[];
  reflection?: CourseReflection;
  project?: CourseProject;
  exercise?: CourseExercise;
  sections?: CourseSection[];
  screenshots?: CourseScreenshot[];
  links?: CourseLink[];
}

export interface CourseGroup {
  id: string;
  label: string;
  title: string;
  accent: "gold" | "teal" | "coral";
  period?: { dates: string; status?: string };
  description?: string;
  courses: Course[];
}

export function hasPortfolioContent(course: Course): boolean {
  return Boolean(
    course.overview ||
      course.built?.length ||
      course.learned?.length ||
      course.exercise ||
      course.sections?.length ||
      course.toolchain ||
      course.reflection ||
      course.project ||
      course.screenshots?.length ||
      course.links?.length
  );
}

// Courses with content get their own page at /ai/<id>.
export function getCourse(id: string) {
  for (const group of COURSE_GROUPS) {
    const course = group.courses.find((c) => c.id === id);
    if (course) return { course, group };
  }
  return null;
}

export function getCoursesWithContent(): Course[] {
  return COURSE_GROUPS.flatMap((g) => g.courses).filter(hasPortfolioContent);
}

// ── Course data ────────────────────────────────────────────────────────────

export const COURSE_GROUPS: CourseGroup[] = [
  {
    id: "open-enrollment",
    label: "Professional learning",
    title: "Open Enrollment",
    accent: "gold",
    courses: [
      {
        id: "agentic-ai-rag",
        title: "Agentic AI & RAG",
        learned: [
          "Explored the history of AI and how the field evolved toward today’s language models and agent-based systems.",
          "Learned about Supervised Fine-Tuning (SFT), Reinforcement Learning from Human Feedback (RLHF), and Reinforcement Learning with Verifiable Rewards (RLVR).",
          "Explored how Retrieval-Augmented Generation (RAG) uses external knowledge to inform model responses.",
          "Applied RAG and agents in a guessing-game exercise.",
        ],
        exercise: {
          label: "Hands-on exercise · RAG guessing game",
          purpose: [
            "This exercise explored how to turn a business model canvas into knowledge that an AI agent could retrieve and use in a guessing game. My input was a CSV exported from a business model canvas built in Miro.",
            "The goal was to prepare that canvas for retrieval, so that its information and the relationships within it would be useful to the system.",
          ],
          learned: [
            "Garbage in, garbage out: the quality of the source information, and how it is organised, directly affects how useful the system’s responses are.",
            "Knowledge preparation is a core part of RAG. Exporting the canvas was only the starting point; its content needed to keep its meaningful context.",
            "The focus was on building a knowledge graph: identifying concepts and their relationships so the business model could be represented coherently.",
            "Used an R script as part of the workflow, and ran a local language model on my own device through Ollama.",
            "Connected the knowledge-preparation work to a guessing-game exercise using agents.",
          ],
          setup: "R + a local language model running through Ollama (llama3.2:3b)",
          implementation:
            "In the R script, the Miro CSV was reorganised into a structured canvas grouped by the nine business model canvas sections, and the local model answered questions using only that canvas. The knowledge graph was the conceptual focus of the exercise; the script itself works from the structured canvas rather than a graph.",
          links: [
            {
              label: "Africa Agriculture",
              href: "https://africa-agriculture.vercel.app/",
              kind: "demo",
            },
            {
              label: "Football Screening",
              href: "https://fanflow-football.vercel.app/",
              kind: "demo",
            },
            {
              label: "Game Runner — Using Agents",
              href: "https://rag-guess.vercel.app/",
              kind: "demo",
            },
          ],
        },
      },
      {
        id: "vibe-coding",
        title: "Vibe Coding for Business Professionals",
        overview:
          "This course helped me quickly learn how to take an idea through a complete product-building workflow. My journey started with Firebase Studio and expanded as I learned more through my Teaching Assistant role using Google AI Studio.",
        toolchain: {
          label: "The toolchain · From idea to live product",
          stages: [
            {
              stage: "Ideate",
              tool: "Miro",
              description: "Map the problem and organize the initial idea.",
            },
            {
              stage: "See",
              tool: "Google Stitch",
              description: "Turn the idea into an interface concept.",
            },
            {
              stage: "Build",
              tool: "Google AI Studio",
              description: "Develop the application.",
            },
            {
              stage: "Store",
              tool: "GitHub",
              description: "Keep the codebase under version control.",
            },
            {
              stage: "Host",
              tool: "Vercel",
              description: "Deploy the application and make it accessible online.",
            },
          ],
        },
        learned: [
          "Learned how to move through an end-to-end toolchain, from an initial idea to a deployed application.",
          "Started experimenting with Firebase Studio, then deepened my experience with Google AI Studio through my work as a Teaching Assistant.",
          "Learned that individual tools will keep changing. Understanding the stages of the workflow and how they connect is the more transferable skill.",
          "Recognized that building quickly is only part of the challenge. Choosing what to build and understanding why it should exist require just as much thought.",
        ],
        reflection: {
          label: "Beyond building · What and why",
          text: "As AI makes it easier for more people to build software, the harder question becomes what is worth building. Does it solve a meaningful problem? Who would use it, and why would they choose it? Would someone pay for the value it provides? For me, this shifted the focus from simply making something work to thinking about usefulness, differentiation, and commercial potential.",
        },
        project: {
          title: "ASL Translator App",
          href: "https://asl-translator-app.vercel.app/",
          linkText: "Explore the App",
        },
      },
      {
        id: "autonomous-ai-agents",
        title: "Building Autonomous AI Agents",
        overview:
          "This course taught me how to design an AI agent that works on its own: given a goal, it does the research, makes judgment calls, and delivers a result on a schedule, without me prompting it each time. I applied it to a real monitoring task: tracking how SimplyGo shows up in Singapore’s transport news.",
        toolchain: {
          label: "How it works · From agent to live dashboard",
          hint: "A daily loop. Select a stage, or step through it.",
          loopLabel: "↺ Tomorrow morning, Muse starts the loop again",
          stages: [
            {
              stage: "Collect",
              tool: "Muse",
              description:
                "Every morning, the agent scans The Straits Times for transport news, picks the top 10 stories, summarises each one, and checks every story for SimplyGo mentions.",
            },
            {
              stage: "Report",
              tool: "Gmail",
              description:
                "It emails a structured report in the same format every day: a SimplyGo highlight first, then the top 10 stories, each with a date, link and summary.",
            },
            {
              stage: "Save",
              tool: "GitHub",
              description:
                "The report is saved as a dated text file in the repository’s reports folder.",
            },
            {
              stage: "Transform",
              tool: "GitHub Actions",
              description:
                "The new file triggers a workflow. A Python parser reads every report, tags competitor apps (Grab, Gojek, TADA, Charge+ and others), and combines everything into one data file.",
            },
            {
              stage: "Publish",
              tool: "GitHub Pages",
              description:
                "The dashboard republishes with the new data about a minute after the report lands.",
            },
            {
              stage: "Monitor",
              tool: "Dashboard",
              description:
                "I check it daily: the latest stories with SimplyGo pinned first, competitor tags, search across past reports, and a link for each day.",
            },
          ],
        },
        learned: [
          "An agent is only as good as its brief. Clear instructions mattered more than the model itself: what to check, what counts as a SimplyGo mention, and what format to return.",
          "A fixed format connects AI to automation. Because Muse writes the same structure every day, a simple parser can turn its output into data. If the format drifts, the pipeline breaks.",
          "Autonomous doesn’t mean unattended. Pipelines fail quietly. My deployments failed several times because of a timing problem on GitHub’s side, not my code, and I only noticed by checking the workflow runs. The fix was splitting the workflow into separate build and deploy jobs.",
          "The agent reads, I judge. The dashboard surfaces what matters, but deciding what to act on stays with me.",
          "Trust comes from being able to check. Every step can be traced, from the original article to the email, the saved file, the parsed data and the dashboard.",
        ],
        reflection: {
          label: "Beyond building · Trust and oversight",
          text: "The harder question with autonomous agents isn’t whether they can run alone, but how much to trust what they produce when no one is watching. An agent that can’t be audited can’t really be relied on, so I built every link in this pipeline to be visible and checkable.",
        },
        project: {
          title: "SimplyGo Transport News Watch",
          href: "https://keziahvickraman-mbai.github.io/simplygo-news-dashboard/",
          linkText: "Explore the Dashboard",
        },
      },
    ],
  },
  {
    id: "smu-mbai",
    label: "Master of Science in Business AI",
    title: "SMU MBAI",
    accent: "teal",
    period: { dates: "Aug 2026 onwards", status: "Currently in progress" },
    courses: [
      {
        id: "human-ai-collaboration",
        title: "Human–AI Collaboration",
        overview:
          "This course explored how humans and AI can build, critique, and improve products together—from developing full-stack applications to deliberately breaking systems, incorporating human feedback, and building AI agents.",
        sections: [
          {
            id: "end-to-end-products",
            title: "Building End-to-End Products",
            learned: [
              "Explored building products across both the frontend and backend.",
              "Learned to consider how the user interface and underlying application behavior work together.",
              "Practised using AI as a collaborator throughout the development process.",
            ],
          },
          {
            id: "intentional-breakage",
            title: "Group Discussion · Intentional Breakage and Rebuilding",
            description:
              "Learned through intentional breakage and rebuilding: deliberately introducing problems, understanding what went wrong, and working through how to rectify them.",
            contribution:
              "I led a group session focused on making the diagnosis and repair process explicit.",
            learned: [
              "Used intentional breakage to investigate how systems behave when something goes wrong.",
              "Practised explaining failures and the steps needed to repair them.",
              "Led a group learning session around diagnosing and rectifying deliberately introduced problems.",
            ],
            links: [
              {
                label: "Local Example",
                href: "https://mgmt6110group2showcase.vercel.app/",
                kind: "project",
              },
              {
                label: "Global Example",
                href: "https://mgmt6110ps2resume.vercel.app/",
                kind: "project",
              },
              {
                label: "Group Session — Explanation Documents",
                href: "https://group2-explanation-documents.vercel.app/",
                kind: "project",
              },
            ],
          },
          {
            id: "adversarial-collaborators",
            title: "Humans and AI as Adversarial Collaborators",
            context: "Problem Sets 03–04",
            description:
              "Explored humans and AI as adversarial collaborators—using challenge and critique to question assumptions, identify weaknesses, and improve the work.",
            learned: [
              "Treated AI responses as material to interrogate and refine.",
              "Explored how human judgment and AI-generated critique can inform revision.",
              "Used disagreement as part of a constructive collaboration process.",
            ],
            links: [
              {
                label: "Problem Set 03",
                href: "https://mgmt6110ps3base-git-main-keziah-vickraman-mbai.vercel.app/",
                kind: "project",
              },
            ],
            continuesIn: {
              text: "Problem Set 04 continues into the usability and human-feedback work in",
              sectionId: "usability-heuristics",
            },
          },
          {
            id: "usability-heuristics",
            title: "Assessing UI with Usability Heuristics",
            description:
              "Used usability heuristics to assess interfaces and identify opportunities for improvement. In Problem Set 04, I incorporated human comments through a Disqus forum into the review and iteration process.",
            learned: [
              "Practised evaluating interfaces using usability heuristics.",
              "Combined structured interface assessment with feedback from people.",
              "Incorporated human comments through Disqus as part of the iteration process.",
            ],
            links: [
              {
                label: "Group UI Comparison",
                href: "https://mgmt6110week05group2comparison.vercel.app/",
                kind: "project",
              },
              {
                label: "Problem Set 04 — Human Feedback with Disqus",
                href: "https://mgmt6110ps3base.vercel.app/",
                kind: "project",
              },
            ],
          },
          {
            id: "ai-agents-zapier",
            title: "Building AI Agents with Zapier",
            context: "Project: Full Court Press",
            description:
              "Applied the course’s human–AI collaboration themes to building AI agents using Zapier.",
            links: [
              {
                label: "Full Court Press — Problem Set 05",
                href: "https://mgmt6110problemset05zapier.vercel.app/",
                kind: "project",
              },
            ],
          },
          {
            id: "agents-i-built",
            title: "Agents I Built",
            description:
              "Two agents I built to take on recurring research and structured evaluation, while I keep the judgment calls: which roles to pursue, and which findings deserve a closer look.",
            agents: [
              {
                id: "ai-job-scouter",
                title: "AI Job Scouter",
                description:
                  "A Claude routine that scouts for new AI and innovation roles in Singapore every morning at 6:07 AM Singapore time. It keeps a persistent record of every role it has seen in data/jobs.json, building a searchable history of opportunities while I sleep.",
                details: [
                  "Checks MyCareersFuture and a configurable list of company job boards, and reads my own LinkedIn job-alert emails instead of visiting LinkedIn.",
                  "Emails me the roles that are new and lists them on a dashboard I can search by title or company.",
                ],
                humanRole:
                  "It matches roles on job titles alone, so I open each post myself and decide whether it suits me.",
                tags: ["Claude", "Scheduled automation", "Career discovery"],
                links: [
                  {
                    label: "View live project",
                    href: "https://keziahvickraman-mbai.github.io/ai-job-scout/",
                    kind: "demo",
                  },
                  {
                    label: "View source",
                    href: "https://github.com/KeziahVickraman-MBAI/ai-job-scout",
                    kind: "code",
                  },
                ],
              },
              {
                id: "uni-site-auditor",
                title: "Uni Site Auditor",
                description:
                  "An AI agent that audits university websites using usability heuristics to identify potential usability issues and support human review.",
                details: [
                  "Runs every Monday at 7:07 AM Singapore time on the home and admissions pages of NUS, NTU and SMU.",
                  "Rates each site against Nielsen’s ten usability heuristics on a 0–4 severity scale, and a validation step checks that every piece of quoted evidence appears in the raw page data.",
                  "Records a site that returns a bot-check page as not judged, rather than trying to get past the check.",
                ],
                humanRole:
                  "Its findings are prompts for a human evaluator, not verdicts. It reads HTML only, so visual design and real tasks still need a person.",
                tags: ["AI agent", "Usability heuristics", "Website auditing"],
                links: [
                  {
                    label: "View source",
                    href: "https://github.com/KeziahVickraman-MBAI/uni-site-audit",
                    kind: "code",
                  },
                ],
              },
            ],
          },
        ],
      },
      {
        id: "accounting-with-ai",
        title: "Accounting with AI",
        sections: [
          {
            id: "agents-im-building",
            title: "Agents I’m Building",
            agents: [
              {
                id: "earnings-watcher-assessor",
                title: "Earnings Call Watcher and Assessor",
                status: "In development",
                builtWith: "Claude Routines",
                description:
                  "I’m building two Claude Routines that work together to turn US company earnings releases into a concise, evidence-backed briefing. A watcher extracts headline figures, guidance and management commentary with source quotations; an assessor checks them against SEC filings and quarterly data. The results go to a report dashboard for my review.",
                writeup: [
                  {
                    heading: "Why I’m building it",
                    text: "Financial reporting tells its story twice: once in the numbers, and again in the narrative management wraps around them. I want to see whether AI can help me read the two together and test one against the other, without losing track of where each claim comes from. This project is my attempt to build that as a recurring workflow, with my own judgment as the final step.",
                  },
                  {
                    heading: "How the two agents are meant to work",
                    text: "The watcher monitors US company earnings releases filed with the SEC and extracts the headline figures, any guidance, and the key points of management’s commentary, each tied to the exact words it comes from. The assessor then checks that work. It confirms the quotations against the source documents, compares the figures with the company’s quarterly filings, sets the results against the previous quarter and the same quarter a year earlier, and judges whether management’s claims are supported by the numbers. Both feed a report dashboard that I review. The tool is for analysis and review only; it makes no buy or sell recommendations.",
                  },
                  {
                    heading: "What I’m exploring",
                    text: "What interests me most is the second agent. Can a reviewer that did not do the extraction catch misread figures, unsupported claims or gaps the first agent missed? I’m also learning what it takes to make a recurring AI workflow traceable and reliable: keeping every figure linked to its source, keeping what one agent produced separate from how the other judged it, and making failures visible rather than silent.",
                  },
                ],
                links: [
                  {
                    label: "View GitHub Repository",
                    href: "https://github.com/KeziahVickraman-MBAI/extract-earnings-assessor-1",
                    kind: "code",
                  },
                  {
                    label: "View Report",
                    href: "https://keziahvickraman-mbai.github.io/extract-earnings-assessor-1/",
                    kind: "demo",
                  },
                ],
              },
            ],
          },
        ],
      },
      { id: "operations-and-ai", title: "Operations and AI" },
      { id: "ai-powered-marketing", title: "AI-Powered Marketing" },
    ],
  },
  {
    id: "bridging-it-business",
    label: "Guide for teammates",
    title: "Bridging IT and Business",
    accent: "coral",
    description:
      "Working on GitHub with my team, I realised that git commands were very hard for the non-technical teammates to visualise and understand. So I built them an explainer. It walks through the branch, pull request and merge loop step by step, with teammates asking Claude in plain English to do the git work, so business and IT teammates can work in the same repository.",
    courses: [
      {
        id: "github-collaboration-guide",
        title: "GitHub Collaboration Guide",
        externalUrl: "https://github-colab-guide-github-guide.vercel.app/",
      },
    ],
  },
];
