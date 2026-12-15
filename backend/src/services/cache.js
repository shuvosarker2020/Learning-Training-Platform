import { createClient } from 'redis';
import { env } from '../config/env.js';

let redisClient = null;
let redisConnected = false;
const memoryCache = new Map();
const MAX_MEMORY_ENTRIES = 1000;

export async function initCache() {
  if (!env.redisUrl && !env.redisHost) {
    return 'memory';
  }
  try {
    const url = env.redisUrl || `redis://${env.redisPassword ? `:${encodeURIComponent(env.redisPassword)}@` : ''}${env.redisHost}:${env.redisPort}`;
    redisClient = createClient({
      url,
      socket: {
        connectTimeout: 3000,
        reconnectStrategy: (retries) => (retries > 3 ? false : Math.min(retries * 200, 1000)),
      },
    });
    redisClient.on('error', () => {
      redisConnected = false;
    });
    await redisClient.connect();
    redisConnected = true;
    return 'redis';
  } catch (err) {
    console.warn(`Redis unavailable (${err.message}); using bounded in-memory cache.`);
    redisClient = null;
    redisConnected = false;
    return 'memory';
  }
}

export async function cacheGet(key) {
  if (redisConnected && redisClient) {
    try {
      const val = await redisClient.get(key);
      return val ? JSON.parse(val) : null;
    } catch {
      // fall through to memory cache
    }
  }
  const entry = memoryCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    memoryCache.delete(key);
    return null;
  }
  return entry.value;
}

export async function cacheSet(key, value, ttlSeconds = 300) {
  if (redisConnected && redisClient) {
    try {
      await redisClient.set(key, JSON.stringify(value), { EX: ttlSeconds });
      return;
    } catch {
      // fall through
    }
  }
  if (memoryCache.size >= MAX_MEMORY_ENTRIES) {
    const oldestKey = memoryCache.keys().next().value;
    if (oldestKey) memoryCache.delete(oldestKey);
  }
  memoryCache.set(key, {
    value,
    expiresAt: Date.now() + ttlSeconds * 1000,
  });
}

export async function cacheDel(key) {
  if (redisConnected && redisClient) {
    try {
      await redisClient.del(key);
    } catch {
      // ignore
    }
  }
  memoryCache.delete(key);
}

export function getCacheHealth() {
  return {
    backend: redisConnected ? 'redis' : 'memory',
    connected: redisConnected,
    entriesInMemory: memoryCache.size,
  };
}

export async function closeCache() {
  if (redisClient) {
    await redisClient.quit().catch(() => {});
    redisClient = null;
    redisConnected = false;
  }
  memoryCache.clear();
}
