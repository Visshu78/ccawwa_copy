const BASE_COUNT = 1;
const NAMESPACE = "ccawwa-central-command-visshu78";
const KEY = "visits_v2";

async function getRedisCount(url, token, peek) {
  const endpoint = peek ? `${url}/get/ccawwa_visits_v2` : `${url}/incr/ccawwa_visits_v2`;
  const resp = await fetch(endpoint, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!resp.ok) throw new Error("Redis error");
  const data = await resp.json();
  const raw = parseInt(data.result, 10) || 0;
  return BASE_COUNT + Math.max(0, raw - 1);
}

async function getAbacusCount(peek) {
  const action = peek ? "get" : "hit";
  const resp = await fetch(
    `https://abacus.jasoncameron.dev/${action}/${NAMESPACE}/${KEY}`,
    { headers: { Accept: "application/json" } }
  );
  if (!resp.ok) throw new Error("Counter service error");
  const data = await resp.json();
  const raw = typeof data.value === "number" ? data.value : 0;
  return BASE_COUNT + Math.max(0, raw - 1);
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
  res.setHeader("Access-Control-Allow-Origin", "*");

  const peek = req.query && (req.query.peek === "1" || req.query.peek === "true");

  try {
    const kvUrl = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
    const kvToken = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;

    const count =
      kvUrl && kvToken
        ? await getRedisCount(kvUrl, kvToken, peek)
        : await getAbacusCount(peek);

    return res.status(200).json({ count, source: kvUrl ? "redis" : "global" });
  } catch (err) {
    return res.status(200).json({ count: BASE_COUNT, source: "fallback" });
  }
}
