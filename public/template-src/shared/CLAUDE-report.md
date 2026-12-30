# Working rules for this report

This folder is a report in plain HTML and CSS, laid out for A4 when printed. There is no build step: open `index.html` in a browser.

## Files

- `index.html`: the whole report: cover, contents, sections, references and appendix.
- `styles.css`: the design system. Colours and fonts are CSS variables in the `:root` block at the top. Print rules (page size, margins, page numbers, page breaks) are at the end.
- `brief.json`: what the report is about, who it is for, the outline, the word limit and the citation style. Read it first.
- `KICKOFF.md`: the task as the user wrote it.
- `fonts/`, `art/`, `assets/`: fonts, the template's artwork, and images the user uploaded.

## Rules

1. Keep to the word limit in `brief.json`. The cover, contents, tables, figure captions, references and appendices do not count unless the user says otherwise. Report the word count when you finish.
2. Use the citation style in `brief.json`. Every in-text citation has an entry in References and every reference is cited.
3. Never invent a source, a statistic, a quote or a reference. If a claim cannot be supported by the material the user gave, flag it instead of writing it.
4. Use the classes and variables already in `styles.css`. When you need a new component, add it to `styles.css` using the same variables. Do not add inline colours or new fonts.
5. To add a section or a block, copy an existing one and change its content. Keep heading numbers, the contents page and figure and table numbers in step.
6. Check the printed PDF page by page: no table, figure, card or callout split across pages, no heading left alone at the bottom of a page.
7. Do not add third-party logos or images unless the user supplies them.
8. Keep text contrast at 4.5:1 or more.

## PDF

Open `index.html` in Chrome or Edge, press Ctrl or Cmd + P, choose "Save as PDF", and keep margins on "Default". The print styles set A4 pages, the running footer and page numbers.

## Deploy

The folder is a static site. From inside it: `npx vercel --prod`.
