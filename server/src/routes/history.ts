import { Router, type Response } from "express";
import { historyClient, verifyAccessToken } from "../lib/supabase.js";
import { sanitizeText } from "../lib/urlSafety.js";
import { parseLocale } from "../lib/search/validation.js";
import { rateLimit } from "../middleware/rateLimit.js";

export const historyRouter = Router();

historyRouter.use("/api/history", rateLimit("history"));
historyRouter.use("/api/history", (_req, res, next) => {
  res.setHeader("Cache-Control", "no-store, private");
  res.setHeader("Pragma", "no-cache");
  next();
});

async function authenticate(
  authHeader: string | undefined,
  res: Response
): Promise<{ userId: string; token: string } | null> {
  const token = authHeader?.replace(/^Bearer\s+/i, "").trim() ?? "";
  if (!token || token.length > 4096) {
    res.status(401).json({ error: "Unauthorized" });
    return null;
  }
  const userId = await verifyAccessToken(authHeader);
  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return null;
  }
  const supabase = historyClient(token);
  if (!supabase) {
    res.status(503).json({ error: "Cloud sync unavailable" });
    return null;
  }
  return { userId, token };
}

historyRouter.get("/api/history", async (req, res) => {
  const auth = await authenticate(req.headers.authorization, res);
  if (!auth) return;
  const supabase = historyClient(auth.token)!;
  const { data, error } = await supabase
    .from("seekly_search_history")
    .select("id, query, created_at")
    .order("created_at", { ascending: false })
    .limit(50);
  if (error) {
    res.status(502).json({ error: "Could not load history" });
    return;
  }
  res.json({ history: data ?? [] });
});

historyRouter.post("/api/history", async (req, res) => {
  const auth = await authenticate(req.headers.authorization, res);
  if (!auth) return;

  const body = (req.body && typeof req.body === "object" ? req.body : {}) as Record<string, unknown>;
  const rawQuery = typeof body.query === "string" ? body.query : "";
  const query = sanitizeText(rawQuery, 200);
  if (!query) {
    res.status(400).json({ error: "Missing or invalid query" });
    return;
  }
  const locale = parseLocale(typeof body.locale === "string" ? body.locale : null);

  const supabase = historyClient(auth.token)!;
  const { error } = await supabase.from("seekly_search_history").insert({
    user_id: auth.userId, // always taken from the verified JWT
    query,
    locale,
  });
  if (error) {
    res.status(502).json({ error: "Could not save history" });
    return;
  }
  res.status(201).json({ ok: true });
});

historyRouter.delete("/api/history", async (req, res) => {
  const auth = await authenticate(req.headers.authorization, res);
  if (!auth) return;
  const supabase = historyClient(auth.token)!;
  const { error } = await supabase
    .from("seekly_search_history")
    .delete()
    .eq("user_id", auth.userId);
  if (error) {
    res.status(502).json({ error: "Could not clear history" });
    return;
  }
  res.json({ ok: true });
});
