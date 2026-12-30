# Templates builder: implementation plan (revision 2)

This plan is for the model that will implement the feature. It assumes you have not seen the conversation that produced it. Everything you need is here or in a file this plan points to.

Revision 2 replaces the earlier plan. What changed: the templates are now built from Keziah's real decks and reports and are meant to be edited further, both on the site and after download; there are six templates (three decks, three reports); no sample PDFs are stored in the repository; and the downloads are `<project>_vercel.zip` and `<project>_slides.pdf` (or `<project>_report.pdf`).

## Open questions for Keziah

Defaults are in place and none of these blocks the work.

A. **How the PDF is produced.** Default: the "Download PDF" button opens the browser's print dialog on the filled template with "Save as PDF", the file name already set to `<project>_slides` or `<project>_report`. The result is a sharp, selectable-text PDF and needs no server. It is one extra click, and page numbers in report footers appear only in Chrome and Edge. Alternative: a server route that renders the PDF with headless Chromium and returns a file in one click. That adds a server function of about 50 MB to a site that has none today.

B. **Artwork that ships in a public download.** Default: each template keeps the decorative artwork of its source (for Tidepool the three shark characters, the fin and the wave; for Teahouse the tea leaves, floral corners, sand band and cup). Company and university logos are removed (the Chagee emblem, the SMU logo, MariBank and Sea Group marks) and replaced by a logo upload slot. Two things only she can confirm: that her Shark Tank teammates are fine with the characters being downloadable, and that the Teahouse decoration, which came from a PowerPoint template, may be redistributed.

C. **Report page size.** Default: A4 for all three reports. The Chagee report sample is US Letter; the other two are A4.

D. **What "edit more and more" covers.** Default: on the site she edits the outline, the layout of each slide or block, the headlines, the people, the colours and the images. The body of each slide and report section is placeholder content, in the preview, the zip and the PDF, until Claude Code (or she, in the HTML) writes it. If she wants to type body text on the site as well, that is a larger form: each layout would need its own fields (card texts, table cells, steps).

E. **Template names.** Ember, Teahouse, Tidepool and Notebook are placeholders, as agreed. They live in one file (`registry.ts`) and can be renamed at any time.

## 1. What you are building

On Keziah's portfolio (`/Users/keziah/Desktop/keziah-portfolio`, Next.js 16.2.3, React 19, Tailwind v4), the `/templates` page currently lists two "Coming soon" rows. Replace it with six working templates: three presentation decks and three reports. For each one, Keziah can:

1. Fill in a quick form (project name, company, title, people, sections) or switch to a schema view and edit the same data as JSON.
2. Build the outline: add sections, add slides or report blocks to each section, pick a layout for each from pictures, and type its headline.
3. See a live preview of every slide or page block, in that template's own look, updating as she types.
4. Copy a kickoff prompt for Claude Code, generated from the form and editable before copying.
5. Download `<project>_vercel.zip`: a complete project, already filled with her outline, that opens in a browser, deploys to Vercel as it is, and is meant to be edited further by her or by Claude Code.
6. Download `<project>_slides.pdf` or `<project>_report.pdf`: the filled template as a PDF.

The site does not write the content of the deck or report. It produces a filled, designed, editable starting point and the prompt that tells Claude Code how to finish it.

Everything runs in the browser. No server routes, no API calls, nothing uploaded.

## 2. Decisions in force

| Topic | Decision |
| --- | --- |
| Look of the templates | Each template reproduces the design of its source, not the portfolio's look. The builder page around it uses the portfolio's look. |
| How templates are made | By reducing the real source to its design system and layouts: keep the CSS, the page furniture and the layout patterns, remove the content. Do not write a look-alike from scratch. Tidepool in particular must keep what makes it distinctive: the characters, the fin, the wave, the handwritten notes, the ink outlines and offset shadows. |
| Editable in three places | (1) On the site: outline, layouts, colours, images. (2) In the repository: each template is a folder of plain HTML and CSS files plus one registry entry, so a template can be changed or a new one added without touching the builder. (3) After download: the zip is a plain project with no build step. |
| Output technology | Plain HTML, CSS and a small script. No framework, no build step. A static folder deploys to Vercel without configuration. |
| Sample PDFs | Not stored in the repository and not offered for download. |
| Logos | Removed from every template; a logo upload slot takes their place (open question B). |
| Zip library | `fflate` (0.8.4 is current). It is the only new dependency. |
| PDF | Browser print of the filled template (open question A). |
| Preview | Rendered in the page from the template's own files, inside an iframe that cannot run scripts. |
| Storage | The draft is kept in `localStorage` per template. Uploaded images are kept in memory only. |

## 3. Rules for working in this repository

1. `AGENTS.md` says this Next.js version differs from what you know. Before writing any code, read the relevant pages in `node_modules/next/dist/docs/01-app/`: at least `01-getting-started/03-layouts-and-pages.md`, `05-server-and-client-components.md`, `11-css.md`, `13-fonts.md`, `14-metadata-and-og-images.md`, and the API reference for dynamic route segments and `generateStaticParams`. `app/ai/[course]/page.tsx` is a working dynamic route in this repo: follow its conventions for `params`.
2. Change only: `app/templates/**`, `public/template-src/**`, `package.json`, `package-lock.json`, and one line in `tsconfig.json` (section 8).
3. The working tree has uncommitted changes from earlier work (including a staged deletion of `app/grave/page.tsx`). Leave them as they are. Do not commit, push, stash or reset unless Keziah asks.
4. Keziah may be running her own dev server on port 3012. Never stop it. Start your own on another port (for example `npx next dev -p 3466`) and stop only that process, by its process id.
5. `npx tsc --noEmit` reports duplicate-identifier errors from stale files such as `.next/types/routes.d 3.ts`. They are not yours. Judge type errors only in files you touched.
6. `app/globals.css` has a global reset `* { margin: 0; padding: 0 }` that beats Tailwind spacing classes. Existing pages use an inline `<style>` block or a CSS module with their own class names. Use CSS modules for the builder.
7. Site tokens for the builder UI: `--bg`, `--text`, `--subtle`, `--border`, `--accent` (gold), `--accent2` (teal), `--accent3` (coral); fonts `--font-playfair`, `--font-jetbrains`. The site has a light and a dark theme, so use the variables, never fixed colours, outside the preview.
8. Accessibility conventions used across the site: text contrast at least 4.5:1, a visible focus ring on every control, external links with `target="_blank" rel="noopener noreferrer"` plus a visually hidden "(opens in a new tab)", `aria-pressed` on toggles, `aria-live="polite"` for status text, and no motion when `prefers-reduced-motion` is set.
9. Writing style for all visible text: direct and factual, sentence case, no marketing phrasing.
10. The source projects listed in section 4 are read-only. Copy from them; never edit them.

## 4. The six templates and their sources

Base folder: `~/Desktop/SMU_MBAI`. "MGMT6114" below means `NOV_SPECIAL_TERM/MGMT6114_CREATIVE_IDEA`.

| Id | Name | Kind | Design source to reduce | Finished example to study |
| --- | --- | --- | --- | --- |
| `ember-deck` | Ember | deck | `NOV_SPECIAL_TERM/DG_maribank_GROUP`: `components/slides/Covers.tsx`, `components/deck/SectionHeader.tsx`, `DeckFooter.tsx`, `components/new/ui.tsx`, `app/globals.css` | https://maribank-dgq.vercel.app/ and `~/Downloads/Banking on good data · Group G.pdf` |
| `teahouse-deck` | Teahouse | deck | `Term1/OPIM639/group_work/new_chagee_explainers/storyboard/template.html` and `deck.js` (images are read from `../chagee-inspired-template-tealeaves.pptx` by `build_storyboard.py`) | https://new-chagee-deck.vercel.app/ and `~/Downloads/Chagee Singapore Storyboard.pdf` |
| `tidepool-deck` | Tidepool | deck | `MGMT6114/synthetic-shark-tank-deck`: `app/deck.css`, `reference/deck.html`, `components/slides/CoverShark.tsx`, `SnarksFin.tsx`, `public/assets`, `public/fonts` | https://shartank-slides.vercel.app/ and `~/Downloads/Synthetic Shark Tank · MGMT6114 Creative Idea Generation with AI.pdf` |
| `notebook-report` | Notebook | report | `MGMT6114/Draft Day essay.html` (one HTML file, 1.1 MB, with its print CSS) | `MGMT6114/indiv_project/MGMT6114_Indiv_Essay_Draft Day_KEZIAH.pdf` (46 pages, A4) |
| `teahouse-report` | Teahouse | report | `Term1/OPIM639/group_work/new_chagee_explainers/chagee-report-template.docx`; the report itself was made in Word, so rebuild its layout in HTML and CSS using the Teahouse deck's tokens and images | `Term1/OPIM639/group_work/submission/Group03_Report.pdf` (8 pages, Letter) |
| `tidepool-report` | Tidepool | report | Look for the report's HTML source under `MGMT6114` first (search for a file containing "Group Project Report"). If none exists, rebuild from the PDF using the Tidepool deck's tokens, fonts and artwork | `MGMT6114/submission/Synthetic Shark Tank - Group Project Report_REVISED_SUBMISSION.pdf` (42 pages, A4) |

Open each finished example and study it before writing that template. Render pages to images with `pdftoppm -png` when you need to compare.

Design notes, taken from the sources:

| | Ember | Teahouse | Tidepool | Notebook |
| --- | --- | --- | --- | --- |
| Backgrounds | Cover orange `#FF6100`; content cream `#FFFDFC` | Cream `#F6F3ED` (deck); white (report) | Paper `#FBF6EC`; cards `#FFFAF1`; pale aqua band under the cover wave | White sheet; cover top half near-black `#0E1116` |
| Ink and accents | Ink `#2A211C`; orange `#FF6100`, `#C74400` for small text; peach `#FFE9DD`; muted `#6F665F`; line `#EFE7E0` | Navy `#24406B`; red `#B8322B`; gold `#C8A96A`; blue `#6F86AE` | Ink `#1F3347`; coral `#E2685A`; gold `#F2C14E`; aqua `#9EDBD5`/`#4FA9A2`; sea `#A9D2F0`/`#3F86C4`; lavender `#C9C3F3`/`#7B70D6`; mint `#BFE6C4`/`#3F8F55`; muted `#5B6B78` | Ink `#0E1116`; blue `#2557D6`, light blue `#6EA0FF`; muted `#6B7280`; line `#E5E7EB`; soft `#F6F7F9`; scribble boxes cream with a red left rule |
| Fonts | Fraunces (italic for emphasis), Figtree | EB Garamond with letter-spaced capitals, Roboto | Fraunces 600/800, Figtree, Caveat 700 for handwritten notes | Inter, Inter Tight (headings), Instrument Serif (italic emphasis), Kalam (handwriting) |
| Signature elements to keep | Flat orange cover with a huge serif title; orange section number and label top left; footer line and page number | Centred cover; spaced-capital labels; gold rules; agenda with large numerals; section tabs along the deck footer; floral corner and cup on report pages | Three characters and the coral fin; wavy waterline; pill labels; ink-outlined rounded cards with an offset shadow; handwritten margin notes; circled section numbers in the report; grouped contents ("Round 1 · …") | Dark cover with a diagram panel and a row of big numbers; small numbered blue section tab above each heading; scribble quote boxes in handwriting with a date chip; dark-header tables with coloured chips; outlined step cards with arrows |

Shared anatomy that every template must provide:

- **Decks**: cover (eyebrow, title with one emphasised phrase, subtitle, group, people, date); agenda (heading, tagline, rows of slide range, title and note, plus an Appendix row); section divider; content slides with section number, section label, an action-title headline, a body, footer line and page number; closing; appendix divider with a lettered index.
- **Reports**: cover (eyebrow, title, subtitle, people with optional ID numbers, "Submitted to", date, optional word count); contents (numbered sections with a one-line note and their subsections; References; Appendices); section pages with a numbered heading and blocks of body content; references; appendix opener with a lettered index; running footer and page number in print.

## 5. The brief (the schema)

One TypeScript type in `app/templates/lib/brief.ts`. It is the form's state, the content of `brief.json` in the zip, and what the schema view edits.

```ts
// Template ids and layout ids are plain strings checked against the registry at run time,
// so adding a template or a layout never means editing this file.
type TemplateId  = string;   // a key of TEMPLATES in registry.ts
type DeckLayout  = string;   // one of the template's registry `layouts`, e.g. "cards", "split", "table", "steps", "stats"
type ReportBlock = string;   // e.g. "text", "table", "figure", "callout", "cards", "steps", "note"

interface BriefBase {
  schemaVersion: 2;
  template: TemplateId;
  project: string;              // used for file names, e.g. "chagee-growth"
  company: string;              // the organisation the work is about
  cover: { eyebrow: string; title: string; emphasis: string; subtitle: string };
  people: {
    course: string;             // e.g. "OPIM639"
    group: string;              // e.g. "Group 3"; may be ""
    members: { name: string; id: string }[];   // id is optional text, used by reports
    submittedTo: string;        // reports; may be ""
    date: string;               // free text
  };
  footer: string;               // "" means: derive "title · group · course"
  appendix: { include: boolean; items: string[] };
  brand: { accent: string | null; logo: string | null; coverImage: string | null };
  build: {                      // feeds the kickoff prompt only
    purpose: string; audience: string; keyMessage: string; tone: string;
    sources: string; extra: string;
    outputs: ("web" | "pdf" | "pptx" | "docx")[];
    deploy: "none" | "vercel";
  };
}

interface DeckBrief extends BriefBase {
  kind: "deck";
  agenda: { heading: string; tagline: string };
  sections: { title: string; note: string; divider: boolean;
              slides: { layout: DeckLayout; headline: string }[] }[];   // 1–9 sections, 1–9 slides each
  closing: { line: string; note: string };
  minutes: number | null;
  speakerNotes: boolean;
}

interface ReportBrief extends BriefBase {
  kind: "report";
  contents: { heading: string; tagline: string };
  sections: { title: string; note: string;
              subsections: string[];                                    // 0–6 headings
              blocks: { type: ReportBlock; caption: string }[] }[];     // 1–9 sections, 1–8 blocks each
  references: boolean;
  wordLimit: number | null;
  citationStyle: string;        // e.g. "APA 7"
}

type Brief = DeckBrief | ReportBrief;
```

Also in `brief.ts`:

- `defaultBrief(template)`: a complete, neutral example with an invented company and invented names, so the preview is never empty. It is generated from the registry entry (one generic deck example and one generic report example, with three sections that cycle through the template's `layouts` so each is seen at least once), so a new template gets a default without new code. A registry entry may override parts of it with an optional `example` field.
- `validateBrief(value: unknown)`: returns `{ ok: true, brief }` or `{ ok: false, errors: { path, message }[] }`. Hand-written checks, no schema library. Unknown keys are dropped. Strings are trimmed and capped (titles and headlines 140 characters, long text 2,000). `accent` must match `^#[0-9a-fA-F]{6}$`. `kind` must match the template's kind. A layout or block type the template does not offer is replaced by the template's first one.
- `derive(brief)`: computed values the templates need:
  - `titleBefore`, `titleEm`, `titleAfter`: `title` split around the first case-insensitive match of `emphasis`; with no match the whole title goes in `titleBefore`.
  - `footer`: the typed footer, or `title · group · course` with empty parts left out.
  - `membersLine` (names joined with ` · `) and `members`.
  - Decks: `slides`, the flat ordered list of everything the deck contains (cover, agenda, then per section an optional divider and its slides, closing, appendix), each with `page`, `sectionNum` ("01"…), `sectionTitle`; and `agendaRows`, each with `num`, `title`, `note` and `range` computed from the real page numbers ("03" for one page, "05–06" with an en dash for several).
  - Reports: `contentsRows` with `num`, `title`, `note` and numbered subsections ("1.1", "1.2"); figure and table captions numbered in order ("Figure 1.", "Table 1.").
  - `appendixRows`: items with letters A, B, C…
  - `accent`: `brand.accent` or the template default; `accentInk`: white or the template's ink, whichever contrasts more with the accent.
  - `slug`: `project` lower-cased with runs of other characters turned into single hyphens, at most 60 characters; falls back to the company, then the template id.

## 6. Template folders

One folder per template under `public/template-src/<id>/`. These are static files; the browser fetches them for the preview, the zip and the PDF, so all three always agree.

```
public/template-src/
  tidepool-deck/
    shell.html            the document: <head>, stylesheet link, {{{body}}}, script tag
    partials/cover.html, agenda.html, divider.html, closing.html, appendix.html
    partials/cards.html, split.html, table.html, steps.html, stats.html   one per layout
    styles.css            tokens as CSS variables at the top, then components
    deck.js               navigation (decks only; the same file in all three decks)
    fonts/*.woff2
    art/*                 the template's own artwork
    thumbs/<layout>.svg   small wireframe picture of each layout, for the picker
  notebook-report/
    shell.html
    partials/cover.html, contents.html, section.html, references.html, appendix.html
    partials/text.html, table.html, figure.html, callout.html, cards.html, steps.html, note.html
    styles.css, fonts/, art/, thumbs/
  …
  shared/CLAUDE-deck.md, CLAUDE-report.md, README-deck.md, README-report.md
  TEMPLATES.md            how to edit a template and how to add one (for Keziah)
```

### 6.1 Contract every template must meet

Write this contract down first (Phase 1). The templates can then be built in parallel.

- **Placeholders**, filled by `fillTemplate` (section 8):
  - `{{name}}`: a value, HTML-escaped.
  - `{{#each list}} … {{/each}}`: repeat; inside, the item's own fields, or `{{this}}` for a string.
  - `{{#if name}} … {{/if}}`: kept when the value is a non-empty string, a non-empty array or `true`. No `else`.
  - `each` and `if` may be nested to any depth, including an `each` inside an `each` (contents rows hold subsections). Inside a nested block a name is looked up on the current item first, then on the enclosing ones.
  - `{{{body}}}` in `shell.html` only: where the assembled slides or pages go. The code inserts it; no user value is ever inserted unescaped.
- **Values every partial may use**: `project`, `company`, `eyebrow`, `titleBefore`, `titleEm`, `titleAfter`, `subtitle`, `course`, `group`, `date`, `submittedTo`, `membersLine`, `members`, `footer`, `logo`, `coverImage`, `page`, `sectionNum`, `sectionTitle`. A layout or block partial also gets `headline` (decks) or `caption` and `number` (reports). `agenda.html` and `contents.html` get their rows; `appendix.html` gets `appendixRows`; `closing.html` gets `closingLine`, `closingNote`.
- **Layout and block partials hold placeholder content that explains itself**: "One claim per card. Replace this text.", a three-row sample table with generic column names, a figure panel that says "Figure goes here". No real data, names or findings from the source.
- **All colours and font families come from CSS variables** in one `:root` block at the top of `styles.css`: `--bg`, `--bg-cover`, `--ink`, `--ink-cover`, `--muted`, `--line`, `--accent`, `--accent-ink`, `--accent-2`, `--accent-3`, `--font-head`, `--font-body`, `--font-note`. `shell.html` has one line `<style id="brand">:root{--accent:{{accent}};--accent-ink:{{accentInk}};}</style>` after the stylesheet link.
- **Logo and cover image** appear only inside `{{#if logo}}` and `{{#if coverImage}}` blocks. The layout must look complete without them. No company or university logo is part of any template.
- **Artwork** in `art/` is copied from the source and compressed (WebP or optimised PNG or SVG). Each template's `art/` stays under 1.5 MB and its `fonts/` under 400 KB. For Teahouse, extract the images named in `PPTX_IMAGES` in `build_storyboard.py`, except `logo`.
- **Fonts**: `@font-face` rules pointing at `fonts/*.woff2` with `font-display: swap` and a system fallback. Tidepool's files exist in the source's `public/fonts`. For the others, download latin woff2 subsets from the `@fontsource/*` packages (do not add the packages as dependencies). All the fonts named in section 4 are under the SIL Open Font License or Apache 2.0.
- **No external requests**: no CDN links, no Google Fonts links, no analytics.
- **Decks**: every slide is `<section class="slide slide--TYPE" data-type="TYPE">`, exactly 1280 × 720 px, `overflow: hidden`. `deck.js` (plain script, no dependencies) shows one slide scaled to the window with letterboxing in the slide's own background, and handles `←` `→` `PageUp` `PageDown` `Space` `Home` `End`, `F` for full screen, swipe, and the slide number in the URL hash. Print: `@page { size: 1280px 720px; margin: 0 }`, one slide per page, backgrounds kept, no shadows.
- **Reports**: A4. The cover and the contents page are fixed sheets (`<section class="sheet sheet--cover">`, 210 × 297 mm). Everything after flows: `<section class="section">` blocks whose content breaks across pages in print. Print: `@page { size: A4; margin: 16mm 0 }`, `@page :first { margin: 0 }`, a running footer and page number through `@page` margin boxes (`@bottom-left`, `@bottom-right` with `counter(page)`), `break-inside: avoid` on tables, figures, cards and callouts, `break-after: avoid` on headings. On screen the report is a centred column 210 mm wide on a neutral background.
- **Preview mode, no JavaScript**: when `<html>` has `data-preview`, the page has no margin, every slide or sheet is stacked vertically with a 24 px gap, and the deck script does not run. Report sections show at 210 mm wide with their natural height.
- **Contrast** at least 4.5:1 for text on every slide and block with the default accent.
- **No real names, IDs, company names or findings** from the sources anywhere in a template folder.

### 6.2 Layouts and blocks

Every deck template offers the five layouts; every report template offers `text`, `table`, `figure`, `callout`, `cards`, `steps`. A template may add layouts of its own by listing them in the registry and supplying the partial and thumbnail. Required extras:

- Tidepool (deck and report): a handwritten margin note is part of `cards` and `split`, and the fin appears on `callout`.
- Notebook: the `note` block, which is the scribble box in handwriting with a label and a date chip.

`thumbs/<layout>.svg` is a simple grey wireframe, 160 × 90 for decks and 120 × 80 for reports, with `currentColor` strokes so it works in both site themes.

### 6.3 Files for Keziah and for Claude Code

- `shared/CLAUDE-deck.md` and `CLAUDE-report.md`: working rules inside the downloaded project. Base them on the rules Keziah wrote for the Chagee deck (`Term1/OPIM639/group_work/new_chagee_explainers/CLAUDE.md`), made general: slides are 1280 × 720 and nothing may overflow (decks); every content slide has an action-title headline, a full sentence stating the claim; every number comes from a source the user gave; never invent a source, a statistic or a reference; flag a claim that cannot be supported instead of writing it; use the classes and variables in `styles.css` and add new components there with the same variables; every interactive element must also read correctly in the printed PDF; do not add third-party logos or images unless the user supplies them; keep to the word limit and citation style in `brief.json` (reports).
- `shared/README-deck.md` and `README-report.md`: what each file is, how to open it, how to add a slide or section by copying a block in `index.html`, how to change colours in `:root`, how to export the PDF, and how to deploy (`vercel --prod` from the folder).
- `public/template-src/TEMPLATES.md`: for Keziah. How to change a template's look (edit `styles.css`), how to change a layout (edit its partial), how to add a layout (partial, thumbnail, registry line), and how to add a whole new template (copy a folder, add a registry entry, add a default brief). Keep it to one page.

## 7. What is downloaded

### 7.1 `<slug>_vercel.zip`

Top folder `<slug>/`:

```
index.html        the filled template: every slide or section in the outline, in order
styles.css
deck.js           decks only
fonts/…
art/…
assets/logo.<ext>, assets/cover.<ext>     only if uploaded
brief.json        the brief, pretty-printed
KICKOFF.md        the prompt as shown on the page, including hand edits
CLAUDE.md         from shared/, by kind
README.md         from shared/, by kind
```

`index.html` is at the top level so the folder deploys to Vercel as a static site with no configuration. Text files are compressed; fonts and images are stored without compression.

### 7.2 `<slug>_slides.pdf` or `<slug>_report.pdf`

Printing is done from a hidden same-origin iframe that holds the filled document without `data-preview`:

1. Build the document with `buildDocument` (section 8), with fonts and images as absolute URLs.
2. Put it in an off-screen `<iframe sandbox="allow-same-origin allow-modals">` through `srcDoc`. Wait for `load` and for `contentDocument.fonts.ready`.
3. Set the iframe document's `<title>` and, for the duration of the call, the page's `document.title` to `<slug>_slides` or `<slug>_report`, so the browser offers that file name. Restore the page title afterwards.
4. Call `iframe.contentWindow.print()`.

Next to the button, one line: "Choose 'Save as PDF' in the dialog." Verify in Chrome that the suggested file name is right and that the page size comes from the template's `@page` rule (check the saved file with `pdfinfo`: 16:9 pages for a deck, A4 for a report). If the name does not follow the iframe title, keep the temporary `document.title` change and say so in your report.

Fallback, if printing from the iframe ignores the template's page size or margins: build the document with fonts, images and CSS inlined, open it in a new tab from a Blob URL with a one-line script that calls `print()` after `document.fonts.ready`, and print from there. Use whichever path gives the right page size and say which in your report.

Keziah uses a Mac, so also test Safari. Safari does not honour `@page` size in the same way; if a deck comes out on A4 or Letter pages there, show "For the PDF, use Chrome or Edge." beside the button when the browser is Safari, and report it.

## 8. Library code (`app/templates/lib/`)

Pure functions, no React, no DOM, so they can be tested with Node.

| File | Exports | Notes |
| --- | --- | --- |
| `registry.ts` | `TEMPLATES`, keyed by id (the routes, the index page and validation all read from it): per template `id`, `name`, `kind`, `basedOn`, `liveUrl` (decks), `description` (one factual sentence), `layouts` (ids and labels), `files` (every path in the folder that goes in the zip or is needed to render), `defaultAccent`, `ink` | `files` is hand-kept; a test checks it against the folder. |
| `brief.ts` | section 5 | |
| `fill.ts` | `fillTemplate(html, values)`, `escapeHtml` | The placeholder syntax of 6.1 except `{{{body}}}`. Unknown names render as empty. Escapes `& < > " '`. |
| `assemble.ts` | `assemble(brief, sources)` returns the body HTML; `buildDocument(brief, sources, opts)` returns the full `index.html` | `sources` maps file path to text. For a deck: one partial per entry of `derive(brief).slides`. For a report: cover, contents, then per section `section.html` wrapping its blocks, then references and appendix. `opts`: `preview` (adds `data-preview`, removes the script tag, inlines the CSS), `only` (a slide index, or for reports a part such as `"cover"` or `"section:2"`: the body then holds just that slide or part, with its real page and section numbers), `baseUrl` (rewrites `fonts/`, `art/` and `assets/` URLs), `images` (data or object URLs for logo and cover image). |
| `prompt.ts` | `buildKickoff(brief)` returns Markdown | Section 9. Leaves out lines whose field is empty. |
| `zip.ts` | `buildZipFiles(brief, fetched, uploads, kickoff)` returns `Record<string, Uint8Array>`; `zipFiles(files)` returns `Promise<Blob>` | `zipFiles` loads the library with `await import("fflate")` inside the function, so it stays out of the page's first load. |

Tests: `app/templates/lib/*.test.ts`, run with Node's built-in runner. Node 24.19 is installed and runs TypeScript files directly by stripping types. Checked on this machine:

- Imports between lib files must carry the extension: `import { derive } from "./brief.ts"`.
- TypeScript rejects that import (error TS5097) unless `"allowImportingTsExtensions": true` is in `compilerOptions`. Add that one line to `tsconfig.json`; it is valid because `noEmit` is already true. Components import the lib the same way.
- `node --test app/templates/lib/` (a directory) fails. Use a quoted glob: `"test": "node --test \"app/templates/lib/*.test.ts\""`.
- Node prints a `MODULE_TYPELESS_PACKAGE_JSON` warning. Ignore it; do not add `"type": "module"`.
- Type stripping does not support enums, namespaces, parameter properties or the `@/` path alias. Keep the lib free of them.

After adding the tsconfig line, run `npx next build` once to confirm the build still passes with a `.ts`-suffixed import. If it does not, stop and report it; do not add a test framework without asking.

Tests to write:

- `fillTemplate`: values are escaped (`<script>` in a title comes out as text); `each` repeats; `if` drops empty strings, empty arrays and `false`; unknown names give empty output; an `each` inside an `each` and an `if` inside an `each` work, and an inner block can read a value from the outer item.
- `derive`: title splitting with a match, without one, and with different case; deck page numbers and agenda ranges for a known outline, with and without dividers; report subsection and caption numbering; default footer leaves out empty parts; `accentInk` is white on `#24406B` and dark on `#F2C14E`; `slug` for "Chagee Growth!" is `chagee-growth`.
- `validateBrief`: accepts `defaultBrief` of all six templates; rejects a bad accent, a missing title, 10 sections, a deck brief on a report template; replaces an unknown layout; drops unknown keys.
- `assemble`: for each template, the body built from its default brief contains one element per expected slide or block, in order, and no `{{`; a headline containing `<b>` comes out escaped.
- `buildKickoff`: contains the project, title, every section title and each chosen output; no "undefined", no "null", no empty bullet; the deck and report versions differ where section 9 says they do.
- `registry`: each template's `files` equals what is found under `public/template-src/<id>/` (read with `node:fs`); every layout listed has a partial and a thumbnail.
- `buildZipFiles`: returns exactly the paths in 7.1; `index.html` has no `{{`.

## 9. The kickoff prompt

`buildKickoff` produces this, with bracketed parts filled from the brief and empty lines left out. Lines marked (deck) or (report) appear only for that kind.

```markdown
Finish the [deck | report] in this folder. The design, the structure and the outline are already in place; the content is not.

Read these first:
- CLAUDE.md: the rules for this work.
- brief.json: what it is about and who it is for.
- index.html and styles.css: the design system. Every slide or section in my outline is already there with placeholder content.

The project
- Subject: [company]. Title: "[title]". [subtitle]
- For: [course], [group], [date]. By: [membersLine]. [Submitted to: submittedTo]
- Audience: [audience]
- Purpose: [purpose]
- The one message the reader should leave with: [keyMessage]
- Tone: [tone]
- (deck) Length: [minutes] minutes.
- (report) Word limit: [wordLimit]. Citation style: [citationStyle].

Outline, in order
1. [section title]: [note]
   - (deck) [layout]: "[headline]"
   - (report) [subsection headings]; blocks: [type: caption, …]
…
[Appendix: item, item]

Source material
[sources, or: "I have not listed any. Ask me for it before you write content."]

Deliver
- The finished index.html, still opening with no build step.
[- A PDF exported from the print layout.]
[- (deck) A PowerPoint file with the same slides, laid out to match.]
[- (report) A Word file with the same content and heading structure.]
[- (deck) Speaker notes for every content slide.]
[- Deploy to Vercel when I approve it, and give me the link.]

How to work
1. Ask me up to five questions about anything the brief leaves open. Then stop and wait.
2. Give me a storyboard: one line per slide or section saying what it will claim and what it will show. Wait for my approval.
3. Write the content into the existing structure. Add, remove or change slides and blocks where the storyboard needs it, using the patterns already in the file.
4. Check your work: (deck) every slide at 1280 × 720 for overflow; (report) the printed PDF page by page for broken tables and stranded headings; every number and reference against my sources. Tell me what you checked and what you could not check.

[extra]
```

## 10. Pages and components

```
app/templates/
  page.tsx                     index (server component)
  CoverThumb.tsx               "use client": cover preview for an index card
  SlideFrame.tsx               "use client": one scaled, script-free iframe; used by CoverThumb and Preview
  [template]/page.tsx          builder page (server: metadata, generateStaticParams, registry lookup, notFound)
  [template]/Builder.tsx       "use client": state and layout
  [template]/BriefForm.tsx     quick form
  [template]/OutlineEditor.tsx sections, slides or blocks, layout picker
  [template]/SchemaEditor.tsx  JSON view
  [template]/Preview.tsx       preview of the whole document
  [template]/Outputs.tsx       kickoff prompt, copy, the two downloads
  [template]/builder.module.css
  lib/…
```

### 10.1 Index page `/templates`

Keep the title. Intro: "Decks and reports I have built, turned into templates. Fill in a short form, build the outline, and download a project to finish in Claude Code." Page width about 1080 px.

Two headed groups, "Presentations" and "Reports", each a grid of three cards (three columns from 960 px, one below). Each card is one link to `/templates/<id>` and shows a cover preview (`CoverThumb`: the default brief's cover in a `SlideFrame`, `aria-hidden="true"`, `tabIndex={-1}`; 16:9 for decks, A4 portrait cropped to the top 60% for reports), the template name, "Based on: <source title>", and one factual sentence. The "Coming soon" rows are removed.

### 10.2 Builder page `/templates/[template]`

Metadata title "<Name> <deck | report> template — Keziah Vickraman". Unknown ids give `notFound()`.

Header: "← Templates", the name, "Based on <source>", and for decks "See the full example ↗".

Layout from 1100 px: two columns. Left (about 460 px): mode toggle, then the form or the schema view. Right: preview, then outputs, sticky under the nav with its own scroll if taller than the window. Below 1100 px: one column in the order form, preview, outputs, with a "Jump to preview" link at the top.

State in `Builder.tsx`: `brief`, `uploads` (logo and cover image files with their URLs), `mode` ("form" | "schema"), `promptOverride`. Load the draft from `localStorage` key `templates:brief:v2:<id>` after mount (not during render), validate it, and fall back to `defaultBrief`. Save on change, debounced 400 ms. "Reset to example" clears the draft after a confirm.

### 10.3 Quick form

Mode toggle: two buttons, "Quick form" and "Schema", with `aria-pressed`. Fields are grouped in `<fieldset>`s, each with a real `<label>`. Labels are the questions. Hints are one short line.

1. **The project**
   - What should the files be called? → `project` (shows "Downloads will be named <slug>_vercel.zip and <slug>_slides.pdf", or `<slug>_report.pdf` for a report)
   - Which company or organisation is this about? → `company`
   - What is the title? → `cover.title`
   - Which words in the title should stand out? → `cover.emphasis`
   - One line under the title → `cover.subtitle`
   - Line above the title → `cover.eyebrow`
2. **Who and when**
   - Course or occasion; Group or team name; Date
   - Who is it by? A list of rows: name, and for reports an ID field. "Add person", "Remove".
   - (report) Submitted to → `people.submittedTo`
   - Footer line → `footer` (placeholder shows the derived value)
3. **Outline** (`OutlineEditor`)
   - (deck) Agenda heading and the line under it; (report) Contents heading and the line under it.
   - A list of sections. Each has a title and a one-line note, "Move up", "Move down", "Remove", and for decks a checkbox "Start with a divider slide".
   - Inside each section, a list of slides (decks) or blocks (reports). Each row has a layout picker and a text field: the headline for a slide ("What does this slide claim?"), the caption for a block. "Add slide" or "Add block" appends one with the template's first layout. Rows can be moved and removed.
   - The layout picker is a row of radio buttons shown as the thumbnails from `thumbs/`, each with its label as visible text under it. It is a real radio group, so arrow keys work.
   - (report) Subsection headings for the section, one per line.
   - Limits from section 5 are enforced by disabling the add buttons, with the limit stated next to them.
   - Include an appendix? Appendix items, one per line.
   - (deck) Closing line and note. (report) Include a references section?
4. **Look**
   - Accent colour: `<input type="color">` plus a hex field, and "Use the template's colour". If the accent and its `accentInk` contrast under 4.5:1, show a plain warning; do not block.
   - Logo and cover image: file inputs for PNG, JPEG, WebP and SVG, 2 MB each, with a thumbnail and "Remove". Larger files are refused with an inline message.
5. **For the kickoff prompt** (a `<details>`, closed by default, with the line "These answers shape the prompt, not the pages.")
   - What must this achieve? Who is the audience? What is the one message people should leave with? Tone. What source material will you give Claude Code? Anything else?
   - (deck) How many minutes? Speaker notes (checkbox).
   - (report) Word limit. Citation style.
   - Outputs (checkboxes): the web version (always on), PDF, and PowerPoint for decks or Word for reports. Deploy to Vercel (checkbox).

**Schema view**: a monospace text area holding `JSON.stringify(brief, null, 2)`. On each change, parse and validate. If valid, update the brief so the preview follows. If not, keep the last valid brief and list the errors under the text area in an `aria-live="polite"` region. Buttons: "Copy JSON", "Format", and "Paste a brief" which replaces the content from the clipboard. Switching back to the form shows the last valid brief. `brand.logo` and `brand.coverImage` are shown but ignored on input.

### 10.4 Preview

`Preview.tsx` fetches the template's `shell.html`, partials and `styles.css` once, then calls `buildDocument` with `preview: true` whenever the brief changes (debounced 150 ms).

- **Decks**: a large stage showing the selected slide and, under it, a filmstrip of every slide in the outline as small buttons (number and type as the accessible name, `aria-current` on the selected one). The stage and each filmstrip item is a `SlideFrame`. To keep it light, render the filmstrip from one iframe per slide only while it is within the scrolled area (`IntersectionObserver`), with a placeholder box otherwise.
- **Reports**: one scrolling column showing the whole document at reduced scale, with a row of jump buttons above it (Cover, Contents, each section, References, Appendix).
- `SlideFrame` is `<iframe sandbox="allow-same-origin" srcDoc={doc} title="…">` at its natural size (1280 × 720 for a slide, 794 px wide for a report) inside a wrapper with `overflow: hidden`, scaled with `transform: scale(wrapperWidth / naturalWidth)` and `transform-origin: top left`; the wrapper is measured with a `ResizeObserver`. To show one slide, call `buildDocument` with `only`; the stage, each filmstrip item and `CoverThumb` all do this, so templates need no show-one-slide CSS.
- Use `sandbox="allow-same-origin"`, not an empty `sandbox`: an empty value gives the iframe an opaque origin and the browser then blocks the template's font files. `allow-same-origin` without `allow-scripts` still blocks every script; user text is also escaped by `fillTemplate`, and `buildDocument` removes the script tag in preview mode.
- Caption under the preview: for decks "Every slide in your outline, with placeholder content."; for reports "Page breaks are set when the PDF is made, so they are not shown here."
- While files load, show the frame with a neutral background and "Loading preview". If a fetch fails, show "Preview could not load" and keep the form usable.

### 10.5 Outputs

- "Kickoff prompt": a text area with the generated prompt (about 16 rows, monospace) and "Copy prompt". On success the button reads "Copied" for two seconds and an `aria-live` region says "Prompt copied". If the clipboard call fails, select the text and say "Press Ctrl or Cmd + C to copy". Once the text is edited by hand it stops following the form; show "Edited by hand" and "Regenerate from the form".
- "Download project (.zip)": fetch every path in the registry's `files` (button disabled and reading "Preparing…" meanwhile), build with `buildZipFiles` and `zipFiles`, and save as `<slug>_vercel.zip` through an object URL on a temporary `<a download>`; revoke the URL afterwards. On failure: "The project could not be built. Try again."
- "Download PDF": section 7.2. Label "Download slides (PDF)" or "Download report (PDF)".
- Under the buttons, three numbered lines: "1. Unzip the project. 2. Open the folder in Claude Code. 3. Paste the kickoff prompt."

## 11. Phases

Phases 2a to 2d and 3 can run at the same time once Phase 1 is done. If you run them as separate agents, give each one sections 3, 4, 5 and 6 of this plan and only its own folders to write. Phase 4 needs 2 and 3. Phase 5 needs everything.

| Phase | Work | Files | Done when |
| --- | --- | --- | --- |
| 0. Prepare | Read the Next.js docs in section 3. Record `npx eslint app/templates` and `npx next build` as the baseline. `npm install fflate`. Add the `tsconfig.json` line and the `test` script, and confirm with a two-file probe that a `.ts`-suffixed import passes `npm test` and `npx next build`. | `package.json`, lock file, `tsconfig.json` | Build passes as before; probe passes. |
| 1. Contract | `brief.ts`, `fill.ts`, `assemble.ts`, `registry.ts` (with planned `files`), their tests, the shared `deck.js`, the `shared/` files and `TEMPLATES.md`. Build one minimal throwaway template to prove `assemble` works end to end, then delete it. | `app/templates/lib/`, `public/template-src/shared/`, `TEMPLATES.md` | `npm test` passes. |
| 2a. Ember deck | Reduce the source to the folder in section 6. | `public/template-src/ember-deck/` | Template checks pass. |
| 2b. Teahouse deck and report | Same; the two share tokens, fonts and artwork (copy the files into each folder). | `teahouse-deck/`, `teahouse-report/` | Same. |
| 2c. Tidepool deck and report | Same. | `tidepool-deck/`, `tidepool-report/` | Same. |
| 2d. Notebook report | Same. | `notebook-report/` | Same. |
| 3. Prompt and zip | `prompt.ts`, `zip.ts` and tests. | `app/templates/lib/` | `npm test` passes. |
| 4. Pages | Index page, builder page and its components, the print flow. | `app/templates/` | Section 12 checks 2 to 12 pass. |
| 5. Verify | Full run of section 12, fix what fails, write the report. | none new | Report written. |

Template checks (each of 2a to 2d). Build `index.html` from the template's default brief with a small Node script, serve the folder with any static server, and use a headless Chrome:

1. Decks: every slide type and every layout renders at 1280 × 720 with no element extending past the slide's box. Reports: at 794 px wide nothing overflows the column horizontally.
2. Repeat with a stress brief: a 130-character title, 9 sections with long notes, 9 slides or 8 blocks in one section, 8 people with long names and IDs, 8 appendix items, 130-character headlines. Nothing overflows; text may shrink or clamp but is never cut mid-word without an ellipsis.
3. Decks: keyboard navigation reaches every slide and the hash follows.
4. Print to PDF. Decks: one 1280 × 720 page per slide, backgrounds kept. Reports: A4, the cover fills page 1 with no margin, no table, figure, card or callout is split across pages, no heading is the last line of a page, the footer and page number appear from page 2.
5. No network request leaves the template's own origin, and every font file returns 200.
6. Side by side with the finished example (render the example's pages with `pdftoppm -png`): the cover, the agenda or contents page, and two content pages. The template should be recognisably the same design, with the signature elements listed in section 4 present. List any element you could not reproduce.
7. Search the folder for the real names and IDs in the examples and for "MariBank", "Chagee", "Shopee", "Shark Tank", "Draft Day", "SMU": no matches in text or in file names.
8. Size: `art/` under 1.5 MB, `fonts/` under 400 KB.

## 12. Final verification (Phase 5)

Run against your own dev server, then once against `npx next build && npx next start -p <port>`. Use Chrome.

1. `npm test`, `npx eslint app/templates`, `npx next build`: all pass; the build lists `/templates` and the six `/templates/<id>` routes as static.
2. Index page at 1440 and 390 wide, in light and dark themes: two groups of three cards, no horizontal scroll, no console errors, each card opens its builder.
3. For each template: the preview uses the template's fonts, not a fallback. Check inside the iframe with `contentDocument.fonts.check` for the heading font after `contentDocument.fonts.ready`, and confirm the font files returned 200.
4. For one deck and one report: type a project, company and title and the cover shows them. Add a section with two slides or blocks of different layouts and they appear in order in the preview; the agenda or contents page gains the row with the right range or numbering. Change a layout through the picture picker and the preview follows. Move a section up and the numbering updates.
5. Type `<img src=x onerror=alert(1)>` as a title and as a headline: both appear as text in the preview and in the downloaded `index.html`, and no dialog opens.
6. Schema view: change `cover.title` in the JSON and the preview follows. Break the JSON: errors are listed and the preview keeps the last valid state. Switch back to the form: fields hold the last valid values.
7. Upload a PNG logo: it shows in the preview. A 3 MB file is refused with a message.
8. Reload: the fields come back from the draft. "Reset to example" restores the default.
9. Copy prompt: the clipboard holds the text area's content. Edit the prompt, download the project, and confirm `KICKOFF.md` has the edit.
10. For all six templates, download the project with project name "Test Run": the file is `test-run_vercel.zip`; unzipped in a new empty folder its file list matches 7.1; `brief.json` passes `validateBrief`; `index.html` has no `{{`; served from a static server it shows the same cover as the preview and, for decks, the keyboard works; the uploaded logo is in `assets/` and shown on the cover.
11. For one deck and one report, "Download PDF": the dialog suggests `test-run_slides` or `test-run_report`; the saved PDF has one page per slide at 16:9, or A4 pages with footer and page numbers. Confirm the page count with `pdfinfo`.
12. Keyboard only: every control on a builder page, including the layout pickers and the filmstrip, can be reached and operated with a visible focus ring. Run axe on the index and on one deck and one report builder and fix violations. Builder at 390 wide: single column, preview scales, no horizontal scroll. With `prefers-reduced-motion`, nothing animates.
13. First-load size: `fflate` is not in the builder page's first load (check the network panel).
14. `git status`: only the paths allowed in section 3 are new or changed, beyond what was already changed before you started. No PDF was added anywhere.

Finish with a short report: what was built; the result of each numbered check (passed, failed, or not run and why); for each template, the signature elements you could not reproduce; anything you changed from this plan and why; and which open questions at the top are still unanswered.
