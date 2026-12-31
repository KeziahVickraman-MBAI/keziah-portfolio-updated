"use client";

import { useMemo } from "react";
import { buildDocument } from "./lib/assemble.ts";
import { defaultBrief, type Brief } from "./lib/brief.ts";
import { getTemplate } from "./lib/registry.ts";
import type { Theme } from "./lib/theme.ts";
import { SlideFrame } from "./SlideFrame";
import { absoluteTemplateUrl, useSources } from "./sources";

interface Props {
  id: string;
  className?: string;
  brief?: Brief; // defaults to the template's example
  logo?: string | null; // data: or blob: URL
  cover?: string | null; // the cover picture, when the template has one
  theme?: Theme | null; // a studio palette
}

export function CoverThumb({ id, className, brief, logo, cover, theme }: Props) {
  const t = getTemplate(id);
  const { sources, error } = useSources(id);

  const doc = useMemo(() => {
    if (!sources || !t) return "";
    try {
      return buildDocument(brief ?? defaultBrief(id), sources, {
        preview: true,
        only: t.kind === "deck" ? 0 : "cover",
        baseUrl: absoluteTemplateUrl(id),
        images: logo || cover ? { logo: logo ?? null, coverImage: cover ?? null } : undefined,
        theme,
      });
    } catch {
      return "";
    }
  }, [sources, t, id, brief, logo, cover, theme]);

  if (!t) return null;
  const isDeck = t.kind === "deck";
  return (
    <div className={className} aria-hidden="true">
      {doc ? (
        <SlideFrame
          doc={doc}
          title=""
          naturalWidth={isDeck ? 1280 : 794}
          naturalHeight={isDeck ? 720 : 1123}
          crop={isDeck ? 1 : 0.6}
        />
      ) : (
        <div style={{ aspectRatio: isDeck ? "16 / 9" : "794 / 674" }} data-state={error ? "error" : "loading"} />
      )}
    </div>
  );
}
