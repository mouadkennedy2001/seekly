import type { SearchCategory, SearchResult } from "../types";

const UA = "Seekly/1.0 (https://seekly.app; free open search)";

function stripHtml(s: string): string {
  return s
    .replace(/<[^>]*>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
}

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
  url.searchParams.set("origin", "*");

  try {
    const res = await fetch(url.toString(), {
      headers: { "User-Agent": UA },
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) return [];
    const data = (await res.json()) as {
      query?: {
        search?: Array<{ title: string; snippet: string; pageid: number; timestamp?: string }>;
      };
    };
    return (data.query?.search ?? []).map((item) => ({
      type: "web" as const,
      title: item.title,
      url: `https://${edition}.wikipedia.org/?curid=${item.pageid}`,
      snippet: stripHtml(item.snippet),
      source: `Wikipedia (${edition.toUpperCase()})`,
      date: item.timestamp,
    }));
  } catch {
    return [];
  }
}

export async function wikipediaSuggest(query: string, lang: string): Promise<string[]> {
  const edition = lang === "ar" ? "ar" : "en";
  const url = new URL(`https://${edition}.wikipedia.org/w/api.php`);
  url.searchParams.set("action", "opensearch");
  url.searchParams.set("search", query);
  url.searchParams.set("limit", "8");
  url.searchParams.set("format", "json");

  try {
    const res = await fetch(url.toString(), {
      headers: { "User-Agent": UA },
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return [];
    const data = (await res.json()) as [string, string[]];
    return Array.isArray(data[1]) ? data[1].slice(0, 8) : [];
  } catch {
    return [];
  }
}

/** DuckDuckGo Instant Answer — short abstract / fact box, keyless. */
export async function duckDuckGoAnswer(
  query: string,
  lang: string
): Promise<{ title: string; text: string; url: string; source: string } | null> {
  const url = new URL("https://api.duckduckgo.com/");
  url.searchParams.set("q", query);
  url.searchParams.set("format", "json");
  url.searchParams.set("no_html", "1");
  url.searchParams.set("skip_disambig", "1");
  url.searchParams.set("t", "seekly");

  try {
    const res = await fetch(url.toString(), { signal: AbortSignal.timeout(5000) });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      Heading?: string;
      AbstractText?: string;
      AbstractSource?: string;
      AbstractURL?: string;
      Answer?: string;
    };
    const text = data.AbstractText || data.Answer || "";
    if (!text || !data.AbstractURL) return null;
    return {
      title: data.Heading || query,
      text,
      url: data.AbstractURL,
      source: data.AbstractSource || "DuckDuckGo",
    };
  } catch {
    return null;
  }
}

/** DuckDuckGo RelatedTopics — keyless topic links to enrich web results. */
export async function duckDuckGoRelated(query: string): Promise<SearchResult[]> {
  const url = new URL("https://api.duckduckgo.com/");
  url.searchParams.set("q", query);
  url.searchParams.set("format", "json");
  url.searchParams.set("no_html", "1");
  url.searchParams.set("t", "seekly");
  try {
    const res = await fetch(url.toString(), { signal: AbortSignal.timeout(5000) });
    if (!res.ok) return [];
    const data = (await res.json()) as {
      RelatedTopics?: Array<{ FirstURL?: string; Text?: string; Name?: string }>;
    };
    return (data.RelatedTopics ?? [])
      .filter((t) => t.FirstURL && t.Text)
      .slice(0, 10)
      .map((t) => ({
        type: "web" as const,
        title: t.Name || t.Text!.split(" - ")[0],
        url: t.FirstURL!,
        snippet: t.Text!,
        source: "DuckDuckGo",
      }));
  } catch {
    return [];
  }
}

/** Openverse — Creative Commons / public-domain images, keyless. */
export async function searchOpenverse(query: string, page = 1, limit = 20): Promise<SearchResult[]> {
  const url = new URL("https://api.openverse.org/v1/images/");
  url.searchParams.set("q", query);
  url.searchParams.set("page_size", String(limit));
  url.searchParams.set("page", String(page));
  url.searchParams.set("mature", "false");

  try {
    const res = await fetch(url.toString(), {
      headers: { "User-Agent": UA, Accept: "application/json" },
      signal: AbortSignal.timeout(7000),
    });
    if (!res.ok) return [];
    const data = (await res.json()) as {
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
    };
    return (data.results ?? [])
      .filter((i) => i.url)
      .map((i) => ({
        type: "image" as const,
        title: i.title || query,
        url: i.url!,
        thumbnail: i.thumbnail || i.url!,
        sourceUrl: i.foreign_landing_url,
        source: i.source,
        license: i.license?.toUpperCase(),
        width: i.width,
        height: i.height,
      }));
  } catch {
    return [];
  }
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

  try {
    const res = await fetch(url.toString(), {
      headers: { "User-Agent": UA },
      signal: AbortSignal.timeout(7000),
    });
    if (!res.ok) return [];
    const data = (await res.json()) as {
      query?: {
        pages?: Record<
          string,
          {
            title?: string;
            imageinfo?: Array<{ url?: string; thumburl?: string; descriptionurl?: string }>;
          }
        >;
      };
    };
    return Object.values(data.query?.pages ?? {})
      .map((p): SearchResult | null => {
        const info = p.imageinfo?.[0];
        if (!info?.url) return null;
        if (category === "videos") {
          return {
            type: "video" as const,
            title: (p.title || query).replace(/^File:/, ""),
            url: info.descriptionurl || info.url,
            thumbnail: info.thumburl || info.url,
            source: "Wikimedia Commons",
          };
        }
        return {
          type: "image" as const,
          title: (p.title || query).replace(/^File:/, ""),
          url: info.url,
          thumbnail: info.thumburl || info.url,
          sourceUrl: info.descriptionurl,
          source: "Wikimedia Commons",
        };
      })
      .filter((r): r is SearchResult => r !== null);
  } catch {
    return [];
  }
}

/** Google News RSS — keyless news results, supports AR/EN. */
export async function searchGoogleNewsRSS(
  query: string,
  lang: string,
  limit = 10
): Promise<SearchResult[]> {
  const hl = lang === "ar" ? "ar" : "en-US";
  const gl = lang === "ar" ? "SA" : "US";
  const url = new URL("https://news.google.com/rss/search");
  url.searchParams.set("q", query);
  url.searchParams.set("hl", hl);
  url.searchParams.set("gl", gl);
  url.searchParams.set("ceid", lang === "ar" ? "SA:ar" : "US:en");

  try {
    const res = await fetch(url.toString(), {
      headers: { "User-Agent": UA },
      signal: AbortSignal.timeout(7000),
    });
    if (!res.ok) return [];
    const xml = await res.text();
    const items = xml.match(/<item>[\s\S]*?<\/item>/g) ?? [];
    return items.slice(0, limit).map((item) => {
      const get = (tag: string) =>
        stripHtml(item.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, "i"))?.[1] ?? "");
      const title = get("title");
      const link = get("link");
      const sourceMatch = item.match(/<source[^>]*>([\s\S]*?)<\/source>/i);
      return {
        type: "news" as const,
        title,
        url: link,
        snippet: get("description").slice(0, 300),
        source: stripHtml(sourceMatch?.[1] ?? "Google News"),
        date: get("pubDate"),
      };
    }).filter((r) => r.title && r.url);
  } catch {
    return [];
  }
}

/** GDELT DOC 2.0 — worldwide news, keyless (pace to 1 req / 5s via cache). */
export async function searchGDELT(query: string, lang: string, limit = 10): Promise<SearchResult[]> {
  const url = new URL("https://api.gdeltproject.org/api/v2/doc/doc");
  url.searchParams.set("query", query);
  url.searchParams.set("mode", "artlist");
  url.searchParams.set("format", "json");
  url.searchParams.set("maxrecords", String(limit));
  url.searchParams.set("sort", "datedesc");
  if (lang === "ar") url.searchParams.set("sourcecountry", "SA EG AE JO KW QA LB MA DZ TN IQ");

  try {
    const res = await fetch(url.toString(), {
      headers: { "User-Agent": UA },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return [];
    const text = await res.text();
    if (!text.trim().startsWith("{")) return [];
    const data = JSON.parse(text) as {
      articles?: Array<{
        title?: string;
        url?: string;
        seendate?: string;
        domain?: string;
        socialimage?: string;
        language?: string;
      }>;
    };
    return (data.articles ?? [])
      .filter((a) => a.url && a.title)
      .slice(0, limit)
      .map((a) => ({
        type: "news" as const,
        title: a.title!,
        url: a.url!,
        snippet: "",
        source: a.domain,
        date: a.seendate,
        thumbnail: a.socialimage,
      }));
  } catch {
    return [];
  }
}

/** Internet Archive — keyless video results (movies / community video). */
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

  try {
    const res = await fetch(url.toString(), {
      headers: { "User-Agent": UA },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return [];
    const data = (await res.json()) as {
      response?: {
        docs?: Array<{ identifier?: string; title?: string; description?: string | string[] }>;
      };
    };
    return (data.response?.docs ?? [])
      .filter((d) => d.identifier)
      .map((d) => {
        const id = d.identifier!;
        const desc = Array.isArray(d.description) ? d.description[0] : d.description;
        return {
          type: "video" as const,
          title: d.title || id,
          url: `https://archive.org/details/${encodeURIComponent(id)}`,
          thumbnail: `https://archive.org/services/img/${encodeURIComponent(id)}`,
          snippet: desc ? stripHtml(String(desc)).slice(0, 220) : undefined,
          source: "Internet Archive",
        };
      });
  } catch {
    return [];
  }
}

/** Public Piped/Invidious style video search via SearXNG videos is primary;
 *  this helper provides a keyless YouTube-linked fallback using Wikimedia + DDG RelatedTopics. */
export async function searchVideoFallback(query: string, lang: string): Promise<SearchResult[]> {
  const url = new URL("https://api.duckduckgo.com/");
  url.searchParams.set("q", `${query} video`);
  url.searchParams.set("format", "json");
  url.searchParams.set("no_html", "1");
  url.searchParams.set("t", "seekly");
  try {
    const res = await fetch(url.toString(), { signal: AbortSignal.timeout(4000) });
    if (!res.ok) return [];
    const data = (await res.json()) as {
      RelatedTopics?: Array<{ FirstURL?: string; Text?: string; Icon?: { URL?: string } }>;
    };
    return (data.RelatedTopics ?? [])
      .filter((t) => t.FirstURL && t.Text && /youtube|vimeo|dailymotion/i.test(t.FirstURL))
      .map((t) => ({
        type: "video" as const,
        title: t.Text!.split(" - ")[0] || query,
        url: t.FirstURL!,
        thumbnail: t.Icon?.URL,
        source: new URL(t.FirstURL!).hostname,
      }));
  } catch {
    return [];
  }
}
