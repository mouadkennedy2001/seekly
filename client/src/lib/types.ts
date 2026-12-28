export type SearchCategory = "web" | "images" | "news" | "videos";
export type Locale = "ar" | "en";
export type Theme = "light" | "dark" | "system";

export interface WebResult {
  type: "web";
  title: string;
  url: string;
  displayUrl?: string;
  snippet: string;
  source?: string;
  date?: string;
  favicon?: string;
}

export interface ImageResult {
  type: "image";
  title: string;
  url: string;
  thumbnail: string;
  sourceUrl?: string;
  source?: string;
  width?: number;
  height?: number;
  license?: string;
}

export interface NewsResult {
  type: "news";
  title: string;
  url: string;
  snippet: string;
  source?: string;
  date?: string;
  thumbnail?: string;
}

export interface VideoResult {
  type: "video";
  title: string;
  url: string;
  thumbnail?: string;
  duration?: string;
  source?: string;
  date?: string;
  snippet?: string;
}

export type SearchResult = WebResult | ImageResult | NewsResult | VideoResult;

export interface SearchResponse {
  query: string;
  category: SearchCategory;
  page: number;
  results: SearchResult[];
  total?: number;
  provider: string;
  cached: boolean;
  tookMs: number;
  notice?: string;
}

export interface SuggestResponse {
  query: string;
  suggestions: string[];
  cached: boolean;
}

export interface InstantAnswer {
  title: string;
  text: string;
  url: string;
  source: string;
}

export interface SearchPayload {
  response: SearchResponse;
  instantAnswer?: InstantAnswer | null;
}
