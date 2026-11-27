const buckets = new Map<string, { count: number; expires: number }>();
export function rateLimit(request: Request): Response | null {
  const now = Date.now();
  for (const [ip, bucket] of buckets) if (bucket.expires <= now) buckets.delete(ip);
  // Forwarded headers are meaningful only behind a trusted proxy that overwrites them.
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown";
  let bucket = buckets.get(ip);
  if (!bucket) { bucket = { count: 0, expires: now + 60000 }; buckets.set(ip, bucket); }
  bucket.count++;
  return bucket.count > 60 ? Response.json({ error: "Too many requests" }, { status: 429 }) : null;
}
export function resetRateLimit() { buckets.clear(); }
