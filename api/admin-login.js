import { verifySnapshotAdminRequest } from '../lib/adminSessionStore.js';
import { kv } from '@vercel/kv';
import { issueAdminSession, hasAdminAuthConfiguration } from '../lib/adminAuth.js';
import { getSavedAdminData, hasAdminPasswordConfiguration, verifyStoredPassword } from '../lib/adminCredentials.js';
import { guardApiRequest } from '../lib/apiSecurity.js';
import {
  applyFailedAttempt,
  applySuccessfulLogin,
  evaluateLockout,
  formatLockoutClock,
  formatLockoutDuration,
  parseLockoutState,
} from '../lib/adminLoginLockout.js';
import { getClientIpFromReq } from '../lib/requestSecurity.js';

const DATA_KEY = 'website_data';
const LOCKOUT_KEY_PREFIX = 'admin_login_lockout:';
const DEFAULT_ADMIN_USERNAME = 'admin';


const devLockoutMemory = new Map();

function lockoutStorageKey(ip) {
  return `${LOCKOUT_KEY_PREFIX}${ip}`;
}

async function readLockoutState(ip) {
  const key = lockoutStorageKey(ip);
  try {
    const raw = await kv.get(key);
    if (raw) {
      return typeof raw === 'string' ? parseLockoutState(JSON.parse(raw)) : parseLockoutState(raw);
    }
  } catch (err) {
    console.warn('admin-login lockout KV read:', err?.message || err);
  }
  return devLockoutMemory.get(key) || applySuccessfulLogin();
}

async function writeLockoutState(ip, state) {
  const key = lockoutStorageKey(ip);
  const payload = JSON.stringify(state);
  try {
    await kv.set(key, payload, { ex: 60 * 60 * 24 });
    devLockoutMemory.set(key, state);
    return;
  } catch (err) {
    console.warn('admin-login lockout KV write:', err?.message || err);
  }
  devLockoutMemory.set(key, state);
}

function buildStatusPayload(state, now = Date.now()) {
  const status = evaluateLockout(state, now);
  return {
    locked: status.locked,
    remainingMs: status.remainingMs,
    failedCount: status.failedCount,
    attemptsRemaining: status.attemptsRemaining,
    maxAttempts: status.maxAttempts,
    remainingLabel: status.locked ? formatLockoutDuration(status.remainingMs) : '',
    remainingClock: status.locked ? formatLockoutClock(status.remainingMs) : '',
  };
}

function respondLockout(res, status) {
  return res.status(429).json({
    success: false,
    locked: true,
    error: `Đăng nhập tạm khóa. Thử lại sau ${status.remainingLabel}.`,
    ...status,
  });
}

export default async function handler(req, res) {
  const guard = await guardApiRequest(req, res, {
    scope: req.method === 'GET' ? 'api_read' : 'api_admin_login',
    methods: ['GET', 'POST'],
    maxBodyBytes: 4096,
  });
  if (guard.handled) return;

  const ip = getClientIpFromReq(req);
  const now = Date.now();

  try {
    if (req.method === 'GET') {
      if (String(req.url || '').includes('session=1')) {
        res.setHeader('Cache-Control', 'no-store');
        const authenticated = await verifySnapshotAdminRequest(req, await getSavedAdminData());
        // This endpoint reports session state; an absent session is not an API failure.
        return res.status(200).json({ success: true, authenticated });
      }
      const state = await readLockoutState(ip);
      const evaluated = evaluateLockout(state, now);
      if (evaluated.expired) {
        await writeLockoutState(ip, applySuccessfulLogin());
      }
      const fresh = evaluated.expired ? applySuccessfulLogin() : state;
      return res.status(200).json({
        success: true,
        ...buildStatusPayload(fresh, now),
      });
    }

    if (req.method === 'POST') {
      let state = await readLockoutState(ip);
      let status = evaluateLockout(state, now);

      if (status.expired) {
        state = applySuccessfulLogin();
        status = evaluateLockout(state, now);
      }

      if (status.locked) {
        return respondLockout(res, buildStatusPayload(state, now));
      }

      const username = String(req.body?.username || '').trim();
      const password = String(req.body?.password || '');
      // Fail closed: no credentials/session secret should never mean a default login.
      const storedData = await getSavedAdminData();
      if (!hasAdminAuthConfiguration() || !hasAdminPasswordConfiguration(storedData)) {
        return res.status(503).json({ success: false, error: 'Chưa cấu hình bảo mật Admin trên server.' });
      }
      const valid = username === DEFAULT_ADMIN_USERNAME && verifyStoredPassword(password, storedData);

      if (valid) {
        await writeLockoutState(ip, applySuccessfulLogin());
        issueAdminSession(req, res, storedData);
        return res.status(200).json({
          success: true,
          authenticated: true,
          locked: false,
          failedCount: 0,
          attemptsRemaining: 5,
          maxAttempts: 5,
        });
      }

      state = applyFailedAttempt(state, now);
      await writeLockoutState(ip, state);
      status = buildStatusPayload(state, now);

      if (status.locked) {
        return respondLockout(res, status);
      }

      return res.status(401).json({
        success: false,
        authenticated: false,
        locked: false,
        error: `Sai tài khoản hoặc mật khẩu. Còn ${status.attemptsRemaining} lần thử.`,
        ...status,
      });
    }

    return res.status(405).json({ success: false, error: 'Method not allowed' });
  } catch (error) {
    console.error('admin-login error:', error);
    return res.status(500).json({
      success: false,
      error: 'Không thể xác thực đăng nhập. Vui lòng thử lại.',
    });
  }
}
