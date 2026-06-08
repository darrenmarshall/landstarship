// Serverless proxy for 15-min intraday candles (TSLA or SPCE).
//
// Caching strategy (two layers):
//   1. Upstash Redis — one Twelve Data API call per 5 min globally across all users/regions
//   2. Vercel edge CDN — serves cached response at the edge for 60s
//
// Required env var: TWELVE_DATA_KEY
// Redis reuses the same UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN as the leaderboard.

const ALLOWED_SYMBOLS = new Set(['TSLA', 'SPCE']);
const CACHE_TTL = 300; // seconds — matches the Vercel edge s-maxage

function getRedisConfig() {
  const url   = process.env.UPSTASH_REDIS_REST_URL  || process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  return { url, token };
}

async function redisCmd(url, token, ...args) {
  const r = await fetch(url, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(args),
  });
  const { result, error } = await r.json();
  if (error) throw new Error(error);
  return result;
}

async function fetchTwelveData(symbol) {
  const key = process.env.TWELVE_DATA_KEY;
  if (!key) throw new Error('TWELVE_DATA_KEY not set');

  // outputsize=40 ensures we always have a full trading day even on long sessions
  const url = `https://api.twelvedata.com/time_series?symbol=${symbol}&interval=15min&outputsize=40&apikey=${key}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Twelve Data ${res.status}`);
  const data = await res.json();

  if (data.status === 'error' || !data.values?.length) {
    throw new Error(data.message || 'no values in Twelve Data response');
  }

  // values arrive newest-first — group by the most recent trading date
  const mostRecentDate = data.values[0].datetime.slice(0, 10);
  const candles = data.values
    .filter(v => v.datetime.startsWith(mostRecentDate))
    .reverse() // put into chronological order
    .map(v => ({
      open:  parseFloat(v.open),
      high:  parseFloat(v.high),
      low:   parseFloat(v.low),
      close: parseFloat(v.close),
    }));

  if (candles.length < 3) throw new Error('too few candles for current trading session');
  return candles;
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  if (req.method === 'OPTIONS') return res.status(200).end();

  const symbol = ((req.query && req.query.symbol) || 'TSLA').toUpperCase();
  if (!ALLOWED_SYMBOLS.has(symbol)) {
    return res.status(400).json({ error: 'invalid symbol' });
  }

  const cacheKey = `stock:${symbol.toLowerCase()}:15m`;
  const { url: redisUrl, token: redisToken } = getRedisConfig();

  // Layer 1: check Redis cache — serves all users until TTL expires
  if (redisUrl && redisToken) {
    try {
      const cached = await redisCmd(redisUrl, redisToken, 'GET', cacheKey);
      if (cached) {
        console.log(`stock cache hit: ${symbol}`);
        res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate=120');
        return res.json(JSON.parse(cached));
      }
    } catch (e) {
      console.warn('Redis GET failed:', e.message);
    }
  }

  // Layer 2: cache miss — hit Twelve Data
  let candles;
  try {
    candles = await fetchTwelveData(symbol);
    console.log(`Twelve Data: ${candles.length} candles fetched for ${symbol}`);
  } catch (e) {
    console.error('Twelve Data failed:', e.message);
    return res.status(502).json({ error: 'Failed to fetch stock data', detail: e.message });
  }

  // Write back to Redis with TTL
  if (redisUrl && redisToken) {
    try {
      await redisCmd(redisUrl, redisToken, 'SET', cacheKey, JSON.stringify(candles), 'EX', CACHE_TTL);
      console.log(`Cached ${candles.length} candles for ${symbol} (${CACHE_TTL}s)`);
    } catch (e) {
      console.warn('Redis SET failed:', e.message);
    }
  }

  res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate=120');
  return res.json(candles);
}
