type RateLimitWindow = {
  count: number;
  resetAt: number;
};

const rateLimitStore = new Map<string, RateLimitWindow>();

export function checkRateLimit(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  if (rateLimitStore.size > 10_000) for (const [k, w] of rateLimitStore) if (w.resetAt <= now) rateLimitStore.delete(k);
  const current = rateLimitStore.get(key);

  if (!current || current.resetAt <= now) {
    const next = { count: 1, resetAt: now + windowMs };
    rateLimitStore.set(key, next);
    return {
      allowed: true,
      remaining: limit - 1,
      resetAt: next.resetAt,
      retryAfterSeconds: Math.ceil(windowMs / 1000),
    };
  }

  if (current.count >= limit) {
    return {
      allowed: false,
      remaining: 0,
      resetAt: current.resetAt,
      retryAfterSeconds: Math.max(1, Math.ceil((current.resetAt - now) / 1000)),
    };
  }

  current.count += 1;
  rateLimitStore.set(key, current);

  return {
    allowed: true,
    remaining: Math.max(0, limit - current.count),
    resetAt: current.resetAt,
    retryAfterSeconds: Math.max(1, Math.ceil((current.resetAt - now) / 1000)),
  };
}
