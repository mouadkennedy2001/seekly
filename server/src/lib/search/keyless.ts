import { safeExternalUrl } from "../urlSafety.js";
import { fetchSafeJson, fetchSafeTextBody, stripHtml, UA } from "./http.js";
import type { SearchResult } from "./engine-types.js";

/** Wikipedia MediaWiki search — reliable keyless web/encyclopedia results. */
export async function searchWikipedia(
  query: string,
  lang: string,
  limit = 10
): Promise<SearchResult[]> {
  const edition = lang === "ar" ? "ar" : "en";
  const url = new URL(`https://${edition}.wikipedia.org/w/api.php`);
  url.searchParams.set("action", "query");
  url.searchParams.set("list", "search");
  url.searchParams.set("srsearch", query);
  url.searchParams.set("srlimit", String(limit));
  url.searchParams.set("format", "json");

  const data = await fetchSafeJson<{
    query?: { search?: Array<{ title: string; snippet: string; pageid: number; timestamp?: string }> };
  }>(url.toString(), { timeoutMs: 6000, headers: { "User-Agent": UA } });

  return (data?.query?.search ?? []).map((item) => ({
    type: "web" as const,
    title: stripHtml(item.title).slice(0, 300),
    url: `https://${edition}.wikipedia.org/?curid=${item.pageid}`,
    snippet: stripHtml(item.snippet).slice(0, 600),
    source: `Wikipedia (${edition.toUpperCase()})`,
    date: item.timestamp,
  }));
}

export async function wikipediaSuggest(query: string, lang: string): Promise<string[]> {
  const edition = lang === "ar" ? "ar" : "en";
  const url = new URL(`https://${edition}.wikipedia.org/w/api.php`);
  url.searchParams.set("action", "opensearch");
  url.searchParams.set("search", query);
  url.searchParams.set("limit", "8");
  url.searchParams.set("format", "json");

  const data = await fetchSafeJson<[string, string[]]>(url.toString(), {
    timeoutMs: 4000,
    headers: { "User-Agent": UA },
  });
  return Array.isArray(data?.[1]) ? data[1].filter((s) => typeof s === "string").slice(0, 8).map((s) => s.slice(0, 120)) : [];
}

/** DuckDuckGo Instant Answer — short abstract / fact box, keyless. */
export async function duckDuckGoAnswer(
  query: string
): Promise<{ title: string; text: string; url: string; source: string } | null> {
  const url = new URL("https://api.duckduckgo.com/");
  url.searchParams.set("q", query);
  url.searchParams.set("format", "json");
  url.searchParams.set("no_html", "1");
  url.searchParams.set("skip_disambig", "1");
  url.searchParams.set("t", "seekly");

  const data = await fetchSafeJson<{
    Heading?: string;
    AbstractText?: string;
    AbstractSource?: string;
    AbstractURL?: string;
    Answer?: string;
  }>(url.toString(), { timeoutMs: 5000 });

  const safeUrl = safeExternalUrl(data?.AbstractURL);
  const text = stripHtml(data?.AbstractText || data?.Answer || "");
  if (!text || !safeUrl) return null;
  return {
    title: stripHtml(data?.Heading || query).slice(0, 300),
    text: text.slice(0, 1000),
    url: safeUrl,
    source: (data?.AbstractSource || "DuckDuckGo").slice(0, 120),
  };
}

/** DuckDuckGo RelatedTopics — keyless topic links to enrich web results. */
export async function duckDuckGoRelated(query: string): Promise<SearchResult[]> {
  const url = new URL("https://api.duckduckgo.com/");
  url.searchParams.set("q", query);
  url.searchParams.set("format", "json");
  url.searchParams.set("no_html", "1");
  url.searchParams.set("t", "seekly");

  const data = await fetchSafeJson<{
    RelatedTopics?: Array<{ FirstURL?: string; Text?: string; Name?: string }>;
  }>(url.toString(), { timeoutMs: 5000 });

  return (data?.RelatedTopics ?? [])
    .map((t): SearchResult | null => {
      const safeUrl = safeExternalUrl(t.FirstURL);
      const rawText = stripHtml(t.Text || "");
      if (!safeUrl || !rawText) return null;
      return {
        type: "web" as const,
        title: stripHtml(t.Name || rawText.split(" - ")[0]).slice(0, 300),
        url: safeUrl,
        snippet: rawText.slice(0, 600),
        source: "DuckDuckGo",
      };
    })
    .filter((r): r is SearchResult => r !== null)
    .slice(0, 10);
}

/** Openverse — Creative Commons / public-domain images, keyless. */
export async function searchOpenverse(query: string, page = 1, limit = 20): Promise<SearchResult[]> {
  const url = new URL("https://api.openverse.org/v1/images/");
  url.searchParams.set("q", query);
  url.searchParams.set("page_size", String(limit));
  url.searchParams.set("page", String(page));
  url.searchParams.set("mature", "false");

  const data = await fetchSafeJson<{
    results?: Array<{
      title?: string;
      url?: string;
      thumbnail?: string;
      foreign_landing_url?: string;
      source?: string;
      license?: string;
      width?: number;
      height?: number;
    }>;
  }>(url.toString(), { timeoutMs: 7000, headers: { "User-Agent": UA } });

  return (data?.results ?? [])
    .map((i): SearchResult | null => {
      const safeUrl = safeExternalUrl(i.url);
      if (!safeUrl) return null;
      const thumb = safeExternalUrl(i.thumbnail) || safeUrl;
      return {
        type: "image" as const,
        title: stripHtml(i.title || query).slice(0, 300),
        url: safeUrl,
        thumbnail: thumb,
        sourceUrl: safeExternalUrl(i.foreign_landing_url) || safeUrl,
        source: i.source?.slice(0, 120),
        license: i.license?.toUpperCase().slice(0, 30),
        width: i.width,
        height: i.height,
      };
    })
    .filter((r): r is SearchResult => r !== null);
}

/** Wikimedia Commons — additional keyless images/videos. */
export async function searchCommons(
  query: string,
  category: "images" | "videos",
  limit = 20
): Promise<SearchResult[]> {
  const url = new URL("https://commons.wikimedia.org/w/api.php");
  url.searchParams.set("action", "query");
  url.searchParams.set("generator", "search");
  url.searchParams.set("gsrsearch", category === "videos" ? `${query} filetype:video` : `${query} filetype:bitmap`);
  url.searchParams.set("gsrnamespace", "6");
  url.searchParams.set("gsrlimit", String(limit));
  url.searchParams.set("prop", "imageinfo");
  url.searchParams.set("iiprop", "url|size|mime");
  url.searchParams.set("iiurlwidth", "480");
  url.searchParams.set("format", "json");

  const data = await fetchSafeJson<{
    query?: {
      pages?: Record<
        string,
        { title?: string; imageinfo?: Array<{ url?: string; thumburl?: string; descriptionurl?: string }> }
      >;
    };
  }>(url.toString(), { timeoutMs: 7000, headers: { "User-Agent": UA } });

  return Object.values(data?.query?.pages ?? {})
    .map((p): SearchResult | null => {
      const info = p.imageinfo?.[0];
      const safeUrl = safeExternalUrl(info?.url);
      if (!safeUrl) return null;
      const thumb = safeExternalUrl(info?.thumburl) || safeUrl;
      const descriptionUrl = safeExternalUrl(info?.descriptionurl);
      const title = stripHtml((p.title || query).replace(/^File:/, "")).slice(0, 300);
      if (category === "videos") {
        return {
          type: "video" as const,
          title,
          url: descriptionUrl || safeUrl,
          thumbnail: thumb,
          source: "Wikimedia Commons",
        };
      }
      return {
        type: "image" as const,
        title,
        url: safeUrl,
        thumbnail: thumb,
        sourceUrl: descriptionUrl || safeUrl,
        source: "Wikimedia Commons",
      };
    })
    .filter((r): r is SearchResult => r !== null);
}

/** Google News RSS — keyless news results, supports AR/EN. */
export async function searchGoogleNewsRSS(query: string, lang: string, limit = 10): Promise<SearchResult[]> {
  const hl = lang === "ar" ? "ar" : "en-US";
  const gl = lang === "ar" ? "SA" : "US";
  const url = new URL("https://news.google.com/rss/search");
  url.searchParams.set("q", query);
  url.searchParams.set("hl", hl);
  url.searchParams.set("gl", gl);
  url.searchParams.set("ceid", lang === "ar" ? "SA:ar" : "US:en");

  const xml = await fetchSafeTextBody(url.toString(), { timeoutMs: 7000, headers: { "User-Agent": UA } });
  if (!xml) return [];
  const items = xml.match(/<item>[\s\S]*?<\/item>/g) ?? [];
  return items
    .slice(0, limit)
    .map((item): SearchResult | null => {
      const get = (tag: string) =>
        stripHtml(item.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, "i"))?.[1] ?? "");
      const safeUrl = safeExternalUrl(get("link"));
      const title = get("title").slice(0, 300);
      if (!safeUrl || !title) return null;
      const sourceMatch = item.match(/<source[^>]*>([\s\S]*?)<\/source>/i);
      return {
        type: "news" as const,
        title,
        url: safeUrl,
        snippet: get("description").slice(0, 300),
        source: stripHtml(sourceMatch?.[1] ?? "Google News").slice(0, 120),
        date: get("pubDate"),
      };
    })
    .filter((r): r is SearchResult => r !== null);
}

/** GDELT DOC 2.0 — worldwide news, keyless. */
export async function searchGDELT(query: string, lang: string, limit = 10): Promise<SearchResult[]> {
  const url = new URL("https://api.gdeltproject.org/api/v2/doc/doc");
  url.searchParams.set("query", query);
  url.searchParams.set("mode", "artlist");
  url.searchParams.set("format", "json");
  url.searchParams.set("maxrecords", String(limit));
  url.searchParams.set("sort", "datedesc");
  if (lang === "ar") url.searchParams.set("sourcecountry", "SA EG AE JO KW QA LB MA DZ TN IQ");

  const data = await fetchSafeJson<{
    articles?: Array<{
      title?: string;
      url?: string;
      seendate?: string;
      domain?: string;
      socialimage?: string;
    }>;
  }>(url.toString(), { timeoutMs: 8000, headers: { "User-Agent": UA } });

  return (data?.articles ?? [])
    .map((a): SearchResult | null => {
      const safeUrl = safeExternalUrl(a.url);
      if (!safeUrl || !a.title) return null;
      return {
        type: "news" as const,
        title: stripHtml(a.title).slice(0, 300),
        url: safeUrl,
        snippet: "",
        source: a.domain?.slice(0, 120),
        date: a.seendate,
        thumbnail: safeExternalUrl(a.socialimage) || undefined,
      };
    })
    .filter((r): r is SearchResult => r !== null)
    .slice(0, limit);
}

/** Internet Archive — keyless video results. */
export async function searchArchiveVideos(query: string, page = 1, limit = 12): Promise<SearchResult[]> {
  const url = new URL("https://archive.org/advancedsearch.php");
  const clean = query.replace(/[:()\[\]"']/g, " ").trim() || "video";
  url.searchParams.set("q", `(${clean.split(/\s+/).join(" AND ")}) AND mediatype:movies`);
  url.searchParams.append("fl[]", "identifier");
  url.searchParams.append("fl[]", "title");
  url.searchParams.append("fl[]", "description");
  url.searchParams.set("rows", String(limit));
  url.searchParams.set("page", String(page));
  url.searchParams.set("output", "json");

  const data = await fetchSafeJson<{
    response?: { docs?: Array<{ identifier?: string; title?: string; description?: string | string[] }> };
  }>(url.toString(), { timeoutMs: 8000, headers: { "User-Agent": UA } });

  return (data?.response?.docs ?? [])
    .filter((d) => d.identifier && /^[a-zA-Z0-9_.-]+$/.test(d.identifier))
    .map((d) => {
      const id = d.identifier!;
      const desc = Array.isArray(d.description) ? d.description[0] : d.description;
      return {
        type: "video" as const,
        title: stripHtml(d.title || id).slice(0, 300),
        url: `https://archive.org/details/${encodeURIComponent(id)}`,
        thumbnail: `https://archive.org/services/img/${encodeURIComponent(id)}`,
        snippet: desc ? stripHtml(String(desc)).slice(0, 220) : undefined,
        source: "Internet Archive",
      };
    });
}

/** Keyless video fallback using DuckDuckGo RelatedTopics pointing to video platforms. */
export async function searchVideoFallback(query: string): Promise<SearchResult[]> {
  const url = new URL("https://api.duckduckgo.com/");
  url.searchParams.set("q", `${query} video`);
  url.searchParams.set("format", "json");
  url.searchParams.set("no_html", "1");
  url.searchParams.set("t", "seekly");

  const data = await fetchSafeJson<{
    RelatedTopics?: Array<{ FirstURL?: string; Text?: string; Icon?: { URL?: string } }>;
  }>(url.toString(), { timeoutMs: 4000 });

  return (data?.RelatedTopics ?? [])
    .map((t): SearchResult | null => {
      const safeUrl = safeExternalUrl(t.FirstURL);
      if (!safeUrl || !/^https?:\/\/(www\.)?(youtube|vimeo|dailymotion)\./i.test(safeUrl)) return null;
      let host = "";
      try {
        host = new URL(safeUrl).hostname;
      } catch {
        return null;
      }
      return {
        type: "video" as const,
        title: stripHtml(t.Text?.split(" - ")[0] || query).slice(0, 300),
        url: safeUrl,
        thumbnail: safeExternalUrl(t.Icon?.URL) || undefined,
        source: host,
      };
    })
    .filter((r): r is SearchResult => r !== null);
}
