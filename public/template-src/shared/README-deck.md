# Deck

A slide deck in plain HTML and CSS, made from a template on Keziah Vickraman's portfolio. The slides hold your outline with placeholder content, ready to be finished in Claude Code.

## Open it

Double-click `index.html`, or serve the folder (`npx serve .`) and open the address it prints. Use the arrow keys to move between slides and F for full screen.

## Finish it with Claude Code

Open this folder in Claude Code and paste the prompt in `KICKOFF.md`. `CLAUDE.md` holds the rules it follows.

## Change it yourself

- Add a slide: copy a `<section class="slide …">` block in `index.html` and edit the text.
- Change colours or fonts: edit the variables in the `:root` block at the top of `styles.css`.
- Replace images: put files in `assets/` and point the `src` at them.

## Make the PDF

Open `index.html` in Chrome or Edge, print (Ctrl or Cmd + P), choose "Save as PDF" and set margins to none.

## Put it online

`npx vercel --prod` from this folder. No configuration is needed.
