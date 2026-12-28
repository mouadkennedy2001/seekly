import { sanitizeText } from "../urlSafety.js";
import type { Locale, SearchCategory } from "./engine-types.js";

export const VALID_CATEGORIES: readonly SearchCategory[] = ["web", "images", "news", "videos"];
export const MAX_QUERY_LENGTH = 200;
export const MAX_SUGGEST_LENGTH = 100;
export const MAX_PAGE = 20;

export function parseCategory(raw: string | null): SearchCategory {
  return VALID_CATEGORIES.includes(raw as SearchCategory) ? (raw as SearchCategory) : "web";
}

export function parseLocale(raw: string | null): Locale {
  return raw === "ar" ? "ar" : "en";
}

export function parsePage(raw: string | null): number {
  const n = Number.parseInt(raw ?? "1", 10);
  if (!Number.isFinite(n)) return 1;
  return Math.min(Math.max(n, 1), MAX_PAGE);
}

export function parseQuery(raw: string | null, max = MAX_QUERY_LENGTH): string {
  return sanitizeText(raw ?? "", max);
}
