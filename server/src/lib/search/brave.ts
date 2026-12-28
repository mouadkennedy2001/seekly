import { config } from "../../config.js";
import { safeExternalUrl } from "../urlSafety.js";
import { fetchSafeJson } from "./http.js";
import type { SearchCategory, SearchResult } from "./engine-types.js";

const BASE = "https://api.search.brave.com/res/v1";
const USER_AGENT = "Seekly/1.0";

function braveHeaders(): Record<string, string> | null {
  if (!config.braveApiKey) return null;
  return {
    Accept: "application/json",
    "X-Subscription-Token": config.braveApiKey,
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
  if (category === "images") url.searchParams.set("qft", "+filterui:imagesize-medium");

  const data = await fetchSafeJson<Record<string, { results?: BraveItem[] }>>(url.toString(), {
    timeoutMs: 8000,
    headers,
  });
  if (!data) return null;
  const raw = data.web?.results || data.images?.results || data.news?.results || data.videos?.results || [];

  const results: SearchResult[] = [];
  for (const item of raw.slice(0, limit)) {
    const safeUrl = safeExternalUrl(item.url);
    if (!safeUrl || !item.title) continue;
    const source = item.meta_url?.hostname || item.source;
    const date = item.age || item.page_age || item.properties?.date;
    const thumb = safeExternalUrl(item.thumbnail || item.properties?.thumbnail);

    if (category === "images") {
      results.push({
        type: "image",
        title: item.title.slice(0, 300),
        url: safeUrl,
        thumbnail: thumb || safeUrl,
        sourceUrl: safeExternalUrl(item.properties?.url) || safeUrl,
        source,
        license: item.license,
      });
    } else if (category === "news") {
      results.push({
        type: "news",
        title: item.title.slice(0, 300),
        url: safeUrl,
        snippet: (item.description || "").slice(0, 600),
        source,
        date,
        thumbnail: thumb || undefined,
      });
    } else if (category === "videos") {
      results.push({
        type: "video",
        title: item.title.slice(0, 300),
        url: safeUrl,
        thumbnail: thumb || undefined,
        duration: item.properties?.duration,
        source,
        date,
        snippet: item.description?.slice(0, 400),
      });
    } else {
      results.push({
        type: "web",
        title: item.title.slice(0, 300),
        url: safeUrl,
        snippet: (item.description || "").slice(0, 600),
        source,
        date,
        favicon: safeExternalUrl(item.meta_url?.favicon) || undefined,
      });
    }
  }
  return results.length > 0 ? { results, provider: "Brave Search API" } : null;
}

export async function braveSuggest(query: string, lang: string): Promise<string[] | null> {
  const headers = braveHeaders();
  if (!headers) return null;
  const url = new URL(`${BASE}/suggest/search`);
  url.searchParams.set("q", query);
  url.searchParams.set("count", "8");
  url.searchParams.set("search_lang", lang === "ar" ? "ar" : "en");
  const data = await fetchSafeJson<{ results?: string[] }>(url.toString(), {
    timeoutMs: 4000,
    headers,
  });
  const list = (data?.results ?? [])
    .filter((s): s is string => typeof s === "string" && s.trim().length > 0)
    .map((s) => s.slice(0, 120))
    .slice(0, 8);
  return list.length > 0 ? list : null;
}
