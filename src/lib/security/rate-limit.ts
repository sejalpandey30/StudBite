const globalBucket = globalThis as unknown as {
  __studbiteRateLimit?: Map<string, number[]>;
};

export function checkRateLimit(params: {
  key: string;
  limit: number;
  windowMs: number;
}): { allowed: boolean; remaining: number; resetInSeconds: number } {
  if (!globalBucket.__studbiteRateLimit) {
    globalBucket.__studbiteRateLimit = new Map();
  }

  const now = Date.now();
  const cutoff = now - params.windowMs;
  const timestamps = (globalBucket.__studbiteRateLimit.get(params.key) ?? []).filter(
    (ts) => ts > cutoff
  );

  if (timestamps.length >= params.limit) {
    const oldest = timestamps[0] ?? now;
    return {
      allowed: false,
      remaining: 0,
      resetInSeconds: Math.max(1, Math.ceil((oldest + params.windowMs - now) / 1000)),
    };
  }

  timestamps.push(now);
  globalBucket.__studbiteRateLimit.set(params.key, timestamps);

  return {
    allowed: true,
    remaining: params.limit - timestamps.length,
    resetInSeconds: Math.ceil(params.windowMs / 1000),
  };
}
