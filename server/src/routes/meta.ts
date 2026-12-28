import { Router, type Request } from "express";
import { config } from "../config.js";
import { cache } from "../lib/cache.js";
import { isCloudEnabled } from "../lib/supabase.js";

export const metaRouter = Router();

function originOf(req: Request): string {
  if (config.publicOrigin) return config.publicOrigin;
  const host = (req.get("host") || "").toLowerCase();
  if (!/^[a-z0-9.-]+(?::\d{1,5})?$/.test(host)) return "";
  return `https://${host}`;
}

metaRouter.get("/robots.txt", (_req, res) => {
  res.type("text/plain; charset=utf-8");
  res.setHeader("Cache-Control", "public, max-age=3600");
  res.send(
    [
      "User-agent: *",
      "Allow: /",
      "Disallow: /api/history",
      "Disallow: /api/search",
      "Disallow: /api/suggest",
      "",
      "# Seekly respects user privacy: no tracking, no personal data in URLs.",
    ].join("\n")
  );
});

metaRouter.get("/.well-known/security.txt", (_req, res) => {
  res.type("text/plain; charset=utf-8");
  res.send(
    [
      "Contact: mailto:mouad.kennedy.2001@gmail.com",
      "Preferred-Languages: en, ar",
      "Canonical: https://seekly.app/.well-known/security.txt",
      "Policy: /security",
    ].join("\n")
  );
});

metaRouter.get("/security.txt", (_req, res) => res.redirect(308, "/.well-known/security.txt"));

metaRouter.get("/sitemap.xml", (req, res) => {
  const origin = originOf(req);
  res.type("application/xml; charset=utf-8");
  if (!origin) {
    res.status(404).send("Not found");
    return;
  }
  const pages = ["/", "/about", "/privacy", "/security"];
  const urls = pages
    .map((p) => `  <url><loc>${origin}${p}</loc><changefreq>weekly</changefreq></url>`)
    .join("\n");
  res.setHeader("Cache-Control", "public, max-age=3600");
  res.send(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>`
  );
});

metaRouter.get("/api/health", (_req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.json({
    status: "ok",
    cache: cache.backend(),
    cloudSync: isCloudEnabled(),
    version: "1.0.0",
  });
});
