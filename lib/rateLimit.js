import { kv } from '@vercel/kv';

const memoryCounters = new Map();
const memoryBans = new Map();

export const RATE_SCOPES = {
  html: { limit: 120, windowSec: 60 },
  api_read: { limit: 90, windowSec: 60 },
  api_translate: { limit: 12, windowSec: 60 },
  api_write: { limit: 40, windowSec: 60 },
  api_admin_login: { limit: 15, windowSec: 60 },
  api_admin_write: { limit: 20, windowSec: 60 },
  api_cloudinary: { limit: 30, windowSec: 60 },
  api_visitors: { limit: 30, windowSec: 60 },
  api_blog_view: { limit: 45, windowSec: 60 },
};

const ABUSE_THRESHOLD = 8;
const ABUSE_WINDOW_SEC = 300;
const BAN_DURATION_SEC = 5 * 60;

function memoryIncr(key, ttlSec) {
  const now = Date.now();
  const entry = memoryCounters.get(key);
  if (!entry || entry.expiresAt <= now) {
    memoryCounters.set(key, { count: 1, expiresAt: now + ttlSec * 1000 });
    return 1;
  }
  entry.count += 1;
  return entry.count;
}

async function incrWithExpiry(key, ttlSec) {
  try {
    const count = await kv.incr(key);
    if (count === 1) {
      await kv.expire(key, ttlSec);
    }
    return count;
  } catch {
    return memoryIncr(key, ttlSec);
  }
}

async function isBanned(ip) {
  const banKey = `ban:${ip}`;
  try {
    const banned = await kv.get(banKey);
    return Boolean(banned);
  } catch {
    const entry = memoryBans.get(ip);
    return Boolean(entry && entry > Date.now());
  }
}

async function recordAbuse(ip) {
  const window = Math.floor(Date.now() / 1000 / ABUSE_WINDOW_SEC);
  const abuseKey = `abuse:${ip}:${window}`;
  const count = await incrWithExpiry(abuseKey, ABUSE_WINDOW_SEC);
  if (count >= ABUSE_THRESHOLD) {
    try {
      await kv.set(`ban:${ip}`, '1', { ex: BAN_DURATION_SEC });
    } catch {
      memoryBans.set(ip, Date.now() + BAN_DURATION_SEC * 1000);
    }
  }
}

export async function checkRateLimit(scope, ip) {
  const safeIp = String(ip || 'unknown').slice(0, 64);
  const config = RATE_SCOPES[scope] || RATE_SCOPES.api_read;

  if (await isBanned(safeIp)) {
    return {
      allowed: false,
      banned: true,
      retryAfterSec: BAN_DURATION_SEC,
      limit: config.limit,
      remaining: 0,
    };
  }

  const window = Math.floor(Date.now() / 1000 / config.windowSec);
  const bucketKey = `rl:${scope}:${safeIp}:${window}`;
  const count = await incrWithExpiry(bucketKey, config.windowSec);
  const allowed = count <= config.limit;

  if (!allowed) {
    await recordAbuse(safeIp);
  }

  return {
    allowed,
    banned: false,
    retryAfterSec: config.windowSec,
    limit: config.limit,
    remaining: Math.max(0, config.limit - count),
  };
}
