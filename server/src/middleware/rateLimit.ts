import { createHash, randomBytes } from "node:crypto";
import type { RequestHandler } from "express";
import { config } from "../config.js";

interface Bucket {
  hits: number[];
  lastSeen: number;
}

const buckets = new Map<string, Bucket>();
let saltDay = "";
let dailySalt = randomBytes(32);

function rotatedSalt(): Buffer {
  const today = new Date().toISOString().slice(0, 10);
  if (today !== saltDay) {
    saltDay = today;
    dailySalt = randomBytes(32);
  }
  return dailySalt;
}

function prune(now: number, windowMs: number): void {
  if (buckets.size < 500) return;
  for (const [key, bucket] of buckets) {
    bucket.hits = bucket.hits.filter((t) => now - t < windowMs);
    if (bucket.hits.length === 0 || now - bucket.lastSeen > windowMs * 5) {
      buckets.delete(key);
    }
  }
}

/**
 * Privacy-preserving sliding-window limiter.
 * Client IPs are never stored in plain text or on disk — only salted daily hashes
 * in memory, so rate limiting works without building a persistent IP log.
 */
export function rateLimit(scope: "api" | "history" | "strict"): RequestHandler {
  const max = scope === "history"
    ? config.rateLimit.historyMaxRequests
    : scope === "strict"
      ? Math.max(8, Math.floor(config.rateLimit.maxRequests / 4))
      : config.rateLimit.maxRequests;
  const windowMs = config.rateLimit.windowMs;

  return (req, res, next) => {
    const now = Date.now();
    prune(now, windowMs);

    const ip = req.ip || req.socket.remoteAddress || "unknown";
    const key = createHash("sha256")
      .update(`${scope}:${ip}:${rotatedSalt().toString("hex")}`)
      .digest("hex");

    const bucket = buckets.get(key) ?? { hits: [], lastSeen: now };
    bucket.hits = bucket.hits.filter((t) => now - t < windowMs);
    bucket.lastSeen = now;

    res.setHeader("RateLimit-Limit", String(max));
    res.setHeader("RateLimit-Reset", String(Math.ceil(windowMs / 1000)));

    if (bucket.hits.length >= max) {
      const retryAfter = Math.max(1, Math.ceil((windowMs - (now - bucket.hits[0])) / 1000));
      buckets.set(key, bucket);
      res.setHeader("Retry-After", String(retryAfter));
      res.setHeader("RateLimit-Remaining", "0");
      res.status(429).json({
        error: "Too many requests. Please slow down.",
        code: "RATE_LIMITED",
      });
      return;
    }

    bucket.hits.push(now);
    buckets.set(key, bucket);
    res.setHeader("RateLimit-Remaining", String(Math.max(0, max - bucket.hits.length)));
    next();
  };
}
