import {
  applyFailedAttempt,
  applySuccessfulLogin,
  evaluateLockout,
  formatLockoutClock,
  formatLockoutDuration,
  LOCK_DURATION_MS,
  parseLockoutState,
} from '../../lib/adminLoginLockout.js';

const LOCAL_KEY = 'admin_login_lockout_v1';
const API_URL = '/api/admin-login';

function readLocalState() {
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    if (!raw) return applySuccessfulLogin();
    return parseLockoutState(JSON.parse(raw));
  } catch {
    return applySuccessfulLogin();
  }
}

function writeLocalState(state) {
  try {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(state));
  } catch {
    /* ignore quota */
  }
}

function toStatus(state, now = Date.now()) {
  const evaluated = evaluateLockout(state, now);
  if (evaluated.expired) {
    writeLocalState(applySuccessfulLogin());
  }
  const fresh = evaluated.expired ? applySuccessfulLogin() : state;
  const status = evaluateLockout(fresh, now);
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

function normalizeLockStatus(status) {
  if (!status?.locked) {
    return {
      ...status,
      locked: false,
      remainingMs: 0,
      remainingLabel: '',
      remainingClock: '',
    };
  }
  let remainingMs = Math.max(0, Number(status.remainingMs) || 0);
  if (remainingMs === 0 && !status.remainingLabel && !status.remainingClock) {
    remainingMs = LOCK_DURATION_MS;
  }
  return {
    ...status,
    locked: true,
    remainingMs,
    remainingLabel: status.remainingLabel || formatLockoutDuration(remainingMs),
    remainingClock: status.remainingClock || formatLockoutClock(remainingMs),
  };
}

async function fetchJson(url, options) {
  const res = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options?.headers || {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  return { res, data };
}

function syncLocalFromServer(data) {
  if (typeof data?.failedCount !== 'number') return;
  writeLocalState({
    failedCount: data.failedCount,
    lockedUntil: data.locked
      ? Date.now() + (data.remainingMs || 0)
      : 0,
    lastFailedAt: data.locked ? Date.now() : 0,
  });
}

/** @returns {Promise<{ locked: boolean, remainingMs: number, attemptsRemaining: number, remainingLabel: string }>} */
export async function fetchAdminLoginLockStatus() {
  try {
    const { res, data } = await fetchJson(API_URL, { method: 'GET' });
    if (res.ok && data?.success) {
      syncLocalFromServer(data);
      return normalizeLockStatus({
        locked: !!data.locked,
        remainingMs: data.remainingMs || 0,
        failedCount: data.failedCount || 0,
        attemptsRemaining: data.attemptsRemaining ?? 5,
        maxAttempts: data.maxAttempts ?? 5,
        remainingLabel: data.remainingLabel || '',
        remainingClock: data.remainingClock || '',
      });
    }
  } catch {
    /* fallback below */
  }
  return normalizeLockStatus(toStatus(readLocalState()));
}

/**
 * @returns {Promise<{ ok: boolean, locked?: boolean, error?: string, attemptsRemaining?: number, remainingLabel?: string, remainingMs?: number }>}
 */
export async function submitAdminLoginRequest(username, password) {
  try {
    const { res, data } = await fetchJson(API_URL, {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    });

    if (data?.authenticated) {
      writeLocalState(applySuccessfulLogin());
      return { ok: true };
    }

    if (data?.locked) {
      syncLocalFromServer(data);
      const lockStatus = normalizeLockStatus({
        locked: true,
        remainingMs: data.remainingMs || 0,
        remainingLabel: data.remainingLabel || '',
        remainingClock: data.remainingClock || '',
        attemptsRemaining: 0,
        failedCount: data.failedCount || 5,
        maxAttempts: data.maxAttempts ?? 5,
      });
      return {
        ok: false,
        locked: true,
        error: data.error || `Đăng nhập tạm khóa. Thử lại sau ${lockStatus.remainingLabel}.`,
        ...lockStatus,
      };
    }

    if (res.status === 429) {
      const retrySec = data.retryAfterSec || 60;
      return {
        ok: false,
        locked: false,
        error: `Quá nhiều yêu cầu. Thử lại sau ${retrySec} giây.`,
      };
    }

    if (res.status === 401 || data?.success === false) {
      syncLocalFromServer(data);
      return {
        ok: false,
        locked: false,
        error:
          data.error ||
          `Sai tài khoản hoặc mật khẩu. Còn ${data.attemptsRemaining ?? '?'} lần thử.`,
        attemptsRemaining: data.attemptsRemaining,
      };
    }

    return {
      ok: false,
      error: data.error || 'Không thể đăng nhập. Vui lòng thử lại.',
    };
  } catch {
    return { ok: false, error: 'Không kết nối được máy chủ xác thực. Vui lòng thử lại.' };
  }
}

/** Offline / dev fallback when API route is unavailable. */
function submitAdminLoginLocal(username, password) {
  const now = Date.now();
  let state = readLocalState();
  const status = evaluateLockout(state, now);

  if (status.expired) {
    state = applySuccessfulLogin();
  }

  const lockedBefore = evaluateLockout(state, now);
  if (lockedBefore.locked) {
    const s = toStatus(state, now);
    return {
      ok: false,
      locked: true,
      error: `Đăng nhập tạm khóa. Thử lại sau ${s.remainingLabel}.`,
      remainingMs: s.remainingMs,
      remainingLabel: s.remainingLabel,
      attemptsRemaining: 0,
    };
  }

  // Password check happens in adminCore after local fallback returns ok:false for wrong pwd
  // This path is only when API is down — caller still validates password.
  return { ok: false, useLocalValidation: true, state };
}

export function recordLocalFailedAttempt() {
  const next = applyFailedAttempt(readLocalState());
  writeLocalState(next);
  return toStatus(next);
}

export function clearLocalLockout() {
  writeLocalState(applySuccessfulLogin());
}

export { formatLockoutClock, formatLockoutDuration };
