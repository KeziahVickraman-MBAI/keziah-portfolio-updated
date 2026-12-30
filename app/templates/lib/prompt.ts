import { derive, type Brief } from "./brief.ts";

const line = (label: string, value: string | number | null | undefined) =>
  value === null || value === undefined || String(value).trim() === "" ? null : `- ${label}${value}`;

export function buildKickoff(brief: Brief): string {
  const d = derive(brief);
  const isDeck = brief.kind === "deck";
  const noun = isDeck ? "deck" : "report";
  const out: (string | null)[] = [];

  out.push(`Finish the ${noun} in this folder. The design, the structure and the outline are already in place; the content is not.`);
  out.push("");
  out.push("Read these first:");
  out.push("- CLAUDE.md: the rules for this work.");
  out.push("- brief.json: what it is about and who it is for.");
  out.push(
    `- index.html and styles.css: the design system. Every ${isDeck ? "slide" : "section"} in my outline is already there with placeholder content.`
  );
  out.push("");

  out.push("The project");
  const subject = [brief.company && `Subject: ${brief.company}.`, `Title: "${brief.cover.title}".`, brief.cover.subtitle]
    .filter(Boolean)
    .join(" ");
  out.push(`- ${subject}`);
  const forWhat = [brief.people.course, brief.people.group, brief.people.date].filter((s) => s.trim()).join(", ");
  const by = d.membersLine ? ` By: ${d.membersLine}.` : "";
  const to = brief.people.submittedTo ? ` Submitted to: ${brief.people.submittedTo}.` : "";
  if (forWhat || by || to) out.push(`-${forWhat ? ` For: ${forWhat}.` : ""}${by}${to}`);
  out.push(line("Audience: ", brief.build.audience));
  out.push(line("Purpose: ", brief.build.purpose));
  out.push(line("The one message the reader should leave with: ", brief.build.keyMessage));
  out.push(line("Tone: ", brief.build.tone));
  if (brief.kind === "deck") out.push(line("Length: ", brief.minutes ? `${brief.minutes} minutes.` : ""));
  else {
    out.push(line("Word limit: ", brief.wordLimit ? `${brief.wordLimit} words.` : ""));
    out.push(line("Citation style: ", brief.citationStyle ? `${brief.citationStyle}.` : ""));
  }
  out.push("");

  out.push("Outline, in order");
  const layoutLabel = (id: string) => d.template.layouts.find((l) => l.id === id)?.label ?? id;
  if (brief.kind === "deck") {
    brief.sections.forEach((s, i) => {
      out.push(`${i + 1}. ${s.title}${s.note ? `: ${s.note}` : ""}`);
      for (const sl of s.slides)
        out.push(`   - ${layoutLabel(sl.layout)}${sl.headline ? `: "${sl.headline}"` : ""}`);
    });
  } else {
    brief.sections.forEach((s, i) => {
      out.push(`${i + 1}. ${s.title}${s.note ? `: ${s.note}` : ""}`);
      const subs = s.subsections.filter((x) => x.trim());
      if (subs.length) out.push(`   - Subsections: ${subs.join("; ")}`);
      const blocks = s.blocks.map((b) => `${layoutLabel(b.type)}${b.caption ? ` (${b.caption})` : ""}`);
      out.push(`   - Blocks: ${blocks.join(", ")}`);
    });
  }
  if (brief.kind === "report" && brief.references) out.push("References");
  if (d.appendixRows.length) out.push(`Appendix: ${d.appendixRows.map((r) => `${r.letter}. ${r.title}`).join("; ")}`);
  out.push("");

  out.push("Source material");
  out.push(brief.build.sources || "I have not listed any. Ask me for it before you write content.");
  out.push("");

  out.push("Deliver");
  out.push("- The finished index.html, still opening with no build step.");
  if (brief.build.outputs.includes("pdf")) out.push("- A PDF exported from the print layout.");
  if (isDeck && brief.build.outputs.includes("pptx")) out.push("- A PowerPoint file with the same slides, laid out to match.");
  if (!isDeck && brief.build.outputs.includes("docx")) out.push("- A Word file with the same content and heading structure.");
  if (brief.kind === "deck" && brief.speakerNotes) out.push("- Speaker notes for every content slide.");
  if (brief.build.deploy === "vercel") out.push("- Deploy to Vercel when I approve it, and give me the link.");
  out.push("");

  out.push("How to work");
  out.push(`1. Ask me up to five questions about anything the brief leaves open. Then stop and wait.`);
  out.push(
    `2. Give me a storyboard: one line per ${isDeck ? "slide" : "section"} saying what it will claim and what it will show. Wait for my approval.`
  );
  out.push(
    `3. Write the content into the existing structure. Add, remove or change ${isDeck ? "slides" : "blocks"} where the storyboard needs it, using the patterns already in the file.`
  );
  out.push(
    isDeck
      ? "4. Check your work: every slide at 1280 × 720 for overflow, and every number against my sources. Tell me what you checked and what you could not check."
      : "4. Check your work: the printed PDF page by page for broken tables and stranded headings, the word count, and every number and reference against my sources. Tell me what you checked and what you could not check."
  );
  if (brief.build.extra) {
    out.push("");
    out.push(brief.build.extra);
  }
  return out.filter((l): l is string => l !== null).join("\n") + "\n";
}
