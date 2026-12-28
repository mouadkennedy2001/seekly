import { cache } from "../cache.js";
import { safeExternalUrl, safeFetchUrl } from "../urlSafety.js";
import { fetchSafeJson } from "./http.js";
import type { SearchCategory, SearchResult } from "./engine-types.js";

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

  const data = await fetchSafeJson<{
    instances?: Record<
      string,
      {
        network_type?: string;
        timing?: { search?: { success_percentage?: number; all?: { median?: number } } };
      }
    >;
  }>("https://searx.space/data/instances.json", { timeoutMs: 6000 });

  if (data?.instances) {
    const list: InstanceInfo[] = [];
    for (const [rawUrl, info] of Object.entries(data.instances)) {
      // Never trust remote instance URLs without validating them against SSRF rules.
      const safeUrl = safeFetchUrl(rawUrl.replace(/\/+$/, ""));
      if (!safeUrl || new URL(safeUrl).pathname !== "/") continue;
      if (info.network_type === "tor" || safeUrl.endsWith(".onion")) continue;
      const success = info.timing?.search?.success_percentage ?? 0;
      const median = info.timing?.search?.all?.median ?? 99;
      if (success < 50) continue;
      list.push({ url: safeUrl.replace(/\/+$/, ""), success, median });
    }
    list.sort((a, b) => b.success - a.success || a.median - b.median);
    const combined = [...list.slice(0, 12), ...CURATED_INSTANCES];
    const unique = Array.from(new Map(combined.map((i) => [i.url, i])).values());
    if (unique.length > 0) {
      await cache.set(INSTANCES_CACHE_KEY, unique, 6 * 3600);
      return unique;
    }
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
    case "news":
    case "videos":
      return category;
    default:
      return "general";
  }
}

function normalize(item: SearXResult, category: SearchCategory): SearchResult | null {
  const url = safeExternalUrl(item.url);
  const title = item.title?.trim().slice(0, 300);
  if (!url || !title) return null;
  const source = (item.publisher || item.source || item.engines?.[0])?.slice(0, 120);
  const thumb = safeExternalUrl(item.thumbnail || item.img_src);

  if (category === "images") {
    const imageUrl = safeExternalUrl(item.img_src) || url;
    return {
      type: "image",
      title,
      url: imageUrl,
      thumbnail: thumb || imageUrl,
      sourceUrl: url,
      source,
    };
  }
  if (category === "news") {
    return {
      type: "news",
      title,
      url,
      snippet: (item.content || item.snippet || "").slice(0, 600),
      source,
      date: item.publishedDate,
      thumbnail: thumb || undefined,
    };
  }
  if (category === "videos") {
    return {
      type: "video",
      title,
      url,
      thumbnail: thumb || undefined,
      source,
      date: item.publishedDate,
      snippet: (item.content || item.snippet || "").slice(0, 400),
    };
  }
  return {
    type: "web",
    title,
    url,
    snippet: (item.content || item.snippet || "").slice(0, 600),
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

    const data = await fetchSafeJson<SearXResponse>(url.toString(), {
      timeoutMs: 3500,
      headers: { "User-Agent": USER_AGENT },
    });
    if (!Array.isArray(data?.results)) throw new Error("no results array");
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
