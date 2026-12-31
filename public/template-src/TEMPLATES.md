# Templates: how they work and how to change them

Each folder here is one template. The builder at `/templates/<id>` reads these files to draw the preview, build the zip and print the PDF, so all three always match. The template's settings (name, layouts, files) are in `app/templates/lib/templates/<id>.ts`.

## Change a template's look

Edit `styles.css` in its folder. Colours and fonts are CSS variables in the `:root` block at the top. If you change `--accent`, also change `defaultAccent` in the template's settings file.

## Change a layout

Edit `partials/<layout>.html`. Placeholders are explained below. Reload the builder to see the change.

## Add a layout

1. Copy a partial in `partials/` to a new name, for example `quote.html`, and edit it.
2. Draw a small wireframe `thumbs/quote.svg` (decks 160 × 90, reports 120 × 80, grey shapes, `stroke="currentColor"`).
3. In the settings file add `{ id: "quote", label: "Quote" }` to `layouts` and `"partials/quote.html"` to `files`.

## Add a template

1. Copy the folder of the template closest to what you want and rename it, for example `harbour-deck`.
2. Copy its settings file in `app/templates/lib/templates/`, rename it, and change `id`, `name`, `basedOn`, `description` and `defaultAccent`.
3. Add it to the list in `app/templates/lib/registry.ts`.
4. Run `npm test`. It fails if `files` does not match the folder or a layout has no partial or thumbnail.

To see a template outside the builder: `node app/templates/lib/dev/render.ts <id> <out-dir>`, then open `<out-dir>/index.html`. Add `--stress` for long text and the maximum number of slides.

---

## The contract

Every template must meet these rules. The tests and the builder rely on them.

### Files

```
shell.html            the document: <head>, <link rel="stylesheet" href="styles.css">, {{{body}}}, and for decks <script src="deck.js"></script>
styles.css            :root variables first, then components, then print rules
deck.js               decks only; a copy of shared/deck.js
partials/*.html       decks: cover, agenda, divider, closing, appendix, and one per layout
                      reports: cover, contents, section, references, appendix, and one per block type
fonts/*.woff2         every font the template uses, with @font-face in styles.css
art/*                 the template's own artwork
thumbs/<layout>.svg   one per layout, for the picker (not part of the zip)
```

All paths are relative (`fonts/x.woff2`, `art/y.png`). No external requests: no CDN, no Google Fonts link, no analytics.

### Placeholders

- `{{name}}` inserts a value, HTML-escaped. Unknown names insert nothing.
- `{{#each list}} … {{/each}}` repeats. Inside, use the item's fields, `{{this}}` for a string, `{{@index}}` for 1, 2, 3. Names not found on the item are looked up outside it.
- `{{#if name}} … {{/if}}` keeps its content when the value is a non-empty string, a non-empty list, a number or true. Blocks nest.
- `{{{body}}}` (in `shell.html`) and `{{{blocks}}}` (in a report's `section.html`) are filled by the code. Nothing else is inserted unescaped.

### Values every partial can use

| Name | What it is |
| --- | --- |
| `title`, `titleBefore`, `titleEm`, `titleAfter` | the cover title, and the same split around the words to emphasise. Write `{{titleBefore}}<em>{{titleEm}}</em>{{titleAfter}}`; wrap the `<em>` in `{{#if titleEm}}` |
| `eyebrow`, `subtitle`, `company`, `project` | cover text |
| `course`, `group`, `date`, `submittedTo` | who and when (may be empty) |
| `members` (list of `name`, `id`), `membersLine` | people; `membersLine` is the names joined with ` · ` |
| `footer` | the footer line |
| `logo`, `coverImage` | image URLs, empty when none was uploaded. Only use them inside `{{#if logo}}` / `{{#if coverImage}}`; the layout must look complete without them |
| `appendixRows` (list of `letter`, `title`), `hasAppendix` | appendix index |

Decks also have: `agendaHeading`, `agendaTagline`, `agendaRows` (list of `num`, `title`, `note`, `range`), `appendixPage`, `closingLine`, `closingNote`, `totalPages`, and on each slide `page` ("05"), `pageNum`, `sectionNum` ("02"), `sectionTitle`, `sectionNote`, `headline`, `layout`. A divider's `headline` is its section title.

Reports also have: `contentsHeading`, `contentsTagline`, `contentsRows` (list of `num` "01", `number` 1, `title`, `note`, `subsections` as list of `num` "1.1", `title`), `references` (true or false), `wordLimit`, `citationStyle`. In `section.html` and its blocks: `sectionNum`, `sectionNumber`, `sectionTitle`, `sectionNote`, `subsections`, and in a block `type`, `caption`, `label` ("Figure 2." or "Table 1." or empty), `blockIndex`.

Content. A deck slide or a report block may carry `content` in `brief.json`. The partial then gets `hasContent`, `noContent`, `lead`, `points` (list of text), `items` (list of `label`, `title`, `text`), `itemCount`, `columns`, `rows` (list of `head`, `cells`) and `source`. Only `brand-deck` and `brand-report` read these; the other templates keep their sample content. Reports also get `referenceList` (list of text) and `noReferenceList`.

`brand-report` is the report version of `brand-deck`. It uses the same layout ids and the same CSS variable names, so a slide becomes a block of the same type (`app/templates/lib/report-from-deck.ts`) and one palette and look style both.

Looks. `brand-deck` and `brand-report` each have three looks, chosen by `data-look` on `<html>` (`clean`, `bold`, `editorial`). A look is a whole design, not a set of variables: every rule in `styles.css` after the shared part is scoped to one look. The deck's looks are spin-offs of the Ember, Tidepool and Teahouse decks; the report's of the Notebook, Tidepool and Teahouse reports. The shell carries `data-look="clean"` as the default and the studio theme replaces it.

### Placeholder content

Layout and block partials hold sample content that explains itself, for example "One claim per card. Replace this text." or a three-row table with generic column names. No real names, numbers, companies or findings.

### CSS variables

One `:root` block at the top of `styles.css` defines at least: `--bg`, `--bg-cover`, `--ink`, `--ink-cover`, `--muted`, `--line`, `--accent`, `--accent-ink`, `--accent-2`, `--accent-3`, `--font-head`, `--font-body`, `--font-note`. All colours and font families in the file come from variables. The builder appends `<style id="brand">:root{--accent:…;--accent-ink:…}</style>` to change the accent, so anything that should follow the user's brand colour must use `var(--accent)`, and text on an accent background must use `var(--accent-ink)`.

### Decks

- Every slide is `<section class="slide slide--TYPE" data-type="TYPE">`, exactly 1280 × 720 px, `box-sizing: border-box`, `overflow: hidden`, `position: relative`.
- `deck.js` handles navigation on screen. Do not rely on any other script.
- Print: `@page { size: 1280px 720px; margin: 0 }`, one slide per page (`break-after: page`), backgrounds kept (`print-color-adjust: exact`), no box shadows.
- Preview: when `<html>` has `data-preview` the deck script does not run. `html[data-preview] body { margin: 0 }` and slides stack with a 24 px gap (`html[data-preview] .slide + .slide { margin-top: 24px }`).
- Long text must not overflow: clamp headlines with `-webkit-line-clamp` or shrink type, and let lists such as the agenda drop to a smaller size or two columns when there are many rows.

### Reports

- A4. The cover and the contents page are fixed sheets: `<section class="sheet sheet--cover">` and `<section class="sheet sheet--contents">`, 210 × 297 mm.
- Each section is `<section class="section">` that flows across pages in print. References and the appendix opener are sections too, with the extra classes `section--references` and `section--appendix` (the preview's jump buttons look for them).
- On screen the report is a centred column 210 mm wide on a neutral background; in preview (`html[data-preview]`) there is no outer background or margin, and the column fills the frame width (794 px).
- Print: `@page { size: A4; margin: 16mm 0 18mm }`, `@page :first { margin: 0 }`, a footer with `@bottom-left { content: "…" }` and `@bottom-right { content: counter(page) }`, `break-inside: avoid` on tables, figures, cards, callouts and notes, `break-after: avoid` on headings, `break-before: page` on each section. The cover and contents must each fill exactly one page.
- `@page` margin boxes cannot read HTML, so the builder appends `@page { @bottom-left { content: "<footer>" } }` to the document after `styles.css`. Style the margin boxes (font, size, colour) in `styles.css` and give `@bottom-left` a placeholder `content: ""`; the builder fills in the text.

### Rights

No company or university logos. Artwork comes from the source project. Fonts are SIL Open Font License or Apache 2.0.
