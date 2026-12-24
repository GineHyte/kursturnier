type Bucket = { count: number; resetAt: number }

/** Small in-memory fixed-window limiter. Enough for one server process. */
export function createRateLimiter(limit: number, windowMs: number) {
  const buckets = new Map<string, Bucket>()
  return {
    /** Counts one attempt; false when the key is over its limit. */
    take(key: string, now = Date.now()): boolean {
      if (buckets.size > 5000) {
        for (const [k, b] of buckets) if (b.resetAt <= now) buckets.delete(k)
      }
      let bucket = buckets.get(key)
      if (!bucket || bucket.resetAt <= now) {
        bucket = { count: 0, resetAt: now + windowMs }
        buckets.set(key, bucket)
      }
      bucket.count += 1
      return bucket.count <= limit
    },
    reset(key: string) {
      buckets.delete(key)
    },
  }
}
