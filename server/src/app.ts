import express, { type ErrorRequestHandler } from "express";
import path from "node:path";
import { config } from "./config.js";
import { securityHeaders } from "./middleware/security.js";
import { metaRouter } from "./routes/meta.js";
import { searchRouter } from "./routes/search.js";
import { suggestRouter } from "./routes/suggest.js";
import { historyRouter } from "./routes/history.js";

/** Builds the Express app without starting a listener (shared by Node and Vercel). */
export function createApp() {
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", config.trustProxy);

  // On Vercel, security headers are applied by vercel.json to static and function responses alike.
  if (!process.env.VERCEL) app.use(securityHeaders);
  app.use(express.json({ limit: "16kb", strict: true }));

  app.use(metaRouter);
  app.use(searchRouter);
  app.use(suggestRouter);
  app.use(historyRouter);

  app.use("/api", (_req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.status(404).json({ error: "API endpoint not found" });
  });

  // Built React client — immutable hashed assets, never-cacheable HTML shell.
  // On Vercel the static build is served directly by the platform.
  if (!process.env.VERCEL) {
    app.use(
      express.static(config.clientDist, {
        index: false,
        fallthrough: true,
        setHeaders(res, filePath) {
          if (filePath.includes(`${path.sep}assets${path.sep}`)) {
            res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
          } else {
            res.setHeader("Cache-Control", "public, max-age=3600");
          }
        },
      })
    );

    app.use((req, res, next) => {
      if (req.method !== "GET") return next();
      const indexFile = path.join(config.clientDist, "index.html");
      res.setHeader("Cache-Control", "no-cache");
      res.sendFile(indexFile, (err) => {
        if (err) {
          if (res.headersSent) return;
          res
            .status(404)
            .type("text/plain; charset=utf-8")
            .send("Seekly frontend is not built yet. Run `npm run build` or `npm run dev`.");
        }
      });
    });
  }

  const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
    const status = err && typeof err.status === "number" ? err.status : 500;
    // Generic error response: no stack traces, query strings or internal paths.
    res.status(status).json({ error: status === 413 ? "Payload too large" : "Request failed" });
  };
  app.use(errorHandler);

  return app;
}
