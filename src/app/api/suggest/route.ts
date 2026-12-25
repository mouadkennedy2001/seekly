import { NextRequest, NextResponse } from "next/server";
import { getSuggestions } from "@/lib/search/engine";

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const query = (searchParams.get("q") ?? "").trim();
  const lang = searchParams.get("lang") === "ar" ? "ar" : "en";
  const historyRaw = searchParams.get("history") ?? "";
  const history = historyRaw ? historyRaw.split("|").slice(0, 20) : [];

  if (!query) {
    return NextResponse.json({ query: "", suggestions: [], cached: false });
  }
  try {
    const result = await getSuggestions({ query, lang, history });
    return NextResponse.json(result, {
      headers: { "Cache-Control": "public, max-age=120" },
    });
  } catch (error) {
    console.error("[seekly/suggest]", error);
    return NextResponse.json({ query, suggestions: [], cached: false });
  }
}
