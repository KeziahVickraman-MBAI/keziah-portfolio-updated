# Working rules for this deck

This folder is a slide deck in plain HTML and CSS. There is no build step: open `index.html` in a browser.

## Files

- `index.html`: every slide, in order. Each slide is a `<section class="slide …">`.
- `styles.css`: the design system. Colours and fonts are CSS variables in the `:root` block at the top.
- `deck.js`: navigation (arrow keys, full screen with F, slide number in the URL). Do not change it unless asked.
- `brief.json`: what the deck is about, who it is for, and the outline. Read it first.
- `KICKOFF.md`: the task as the user wrote it.
- `fonts/`, `art/`, `assets/`: fonts, the template's artwork, and images the user uploaded.

## Rules

1. Every slide is exactly 1280 × 720 px. Nothing may overflow or be cut off. Check every slide you change.
2. Every content slide has an action title: a full sentence that states the claim of the slide, not a topic label.
3. Every number comes from a source the user gave you. Never invent a statistic, a quote, a source or a reference. If a claim cannot be supported, flag it to the user instead of writing it.
4. Use the classes and variables already in `styles.css`. When you need a new component, add it to `styles.css` using the same variables. Do not add inline colours or new fonts.
5. To add a slide, copy an existing slide of the same layout and change its content. Keep the section number, section label, footer and page number pattern. Renumber pages and the agenda when you add or remove slides.
6. Anything interactive must also read correctly as a static page, because the deck is printed to PDF.
7. Do not add third-party logos, photos or icons unless the user supplies them.
8. Keep text contrast at 4.5:1 or more.

## PDF

Open `index.html` in Chrome or Edge, press Ctrl or Cmd + P, choose "Save as PDF", and set margins to none. The print styles give one 1280 × 720 page per slide.

## Deploy

The folder is a static site. From inside it: `npx vercel --prod`.
