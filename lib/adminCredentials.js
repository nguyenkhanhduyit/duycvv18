import crypto from 'node:crypto';
import { kv } from '@vercel/kv';

const DATA_KEY = 'website_data';

export async function getSavedAdminData() {
  const raw = await kv.get(DATA_KEY);
  return raw ? (typeof raw === 'string' ? JSON.parse(raw) : raw) : null;
}

export function hashAdminPassword(value) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(value, salt, 64).toString('hex');
  return `scrypt:${salt}:${hash}`;
}

function equalPassword(a, b) {
  const aBuffer = crypto.createHash('sha256').update(String(a)).digest();
  const bBuffer = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(aBuffer, bBuffer);
}

export function verifyStoredPassword(password, storedData) {
  const saved = storedData?.settings || {};
  const hashed = saved.adminPasswordHash;
  if (typeof hashed === 'string' && hashed.startsWith('scrypt:')) {
    const [,salt,hash] = hashed.split(':');
    if (!/^[a-f0-9]{32}$/.test(salt || '') || !/^[a-f0-9]{128}$/.test(hash || '')) return false;
    const computed = crypto.scryptSync(String(password), salt, 64);
    return crypto.timingSafeEqual(computed, Buffer.from(hash, 'hex'));
  }
  const legacy = saved.adminPassword || process.env.ADMIN_DEFAULT_PASSWORD;
  return typeof legacy === 'string' && legacy.length > 0 && equalPassword(legacy, password);
}

export function hasAdminPasswordConfiguration(storedData) {
  const settings = storedData?.settings || {};
  return Boolean(settings.adminPasswordHash || settings.adminPassword || process.env.ADMIN_DEFAULT_PASSWORD);
}
