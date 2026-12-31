// All templates, in the order the index page shows them.
// To add a template: create public/template-src/<id>/, add an entry file in
// ./templates/, and list it here. See public/template-src/TEMPLATES.md.
import type { TemplateEntry } from "./types.ts";
import { emberDeck } from "./templates/ember-deck.ts";
import { teahouseDeck } from "./templates/teahouse-deck.ts";
import { tidepoolDeck } from "./templates/tidepool-deck.ts";
import { brandDeck } from "./templates/brand-deck.ts";
import { brandReport } from "./templates/brand-report.ts";
import { notebookReport } from "./templates/notebook-report.ts";
import { teahouseReport } from "./templates/teahouse-report.ts";
import { tidepoolReport } from "./templates/tidepool-report.ts";

export const TEMPLATES: TemplateEntry[] = [
  emberDeck,
  teahouseDeck,
  tidepoolDeck,
  brandDeck,
  notebookReport,
  teahouseReport,
  tidepoolReport,
  brandReport,
];

export function getTemplate(id: string): TemplateEntry | undefined {
  return TEMPLATES.find((t) => t.id === id);
}

export const TEMPLATE_ROOT = "/template-src";
