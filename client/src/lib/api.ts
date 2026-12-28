import type { Locale, SearchCategory, SearchPayload, SuggestResponse } from "./types";

async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(path, {
    credentials: "same-origin",
    referrerPolicy: "no-referrer",
    ...init,
    headers: {
      Accept: "application/json",
      ...(init.body ? { "Content-Type": "application/json" } : {}),
      ...init.headers,
    },
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(body.error || `HTTP ${res.status}`);
  }
  return (await res.json()) as T;
}

export function fetchSearch(params: {
  query: string;
  category: SearchCategory;
  page: number;
  lang: Locale;
  signal?: AbortSignal;
}): Promise<SearchPayload> {
  const sp = new URLSearchParams({
    q: params.query,
    t: params.category,
    p: String(params.page),
    lang: params.lang,
  });
  return apiFetch<SearchPayload>(`/api/search?${sp.toString()}`, { signal: params.signal });
}

/** Only the typed prefix is sent to the server; local history is merged on-device. */
export function fetchSuggestions(params: {
  query: string;
  lang: Locale;
  signal?: AbortSignal;
}): Promise<SuggestResponse> {
  const sp = new URLSearchParams({ q: params.query, lang: params.lang });
  return apiFetch<SuggestResponse>(`/api/suggest?${sp.toString()}`, { signal: params.signal });
}

export interface CloudHistoryRow {
  id: string;
  query: string;
  created_at: string;
}

function authHeaders(token: string): HeadersInit {
  return { Authorization: `Bearer ${token}` };
}

export function fetchCloudHistory(token: string): Promise<{ history: CloudHistoryRow[] }> {
  return apiFetch("/api/history", { headers: authHeaders(token) });
}

export function saveCloudHistory(
  token: string,
  query: string,
  locale: Locale
): Promise<{ ok: boolean }> {
  return apiFetch("/api/history", {
    method: "POST",
    headers: authHeaders(token),
    body: JSON.stringify({ query, locale }),
  });
}

export function clearCloudHistory(token: string): Promise<{ ok: boolean }> {
  return apiFetch("/api/history", { method: "DELETE", headers: authHeaders(token) });
}
