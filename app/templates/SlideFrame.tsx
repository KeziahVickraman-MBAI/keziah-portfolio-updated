"use client";

import { useEffect, useRef, useState } from "react";

interface Props {
  doc: string;
  title: string;
  naturalWidth: number; // 1280 for a slide, 794 for an A4 report column
  naturalHeight?: number; // fixed height; omit to measure the document after it loads
  crop?: number; // show only this fraction of the height (0–1)
  className?: string;
  onMeasure?: (info: { height: number; doc: Document }) => void;
}

// A script-free, scaled iframe that shows one template document.
// sandbox="allow-same-origin" (without allow-scripts) blocks every script but keeps
// the document on this origin, so the template's font files are allowed to load.
export function SlideFrame({ doc, title, naturalWidth, naturalHeight, crop = 1, className, onMeasure }: Props) {
  const wrap = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const [width, setWidth] = useState(0);
  const [measured, setMeasured] = useState(naturalHeight ?? 0);

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const measure = () => {
    const d = frame.current?.contentDocument;
    if (!d) return;
    const run = () => {
      const h = naturalHeight ?? d.documentElement.scrollHeight;
      if (!naturalHeight) setMeasured(h);
      onMeasure?.({ height: h, doc: d });
    };
    run();
    d.fonts?.ready.then(run).catch(() => {});
  };

  const height = naturalHeight ?? measured;
  const scale = width ? width / naturalWidth : 0;

  return (
    <div
      ref={wrap}
      className={className}
      style={{ position: "relative", overflow: "hidden", height: height * scale * crop || undefined }}
    >
      <iframe
        ref={frame}
        title={title}
        srcDoc={doc}
        sandbox="allow-same-origin"
        onLoad={measure}
        tabIndex={-1}
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: naturalWidth,
          height: height || 720,
          border: 0,
          transform: `scale(${scale})`,
          transformOrigin: "top left",
          pointerEvents: "none",
          visibility: scale ? "visible" : "hidden",
          background: "transparent",
        }}
      />
    </div>
  );
}
