export type {
  SearchCategory,
  SearchResponse,
  SearchResult,
  WebResult,
  ImageResult,
  NewsResult,
  VideoResult,
  Locale,
  Theme,
} from "../types";

export interface InstantAnswer {
  title: string;
  text: string;
  url: string;
  source: string;
}
