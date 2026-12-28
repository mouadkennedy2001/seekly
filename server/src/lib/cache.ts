import { Redis } from "@upstash/redis";
import { config } from "../config.js";

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const memory = new Map<string, CacheEntry<unknown>>();
const MAX_MEMORY_ENTRIES = 500;

let redis: Redis | null = null;
if (config.upstash.url && config.upstash.token) {
  redis = new Redis({ url: config.upstash.url, token: config.upstash.token });
}

function safeKey(key: string): string {
  return key.slice(0, 200);
}

export const cache = {
  async get<T>(key: string): Promise<T | null> {
    const k = safeKey(key);
    if (redis) {
      try {
        return await redis.get<T>(k);
      } catch {
        // fall through to bounded in-memory cache
      }
    }
    const entry = memory.get(k) as CacheEntry<T> | undefined;
    if (!entry) return null;
    if (entry.expiresAt < Date.now()) {
      memory.delete(k);
      return null;
    }
    return entry.value;
  },

  async set<T>(key: string, value: T, ttlSeconds = 600): Promise<void> {
    const k = safeKey(key);
    const ttl = Math.min(Math.max(Math.floor(ttlSeconds), 1), 3600);
    if (redis) {
      try {
        await redis.set(k, value, { ex: ttl });
        return;
      } catch {
        // fall through
      }
    }
    if (memory.size >= MAX_MEMORY_ENTRIES) {
      const oldest = memory.keys().next().value;
      if (oldest) memory.delete(oldest);
    }
    memory.set(k, { value, expiresAt: Date.now() + ttl * 1000 });
  },

  backend(): "upstash" | "memory" {
    return redis ? "upstash" : "memory";
  },
};
