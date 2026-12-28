import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));

function intEnv(name: string, fallback: number, min: number, max: number): number {
  const raw = process.env[name];
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(Math.max(parsed, min), max);
}

export const config = {
  port: intEnv("PORT", 3000, 1, 65535),
  host: process.env.HOST || "0.0.0.0",
  isProd: process.env.NODE_ENV === "production",
  publicOrigin: (process.env.PUBLIC_ORIGIN || "").replace(/\/+$/, ""),
  // Number of reverse proxies in front of Express (0 = direct, 1 = typical cloud proxy)
  trustProxy: intEnv("TRUST_PROXY", 1, 0, 5),
  rateLimit: {
    windowMs: intEnv("RATE_LIMIT_WINDOW_MS", 60_000, 1_000, 3_600_000),
    maxRequests: intEnv("RATE_LIMIT_MAX", 180, 5, 2_000),
    historyMaxRequests: intEnv("RATE_LIMIT_HISTORY_MAX", 30, 5, 500),
  },
  clientDist: path.resolve(here, "../../client/dist"),
  rootDir: path.resolve(here, "../.."),
  supabase: {
    url: process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || "",
    anonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY || "",
  },
  upstash: {
    url: process.env.UPSTASH_REDIS_REST_URL || "",
    token: process.env.UPSTASH_REDIS_REST_TOKEN || "",
  },
  braveApiKey: process.env.BRAVE_SEARCH_API_KEY || "",
} as const;
