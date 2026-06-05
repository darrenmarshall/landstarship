// Leaderboard using Upstash Redis REST API (no SDK required).
// Set UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN in Vercel project env vars.
// Add Upstash via Vercel Marketplace: vercel.com/marketplace?search=upstash

const KEY = 'lb:v1';

function getRedisConfig() {
  const url   = process.env.UPSTASH_REDIS_REST_URL  || process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  return { url, token };
}

async function redis(url, token, ...args) {
  const r = await fetch(url, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(args),
  });
  const { result, error } = await r.json();
  if (error) throw new Error(error);
  return result;
}

function parseMembers(members) {
  if (!Array.isArray(members)) return [];
  return members
    .map(m => { try { return JSON.parse(m); } catch { return null; } })
    .filter(Boolean);
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();

  const { url, token } = getRedisConfig();
  if (!url || !token) {
    if (req.method === 'GET') return res.json([]);
    return res.status(503).json({ error: 'Leaderboard backend not configured' });
  }

  try {
    if (req.method === 'GET') {
      const members = await redis(url, token, 'ZRANGE', KEY, 0, 9, 'REV');
      return res.json(parseMembers(members));
    }

    if (req.method === 'POST') {
      const { name, score, time, surface } = req.body ?? {};
      if (!name || typeof score !== 'number') {
        return res.status(400).json({ error: 'Missing required fields' });
      }
      const safeName = String(name)
        .replace(/[^A-Z0-9]/gi, '')
        .toUpperCase()
        .slice(0, 3)
        .padEnd(3, '_');
      const member = JSON.stringify({
        name: safeName,
        score,
        time,
        surface: surface || 'earth',
        ts: new Date().toISOString(),
      });
      await redis(url, token, 'ZADD', KEY, score, member);
      await redis(url, token, 'ZREMRANGEBYRANK', KEY, 0, -101); // keep top 100
      const members = await redis(url, token, 'ZRANGE', KEY, 0, 9, 'REV');
      return res.json(parseMembers(members));
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('Leaderboard error:', err.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
}
