import { Router } from "express";
import { getSuggestions } from "../lib/search/engine.js";
import { parseLocale, parseQuery, MAX_SUGGEST_LENGTH } from "../lib/search/validation.js";
import { rateLimit } from "../middleware/rateLimit.js";

export const suggestRouter = Router();

suggestRouter.get("/api/suggest", rateLimit("api"), async (req, res) => {
  const query = parseQuery(typeof req.query.q === "string" ? req.query.q : null, MAX_SUGGEST_LENGTH);
  const lang = parseLocale(typeof req.query.lang === "string" ? req.query.lang : null);

  if (!query) {
    res.setHeader("Cache-Control", "no-store");
    res.json({ query: "", suggestions: [], cached: false });
    return;
  }

  try {
    const result = await getSuggestions({ query, lang });
    res.setHeader("Cache-Control", "public, max-age=120, stale-while-revalidate=300");
    res.json(result);
  } catch {
    res.status(200).json({ query, suggestions: [], cached: false });
  }
});
