"use client";

import { useMemo } from "react";
import { buildDocument } from "./lib/assemble.ts";
import { defaultBrief } from "./lib/brief.ts";
import { getTemplate } from "./lib/registry.ts";
import { SlideFrame } from "./SlideFrame";
import { absoluteTemplateUrl, useSources } from "./sources";

export function CoverThumb({ id, className }: { id: string; className?: string }) {
  const t = getTemplate(id);
  const { sources, error } = useSources(id);

  const doc = useMemo(() => {
    if (!sources || !t) return "";
    try {
      return buildDocument(defaultBrief(id), sources, {
        preview: true,
        only: t.kind === "deck" ? 0 : "cover",
        baseUrl: absoluteTemplateUrl(id),
      });
    } catch {
      return "";
    }
  }, [sources, t, id]);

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
