import { NextRequest, NextResponse } from "next/server";
import { runSearch } from "@/lib/search/engine";
import type { SearchCategory } from "@/lib/types";

const VALID_CATEGORIES: SearchCategory[] = ["web", "images", "news", "videos"];

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const query = (searchParams.get("q") ?? "").trim();
  if (!query) {
    return NextResponse.json({ error: "Missing query parameter 'q'" }, { status: 400 });
  }

  const rawCategory = searchParams.get("t") ?? "web";
  const category: SearchCategory = VALID_CATEGORIES.includes(rawCategory as SearchCategory)
    ? (rawCategory as SearchCategory)
    : "web";
  const page = Number.parseInt(searchParams.get("p") ?? "1", 10) || 1;
  const lang = searchParams.get("lang") === "ar" ? "ar" : "en";

  try {
    const payload = await runSearch({ query, category, page, lang });
    return NextResponse.json(payload, {
      headers: { "Cache-Control": "public, max-age=60, stale-while-revalidate=300" },
    });
  } catch (error) {
    console.error("[seekly/search]", error);
    return NextResponse.json({ error: "Search failed" }, { status: 500 });
  }
}
