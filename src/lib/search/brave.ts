import type { SearchCategory, SearchResult } from "../types";

const BASE = "https://api.search.brave.com/res/v1";
const USER_AGENT = "Seekly/1.0";

function braveHeaders(): HeadersInit | null {
  const key = process.env.BRAVE_SEARCH_API_KEY;
  if (!key) return null;
  return {
    Accept: "application/json",
    "Accept-Encoding": "gzip",
    "X-Subscription-Token": key,
    "User-Agent": USER_AGENT,
  };
}

function endpoint(category: SearchCategory): string {
  switch (category) {
    case "images":
      return `${BASE}/images/search`;
    case "news":
      return `${BASE}/news/search`;
    case "videos":
      return `${BASE}/videos/search`;
    default:
      return `${BASE}/web/search`;
  }
}

interface BraveItem {
  title?: string;
  url?: string;
  description?: string;
  thumbnail?: string;
  properties?: { url?: string; thumbnail?: string; duration?: string; date?: string };
  meta_url?: { hostname?: string; favicon?: string };
  age?: string;
  page_age?: string;
  source?: string;
  license?: string;
}

export async function searchBrave(
  query: string,
  category: SearchCategory,
  page: number,
  lang: string,
  limit = 10
): Promise<{ results: SearchResult[]; provider: string } | null> {
  const headers = braveHeaders();
  if (!headers) return null;

  const url = new URL(endpoint(category));
  url.searchParams.set("q", query);
  url.searchParams.set("count", String(limit));
  url.searchParams.set("search_lang", lang === "ar" ? "ar" : "en");
  url.searchParams.set("safesearch", "moderate");
  if (page > 1) url.searchParams.set("offset", String((page - 1) * limit));
  if (category === "images") {
    url.searchParams.set("qft", "+filterui:imagesize-medium");
  }

  try {
    const res = await fetch(url.toString(), {
      headers,
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as Record<string, { results?: BraveItem[] }>;
    const raw = data.web?.results || data.images?.results || data.news?.results || data.videos?.results || [];

    const results: SearchResult[] = [];
    for (const item of raw) {
      if (!item.url || !item.title) continue;
      const source = item.meta_url?.hostname || item.source;
      const date = item.age || item.page_age || item.properties?.date;

      if (category === "images") {
        results.push({
          type: "image",
          title: item.title,
          url: item.url,
          thumbnail: item.thumbnail || item.properties?.thumbnail || item.url,
          sourceUrl: item.properties?.url || item.url,
          source,
          license: item.license,
        });
      } else if (category === "news") {
        results.push({
          type: "news",
          title: item.title,
          url: item.url,
          snippet: item.description || "",
          source,
          date,
          thumbnail: item.thumbnail || item.properties?.thumbnail,
        });
      } else if (category === "videos") {
        results.push({
          type: "video",
          title: item.title,
          url: item.url,
          thumbnail: item.thumbnail || item.properties?.thumbnail,
          duration: item.properties?.duration,
          source,
          date,
          snippet: item.description,
        });
      } else {
        results.push({
          type: "web",
          title: item.title,
          url: item.url,
          snippet: item.description || "",
          source,
          date,
          favicon: item.meta_url?.favicon,
        });
      }
    }
    return results.length > 0 ? { results, provider: "Brave Search API" } : null;
  } catch {
    return null;
  }
}

export async function braveSuggest(query: string, lang: string): Promise<string[] | null> {
  const headers = braveHeaders();
  if (!headers) return null;
  try {
    const url = new URL(`${BASE}/suggest/search`);
    url.searchParams.set("q", query);
    url.searchParams.set("count", "8");
    url.searchParams.set("search_lang", lang === "ar" ? "ar" : "en");
    const res = await fetch(url.toString(), { headers, signal: AbortSignal.timeout(4000) });
    if (!res.ok) return null;
    const data = (await res.json()) as { results?: string[] };
    const list = (data.results ?? []).filter((s) => typeof s === "string" && s.trim().length > 0);
    return list.length > 0 ? list : null;
  } catch {
    return null;
  }
}
