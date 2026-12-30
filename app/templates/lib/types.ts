export type TemplateKind = "deck" | "report";

export interface LayoutOption {
  id: string; // matches partials/<id>.html and thumbs/<id>.svg
  label: string; // shown under the thumbnail in the picker
}

export interface TemplateEntry {
  id: string; // folder name under public/template-src
  name: string; // placeholder name, e.g. "Tidepool"
  kind: TemplateKind;
  basedOn: string; // the source project, in words
  liveUrl?: string; // finished example, decks only
  description: string; // one factual sentence
  layouts: LayoutOption[]; // deck layouts or report blocks, first is the default
  defaultAccent: string; // must equal --accent in styles.css
  ink: string; // dark text colour used when the accent needs dark text
  // Every file in the template folder that is needed to render it or goes in the zip,
  // relative to the folder. A test checks this list against the folder.
  files: string[];
}
