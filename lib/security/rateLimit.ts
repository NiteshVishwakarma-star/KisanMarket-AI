import { NextRequest, NextResponse } from 'next/server';

interface RateLimitEntry {
  timestamps: number[];
}

interface RateLimitOptions {
  /** Unique bucket key prefix (e.g. 'crop-analysis', 'voice-assistant') */
  bucket: string;
  /** Maximum requests allowed within windowMs */
  limit: number;
  /** Window size in milliseconds */
  windowMs: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: number;
  retryAfterSeconds: number;
}

const store = new Map<string, RateLimitEntry>();
const usageStats = new Map<string, { total: number; blocked: number; lastRequestAt: number }>();

const MAX_STORE_KEYS = 2000;

function cleanupExpired(now: number, maxAgeMs: number): void {
  if (store.size < MAX_STORE_KEYS / 2) return;
  for (const [key, entry] of store.entries()) {
    const fresh = entry.timestamps.filter((t) => now - t < maxAgeMs);
    if (fresh.length === 0) {
      store.delete(key);
    } else {
      entry.timestamps = fresh;
    }
  }
}

export function getClientIdentifier(request: NextRequest): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    const firstIp = forwarded.split(',')[0]?.trim();
    if (firstIp) return firstIp;
  }
  const realIp = request.headers.get('x-real-ip')?.trim();
  if (realIp) return realIp;
  const userAgent = request.headers.get('user-agent') || 'unknown';
  return `local:${userAgent.slice(0, 48)}`;
}

export function checkRateLimit(
  request: NextRequest,
  options: RateLimitOptions
): RateLimitResult {
  const now = Date.now();
  cleanupExpired(now, options.windowMs);

  const clientId = getClientIdentifier(request);
  const key = `${options.bucket}:${clientId}`;
  const entry = store.get(key) || { timestamps: [] };
  const windowStart = now - options.windowMs;

  entry.timestamps = entry.timestamps.filter((t) => t > windowStart);

  const stat = usageStats.get(options.bucket) || {
    total: 0,
    blocked: 0,
    lastRequestAt: now,
  };
  stat.total += 1;
  stat.lastRequestAt = now;

  if (entry.timestamps.length >= options.limit) {
    const oldest = entry.timestamps[0] ?? now;
    const resetAt = oldest + options.windowMs;
    const retryAfterSeconds = Math.max(1, Math.ceil((resetAt - now) / 1000));
    stat.blocked += 1;
    usageStats.set(options.bucket, stat);
    store.set(key, entry);
    return {
      allowed: false,
      remaining: 0,
      resetAt,
      retryAfterSeconds,
    };
  }

  entry.timestamps.push(now);
  store.set(key, entry);
  usageStats.set(options.bucket, stat);

  return {
    allowed: true,
    remaining: Math.max(0, options.limit - entry.timestamps.length),
    resetAt: now + options.windowMs,
    retryAfterSeconds: 0,
  };
}

export function rateLimitExceededResponse(result: RateLimitResult): NextResponse {
  return NextResponse.json(
    {
      error: 'Too many requests. Please wait a moment before trying again.',
      retryAfterSeconds: result.retryAfterSeconds,
    },
    {
      status: 429,
      headers: {
        'Retry-After': String(result.retryAfterSeconds),
        'X-RateLimit-Remaining': '0',
        'X-RateLimit-Reset': String(Math.ceil(result.resetAt / 1000)),
      },
    }
  );
}

export function getRateLimitUsageSnapshot(): Record<
  string,
  { total: number; blocked: number; lastRequestAt: number }
> {
  return Object.fromEntries(usageStats.entries());
}

export function resetRateLimitStoreForTests(): void {
  store.clear();
  usageStats.clear();
}
