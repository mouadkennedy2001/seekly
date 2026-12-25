import { cache } from "../cache";
import type { SearchCategory, SearchResult } from "../types";

interface InstanceInfo {
  url: string;
  success: number;
  median: number;
}

const CURATED_INSTANCES: InstanceInfo[] = [
  { url: "https://searx.ononoki.org", success: 100, median: 1 },
  { url: "https://search.jeremyh.xyz", success: 100, median: 2 },
  { url: "https://searx.oloke.xyz", success: 100, median: 1 },
  { url: "https://search.rhscz.eu", success: 100, median: 1 },
  { url: "https://priv.au", success: 90, median: 3 },
  { url: "https://searx.be", success: 80, median: 3 },
];

const INSTANCES_CACHE_KEY = "seekly:searxng:instances";
const USER_AGENT = "Seekly/1.0 (https://seekly.app; open-source search)";

async function getInstances(): Promise<InstanceInfo[]> {
  const cached = await cache.get<InstanceInfo[]>(INSTANCES_CACHE_KEY);
  if (cached && cached.length > 0) return cached;

  try {
    const res = await fetch("https://searx.space/data/instances.json", {
      headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
      signal: AbortSignal.timeout(6000),
      next: { revalidate: 21600 },
    });
    if (res.ok) {
      const data = (await res.json()) as {
        instances?: Record<
          string,
          {
            network_type?: string;
            timing?: {
              search?: {
                success_percentage?: number;
                all?: { median?: number };
              };
            };
          }
        >;
      };
      const list: InstanceInfo[] = [];
      for (const [url, info] of Object.entries(data.instances ?? {})) {
        if (info.network_type === "tor" || url.endsWith(".onion") || !url.startsWith("https://")) continue;
        const success = info.timing?.search?.success_percentage ?? 0;
        const median = info.timing?.search?.all?.median ?? 99;
        if (success < 50) continue;
        list.push({ url: url.replace(/\/$/, ""), success, median });
      }
      list.sort((a, b) => b.success - a.success || a.median - b.median);
      const combined = [...list.slice(0, 12), ...CURATED_INSTANCES];
      const unique = Array.from(new Map(combined.map((i) => [i.url, i])).values());
      if (unique.length > 0) {
        await cache.set(INSTANCES_CACHE_KEY, unique, 6 * 3600);
        return unique;
      }
    }
  } catch {
    // use curated fallback
  }
  return CURATED_INSTANCES;
}

interface SearXResult {
  title?: string;
  url?: string;
  content?: string;
  snippet?: string;
  img_src?: string;
  thumbnail?: string;
  publishedDate?: string;
  publisher?: string;
  source?: string;
  engines?: string[];
}

interface SearXResponse {
  results?: SearXResult[];
}

function mapCategory(category: SearchCategory): string {
  switch (category) {
    case "images":
      return "images";
    case "news":
      return "news";
    case "videos":
      return "videos";
    default:
      return "general";
  }
}

function normalize(item: SearXResult, category: SearchCategory): SearchResult | null {
  if (!item.url) return null;
  const title = item.title?.trim();
  if (!title) return null;
  const source = item.publisher || item.source || item.engines?.[0];

  if (category === "images") {
    const imageUrl = item.img_src || item.url;
    return {
      type: "image",
      title,
      url: item.url,
      thumbnail: item.thumbnail || imageUrl,
      sourceUrl: item.url,
      source,
    };
  }
  if (category === "news") {
    return {
      type: "news",
      title,
      url: item.url,
      snippet: item.content || item.snippet || "",
      source,
      date: item.publishedDate,
      thumbnail: item.thumbnail || item.img_src,
    };
  }
  if (category === "videos") {
    return {
      type: "video",
      title,
      url: item.url,
      thumbnail: item.thumbnail || item.img_src,
      source,
      date: item.publishedDate,
      snippet: item.content || item.snippet || "",
    };
  }
  return {
    type: "web",
    title,
    url: item.url,
    snippet: item.content || item.snippet || "",
    source,
    date: item.publishedDate,
  };
}

export async function searchSearXNG(
  query: string,
  category: SearchCategory,
  page: number,
  lang: string,
  limit = 10
): Promise<{ results: SearchResult[]; provider: string } | null> {
  const instances = (await getInstances()).slice(0, 7);
  const categoryParam = mapCategory(category);
  const language = lang === "ar" ? "ar" : "en";

  const probes = instances.slice(0, 6).map(async (instance) => {
    const url = new URL(`${instance.url}/search`);
    url.searchParams.set("q", query);
    url.searchParams.set("format", "json");
    url.searchParams.set("categories", categoryParam);
    url.searchParams.set("pageno", String(page));
    url.searchParams.set("language", language);
    url.searchParams.set("safesearch", "1");

    const res = await fetch(url.toString(), {
      headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
      signal: AbortSignal.timeout(3500),
    });
    if (!res.ok) throw new Error("bad status");
    if (!(res.headers.get("content-type") || "").includes("json")) throw new Error("not json");
    const data = (await res.json()) as SearXResponse;
    if (!Array.isArray(data.results)) throw new Error("no results array");
    const results = data.results
      .map((r) => normalize(r, category))
      .filter((r): r is SearchResult => r !== null)
      .slice(0, limit);
    if (results.length === 0) throw new Error("empty");
    return { results, provider: `SearXNG (${new URL(instance.url).hostname})` };
  });

  try {
    return await Promise.any(probes);
  } catch {
    return null;
  }
}
