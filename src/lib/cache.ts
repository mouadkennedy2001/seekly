import { Redis } from "@upstash/redis";

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const memory = new Map<string, CacheEntry<unknown>>();
const MAX_MEMORY_ENTRIES = 500;

let redis: Redis | null = null;
if (process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN) {
  redis = new Redis({
    url: process.env.UPSTASH_REDIS_REST_URL,
    token: process.env.UPSTASH_REDIS_REST_TOKEN,
  });
}

export const cache = {
  async get<T>(key: string): Promise<T | null> {
    if (redis) {
      try {
        return await redis.get<T>(key);
      } catch {
        // fall through to in-memory cache
      }
    }
    const entry = memory.get(key) as CacheEntry<T> | undefined;
    if (!entry) return null;
    if (entry.expiresAt < Date.now()) {
      memory.delete(key);
      return null;
    }
    return entry.value;
  },

  async set<T>(key: string, value: T, ttlSeconds = 600): Promise<void> {
    if (redis) {
      try {
        await redis.set(key, value, { ex: ttlSeconds });
        return;
      } catch {
        // fall through
      }
    }
    if (memory.size >= MAX_MEMORY_ENTRIES) {
      const oldest = memory.keys().next().value;
      if (oldest) memory.delete(oldest);
    }
    memory.set(key, { value, expiresAt: Date.now() + ttlSeconds * 1000 });
  },

  backend(): "upstash" | "memory" {
    return redis ? "upstash" : "memory";
  },
};
