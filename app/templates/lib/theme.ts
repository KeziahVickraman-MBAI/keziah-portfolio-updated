// Maps a studio palette onto each deck's own CSS variables. Every colour in those
// stylesheets comes from its :root block, so overriding these restyles the whole deck.
import { deepen, shade, type Palette } from "./palette.ts";
import { inkFor } from "./brief.ts";

type Mapper = (p: Palette) => Record<string, string>;

const MAPPERS: Record<string, Mapper> = {
  "ember-deck": (p) => ({
    "--bg": p.paper,
    "--ink": p.ink,
    "--muted": p.muted,
    "--line": p.line,
    "--edge": shade(p.line, 0.84),
    "--accent-3": shade(p.tertiary, 0.9, 0.45),
    "--cream": p.surface,
    "--gold": p.tertiary,
    "--gold-2": shade(p.tertiary, 0.62),
    "--gold-3": shade(p.tertiary, 0.9, 0.6),
    "--blush": shade(p.secondary, 0.78, 0.8),
    "--ill-bar": p.muted,
    "--ill-shadow": p.line,
    "--page": shade(p.paper, 0.92),
  }),
  "teahouse-deck": (p) => {
    const navy = deepen(p.secondary, p.paper, 7);
    return {
      "--bg": p.paper,
      "--bg-cover": p.paper,
      "--ink": navy,
      "--ink-cover": p.ink,
      "--text": p.ink,
      "--text-2": deepen(p.muted, p.paper, 7),
      "--muted": p.muted,
      "--line": p.line,
      "--line-2": shade(p.line, 0.82),
      "--accent-2": navy,
      "--accent-3": p.tertiary,
      "--kicker": deepen(p.secondary, p.paper, 4.5),
      "--cream": p.surface,
      "--cream-2": p.paper,
      "--stage": shade(p.line, 0.9),
      "--gold-ink": deepen(p.tertiary, p.surface, 4.5),
      "--cup-cream": shade(p.tertiary, 0.9, 0.5),
      "--cup-green": shade(p.secondary, 0.8, 0.5),
      "--cup-pink": shade(p.primary, 0.85, 0.5),
    };
  },
  "tidepool-deck": (p) => ({
    "--bg": p.paper,
    "--bg-cover": p.paper,
    "--ink": p.ink,
    "--ink-cover": p.ink,
    "--muted": p.muted,
    "--line": p.line,
    "--accent-2": deepen(p.secondary, p.paper, 4.5),
    "--accent-3": p.tertiary,
    "--cream": p.surface,
    "--belly": shade(p.tertiary, 0.95, 0.4),
    "--water": shade(p.secondary, 0.93, 0.4),
    "--aqua": shade(p.secondary, 0.85, 0.6),
    "--aqua-d": shade(p.secondary, 0.6),
    "--sea": shade(p.secondary, 0.82, 0.7),
    "--sea-d": deepen(p.secondary, p.paper, 4.5),
    "--lav": shade(p.tertiary, 0.85, 0.6),
    "--lav-d": shade(p.tertiary, 0.55),
    "--gold": p.tertiary,
  }),
  "brand-deck": (p) => ({
    "--bg": p.paper,
    "--ink": p.ink,
    "--muted": p.muted,
    "--line": p.line,
    "--surface": p.surface,
    "--accent-text": deepen(p.primary, p.paper, 4.5),
    "--c2": p.secondary,
    "--c2-text": deepen(p.secondary, p.paper, 4.5),
    "--c3": p.tertiary,
    "--tint": shade(p.primary, 0.95, 0.25),
    "--stage": shade(p.line, 0.9),
    "--cover-bg": p.paper,
    "--cover-ink": p.ink,
    "--cover-muted": p.muted,
    "--cover-eyebrow": deepen(p.primary, p.paper, 4.5),
    "--shape-1": p.primary,
    "--shape-2": p.tertiary,
    "--shape-3": p.secondary,
  }),
};

// Each look is a whole design for the brand deck and its report, a spin-off of one of my earlier styles.
export type Look = "clean" | "bold" | "editorial";
// report: what the same look means for the report, each one a spin-off of one of my report styles.
export const LOOKS: { id: Look; name: string; note: string; report: string }[] = [
  { id: "clean", name: "Clean", note: "After my Ember deck: cover in the brand colour, light serif titles, split dividers", report: "After my Notebook report: dark cover with the key figures, ruled contents, boxed tables" },
  { id: "bold", name: "Bold", note: "After my Tidepool deck: outlined cards with solid shadows, a wave band, handwritten notes", report: "After my Tidepool report: outlined cards with solid shadows, pill tags, handwritten notes" },
  { id: "editorial", name: "Editorial", note: "After my Teahouse deck: centred spaced capitals, fine rules, cream panels", report: "After my Teahouse report: centred serif cover, spaced capitals, fine rules" },
];

// Decks a studio template can be based on.
export const THEMEABLE = Object.keys(MAPPERS);



export interface Theme {
  css: string; // :root{…} overrides, placed before the brand colour
  accent: string; // default accent when the brief has none
  ink: string; // dark text used when the accent needs dark text
  look?: Look; // set as data-look on the document; the brand deck and report style themselves by it
}

export function themeVars(base: string, p: Palette, look: Look = "clean"): Record<string, string> {
  // A look is a whole design, chosen in the stylesheet by data-look, so the variables are the same for all three.
  void look;
  if (base === "brand-report") return MAPPERS["brand-deck"](p);
  const m = MAPPERS[base];
  return m ? m(p) : {};
}

export function buildTheme(base: string, p: Palette, look: Look = "clean"): Theme {
  const vars = themeVars(base, p, look);
  const css = `:root{${Object.entries(vars)
    .map(([k, v]) => `${k}:${v};`)
    .join("")}}`;
  return { css, accent: p.primary, ink: p.ink, ...(base === "brand-deck" || base === "brand-report" ? { look } : {}) };
}

export function themeAccentInk(t: Theme): string {
  return inkFor(t.accent, t.ink);
}
