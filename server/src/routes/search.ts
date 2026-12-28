import { Router } from "express";
import { runSearch } from "../lib/search/engine.js";
import { parseCategory, parseLocale, parsePage, parseQuery } from "../lib/search/validation.js";
import { rateLimit } from "../middleware/rateLimit.js";

export const searchRouter = Router();

searchRouter.get("/api/search", rateLimit("api"), async (req, res) => {
  const query = parseQuery(typeof req.query.q === "string" ? req.query.q : null);
  if (!query) {
    res.status(400).json({ error: "Missing or invalid query parameter 'q'" });
    return;
  }

  const category = parseCategory(typeof req.query.t === "string" ? req.query.t : null);
  const page = parsePage(typeof req.query.p === "string" ? req.query.p : null);
  const lang = parseLocale(typeof req.query.lang === "string" ? req.query.lang : null);

  try {
    const payload = await runSearch({ query, category, page, lang });
    res.setHeader("Cache-Control", "public, max-age=60, stale-while-revalidate=300");
    res.json(payload);
  } catch {
    // Never log the query string or user identifiers.
    res.status(500).json({ error: "Search temporarily unavailable", code: "SEARCH_FAILED" });
  }
});
