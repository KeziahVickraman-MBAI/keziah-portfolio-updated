// Wikipedia search, called from the browser (the API allows cross-origin requests).
export interface WikiHit {
  title: string;
  description: string;
  excerpt: string;
  url: string;
  thumb: string;
}

export function stripTags(s: string): string {
  return s
    .replace(/<[^>]*>/g, "")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
}

export async function searchWikipedia(q: string, signal?: AbortSignal): Promise<WikiHit[]> {
  const res = await fetch(
    `https://en.wikipedia.org/w/rest.php/v1/search/page?q=${encodeURIComponent(q)}&limit=6`,
    { signal }
  );
  if (!res.ok) throw new Error(String(res.status));
  const data = (await res.json()) as {
    pages: { key: string; title: string; description?: string | null; excerpt?: string; thumbnail?: { url?: string } | null }[];
  };
  return data.pages.map((p) => ({
    title: p.title,
    description: p.description ?? "",
    excerpt: stripTags(p.excerpt ?? ""),
    url: `https://en.wikipedia.org/wiki/${encodeURIComponent(p.key)}`,
    thumb: p.thumbnail?.url ? (p.thumbnail.url.startsWith("//") ? `https:${p.thumbnail.url}` : p.thumbnail.url) : "",
  }));
}

export async function wikipediaSummary(title: string, signal?: AbortSignal): Promise<string> {
  const res = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/ /g, "_"))}`, {
    signal,
  });
  if (!res.ok) return "";
  const data = (await res.json()) as { extract?: string };
  return data.extract ?? "";
}
