import { safeFetchUrl } from "../urlSafety.js";

const UA = "Seekly/1.0 (https://seekly.app; independent private search)";
const MAX_BODY_BYTES = 1_500_000;

interface SafeFetchOptions {
  timeoutMs?: number;
  headers?: Record<string, string>;
}

async function fetchSafeText(rawUrl: string, options: SafeFetchOptions = {}): Promise<string | null> {
  let url = safeFetchUrl(rawUrl);
  if (!url) return null;
  const timeoutMs = options.timeoutMs ?? 6000;
  try {
    // Validate every redirect hop manually so a public host cannot bounce us to a private one.
    for (let hop = 0; hop < 3; hop++) {
      const res = await fetch(url, {
        headers: { "User-Agent": UA, ...options.headers },
        signal: AbortSignal.timeout(timeoutMs),
        redirect: "manual",
      });
      if (res.status >= 300 && res.status < 400) {
        const location = res.headers.get("location");
        await res.body?.cancel();
        if (!location) return null;
        const next = safeFetchUrl(new URL(location, url).toString());
        if (!next) return null;
        url = next;
        continue;
      }
      if (!res.ok) return null;
      const contentLength = Number(res.headers.get("content-length") ?? "0");
      if (contentLength > MAX_BODY_BYTES) return null;
      const text = await res.text();
      if (text.length > MAX_BODY_BYTES) return null;
      return text;
    }
    return null;
  } catch {
    return null;
  }
}

export async function fetchSafeJson<T>(
  rawUrl: string,
  options: SafeFetchOptions = {}
): Promise<T | null> {
  const text = await fetchSafeText(rawUrl, {
    ...options,
    headers: { Accept: "application/json", ...options.headers },
  });
  if (!text) return null;
  try {
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}

export async function fetchSafeTextBody(
  rawUrl: string,
  options: SafeFetchOptions = {}
): Promise<string | null> {
  return fetchSafeText(rawUrl, options);
}

export function stripHtml(input: string): string {
  return input
    .replace(/<[^>]*>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#(\d+);/g, (_, code: string) => {
      const n = Number(code);
      return Number.isFinite(n) && n >= 32 && n <= 0x10ffff ? String.fromCodePoint(n) : " ";
    })
    .replace(/\s+/g, " ")
    .trim();
}

export { UA };
