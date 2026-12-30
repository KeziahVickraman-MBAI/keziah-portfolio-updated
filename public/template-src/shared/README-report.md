# Report

A report in plain HTML and CSS, made from a template on Keziah Vickraman's portfolio and laid out for A4 when printed. It holds your outline with placeholder content, ready to be finished in Claude Code.

## Open it

Double-click `index.html`, or serve the folder (`npx serve .`) and open the address it prints.

## Finish it with Claude Code

Open this folder in Claude Code and paste the prompt in `KICKOFF.md`. `CLAUDE.md` holds the rules it follows.

## Change it yourself

- Add a section or block: copy an existing one in `index.html` and edit the text. Update the contents page to match.
- Change colours or fonts: edit the variables in the `:root` block at the top of `styles.css`.
- Replace images: put files in `assets/` and point the `src` at them.

## Make the PDF

Open `index.html` in Chrome or Edge, print (Ctrl or Cmd + P), choose "Save as PDF" and keep margins on "Default". Page numbers in the footer appear in Chrome and Edge.

## Put it online

`npx vercel --prod` from this folder. No configuration is needed.
