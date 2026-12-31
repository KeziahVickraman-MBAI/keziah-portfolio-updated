// The original projects behind each template, named on each template card on /templates.
// Text is taken from each project's own cover.
export interface PastWork {
  template: string; // registry id
  title: string;
  line: string;
  course: string;
  kind: "Group deck" | "Group report" | "Individual essay";
  image: string; // first page, reports cropped above the ID numbers
}

export const PAST_WORK: PastWork[] = [
  {
    template: "ember-deck",
    title: "Banking on good data",
    line: "Data-driven hyperpersonalisation for MariBank.",
    course: "ACCT673",
    kind: "Group deck",
    image: "/images/templates/ember-deck.webp",
  },
  {
    template: "teahouse-deck",
    title: "Chagee Singapore",
    line: "The Opportuni-Tea: unlocking growth at Chagee SG with AI.",
    course: "OPIM639",
    kind: "Group deck",
    image: "/images/templates/teahouse-deck.webp",
  },
  {
    template: "tidepool-deck",
    title: "Synthetic Shark Tank",
    line: "How we went from a whiteboard full of concepts to a platform that helps a seller get past the obvious idea.",
    course: "MGMT6114",
    kind: "Group deck",
    image: "/images/templates/tidepool-deck.webp",
  },
  {
    template: "notebook-report",
    title: "Draft Day",
    line: "A handball player turned analyst, an AI, and a platform that scouts new sports-analytics papers far from the obvious one.",
    course: "MGMT6114",
    kind: "Individual essay",
    image: "/images/templates/notebook-report.webp",
  },
  {
    template: "teahouse-report",
    title: "The Opportuni-Tea",
    line: "Unlocking growth at Chagee Singapore with AI: a strategic business plan with execution steps.",
    course: "OPIM639",
    kind: "Group report",
    image: "/images/templates/teahouse-report.webp",
  },
  {
    template: "tidepool-report",
    title: "Synthetic Shark Tank",
    line: "Turn a business problem into a distinctive AI hardware concept, explore unexpected directions, compare ideas, and leave with a prototype and a plan to test your strongest assumption.",
    course: "MGMT6114",
    kind: "Group report",
    image: "/images/templates/tidepool-report.webp",
  },
];

export function pastWorkFor(template: string): PastWork | undefined {
  return PAST_WORK.find((p) => p.template === template);
}
