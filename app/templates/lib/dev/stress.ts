// A brief at the limits, for overflow checks.
import { defaultBrief, LIMITS, type Brief } from "../brief.ts";
import { getTemplate } from "../registry.ts";

const long = (n: number, seed: string) => {
  let s = "";
  while (s.length < n) s += (s ? " " : "") + seed;
  return s.slice(0, n).trim();
};

export function stressBrief(id: string): Brief {
  const t = getTemplate(id)!;
  const base = defaultBrief(id);
  const layouts = t.layouts.map((l) => l.id);
  const common = {
    ...base,
    company: long(80, "Internationalisation Holdings"),
    cover: {
      eyebrow: long(60, "Strategic review"),
      title: long(130, "Rebuilding customer acquisition across Southeast Asian markets"),
      emphasis: "customer acquisition",
      subtitle: long(200, "A long subtitle that keeps going to test wrapping"),
    },
    people: {
      ...base.people,
      course: "COURSE101 Advanced Strategy",
      group: "Group 12 (Evening section)",
      members: Array.from({ length: LIMITS.members }, (_, i) => ({
        name: `Alexandria Konstantinopoulou-${i + 1}`,
        id: `0123456${i}`,
      })),
      submittedTo: "Professor Maximiliana Featherstonehaugh",
    },
    appendix: {
      include: true,
      items: Array.from({ length: 8 }, (_, i) => long(70, `Appendix item ${i + 1} with a long name`)),
    },
  };
  if (base.kind === "deck") {
    return {
      ...common,
      kind: "deck",
      agenda: base.agenda,
      closing: base.closing,
      minutes: base.minutes,
      speakerNotes: base.speakerNotes,
      sections: Array.from({ length: LIMITS.sections }, (_, i) => ({
        title: long(60, `Section ${i + 1} title that is long`),
        note: long(120, "A one-line note that runs long"),
        divider: i % 2 === 0,
        slides: Array.from({ length: i === 0 ? LIMITS.slidesPerSection : 1 }, (_, j) => ({
          layout: layouts[(i + j) % layouts.length],
          headline: long(130, "Every slide headline states the claim in a full sentence that runs long"),
        })),
      })),
    } as Brief;
  }
  return {
    ...common,
    kind: "report",
    contents: base.contents,
    references: true,
    referenceList: [],
    wordLimit: base.wordLimit,
    citationStyle: base.citationStyle,
    sections: Array.from({ length: LIMITS.sections }, (_, i) => ({
      title: long(80, `Section ${i + 1} title that is long`),
      note: long(120, "A one-line note that runs long"),
      subsections: Array.from({ length: 4 }, (_, j) => long(60, `Subsection ${j + 1} heading`)),
      blocks: Array.from({ length: i === 0 ? LIMITS.blocksPerSection : 2 }, (_, j) => ({
        type: layouts[(i + j) % layouts.length],
        caption: long(130, "A caption that runs long and keeps going"),
      })),
    })),
  } as Brief;
}
