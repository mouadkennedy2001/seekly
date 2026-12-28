import { cache } from "../cache.js";
import type { SearchCategory, SearchResult, SuggestResponse } from "./engine-types.js";
import type { InstantAnswer } from "./engine-types.js";
import type { SearchResponse } from "./engine-types.js";
import { braveSuggest, searchBrave } from "./brave.js";
import {
  duckDuckGoAnswer,
  duckDuckGoRelated,
  searchArchiveVideos,
  searchCommons,
  searchGDELT,
  searchGoogleNewsRSS,
  searchOpenverse,
  searchVideoFallback,
  searchWikipedia,
  wikipediaSuggest,
} from "./keyless.js";
import { searchSearXNG } from "./searxng.js";

function dedupe<T extends SearchResult>(items: T[]): T[] {
  const seen = new Set<string>();
  return items.filter((item) => {
    const key = item.url.toLowerCase().replace(/\/+$/, "");
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

async function keylessFallback(
  query: string,
  category: SearchCategory,
  page: number,
  lang: string
): Promise<{ results: SearchResult[]; provider: string }> {
  switch (category) {
    case "images": {
      const [openverse, commons] = await Promise.all([
        searchOpenverse(query, page),
        searchCommons(query, "images"),
      ]);
      return {
        results: dedupe([...openverse, ...commons] as SearchResult[]),
        provider: "Openverse + Wikimedia Commons",
      };
    }
    case "news": {
      const [rss, gdelt] = await Promise.all([
        searchGoogleNewsRSS(query, lang),
        searchGDELT(query, lang),
      ]);
      return {
        results: dedupe([...rss, ...gdelt] as SearchResult[]),
        provider: "Google News RSS + GDELT",
      };
    }
    case "videos": {
      const [archive, commons, ddg] = await Promise.all([
        searchArchiveVideos(query, page),
        searchCommons(query, "videos"),
        searchVideoFallback(query),
      ]);
      return {
        results: dedupe([...archive, ...commons, ...ddg] as SearchResult[]),
        provider: "Internet Archive + Wikimedia Commons",
      };
    }
    default: {
      const [wiki, related] = await Promise.all([
        searchWikipedia(query, lang, 10 + (page - 1) * 5),
        page === 1 ? duckDuckGoRelated(query) : Promise.resolve([]),
      ]);
      return {
        results: dedupe([...wiki, ...related] as SearchResult[]),
        provider: "Wikipedia + DuckDuckGo",
      };
    }
  }
}

export async function runSearch(params: {
  query: string;
  category: SearchCategory;
  page: number;
  lang: string;
}): Promise<{ response: SearchResponse; instantAnswer?: InstantAnswer | null }> {
  const start = Date.now();
  const query = params.query;
  const category = params.category;
  const page = params.page;
  const lang = params.lang === "ar" ? "ar" : "en";

  // Cache keys contain only public search parameters — never user identifiers or history.
  const cacheKey = `seekly:search:v2:${lang}:${category}:${page}:${query.toLowerCase()}`;
  const cached = await cache.get<{ response: SearchResponse; instantAnswer?: InstantAnswer | null }>(cacheKey);
  if (cached) {
    return {
      response: { ...cached.response, cached: true, tookMs: Date.now() - start },
      instantAnswer: cached.instantAnswer,
    };
  }

  let results: SearchResult[] = [];
  let provider = "none";
  let notice: string | undefined;

  const brave = await searchBrave(query, category, page, lang);
  if (brave) {
    results = brave.results;
    provider = brave.provider;
  }

  if (results.length === 0) {
    const searx = await searchSearXNG(query, category, page, lang);
    if (searx) {
      results = searx.results;
      provider = searx.provider;
    }
  }

  if (results.length === 0) {
    const fallback = await keylessFallback(query, category, page, lang);
    results = fallback.results;
    provider = fallback.provider;
    notice = "partial_index";
  }

  results = dedupe(results);

  let instantAnswer: InstantAnswer | null = null;
  if (category === "web" && page === 1) {
    instantAnswer = await duckDuckGoAnswer(query);
  }

  const response: SearchResponse = {
    query,
    category,
    page,
    results,
    provider,
    cached: false,
    tookMs: Date.now() - start,
    notice,
  };
  const payload = { response, instantAnswer };
  await cache.set(cacheKey, payload, 600);
  return payload;
}

/**
 * Provider-only suggestions. Local search history is merged on the client so
 * private queries are never transmitted to the server or shared via cache.
 */
export async function getSuggestions(params: { query: string; lang: string }): Promise<SuggestResponse> {
  const query = params.query;
  const lang = params.lang === "ar" ? "ar" : "en";
  if (!query) return { query, suggestions: [], cached: false };

  const cacheKey = `seekly:suggest:v2:${lang}:${query.toLowerCase()}`;
  const cached = await cache.get<string[]>(cacheKey);
  if (cached) return { query, suggestions: cached, cached: true };

  const [brave, wiki] = await Promise.all([
    braveSuggest(query, lang),
    wikipediaSuggest(query, lang),
  ]);
  const suggestions = Array.from(new Set([...(brave ?? []), ...wiki]))
    .filter((s) => s.toLowerCase() !== query.toLowerCase())
    .slice(0, 8);

  await cache.set(cacheKey, suggestions, 300);
  return { query, suggestions, cached: false };
}
