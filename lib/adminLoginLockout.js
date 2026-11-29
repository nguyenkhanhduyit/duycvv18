/** Brute-force protection for admin login — 5 fails → lock 5 phút từ lần sai cuối; đăng nhập đúng reset. */

export const MAX_FAILED_ATTEMPTS = 5;
export const LOCK_DURATION_MS = 5 * 60 * 1000;

export function createEmptyLockoutState() {
  return { failedCount: 0, lockedUntil: 0, lastFailedAt: 0 };
}

export function parseLockoutState(raw) {
  if (!raw || typeof raw !== 'object') return createEmptyLockoutState();
  return {
    failedCount: Math.max(0, Number(raw.failedCount) || 0),
    lockedUntil: Math.max(0, Number(raw.lockedUntil) || 0),
    lastFailedAt: Math.max(0, Number(raw.lastFailedAt) || 0),
  };
}

/** @returns {{ locked: boolean, remainingMs: number, failedCount: number, attemptsRemaining: number, maxAttempts: number, expired?: boolean }} */
export function evaluateLockout(state, now = Date.now()) {
  const s = parseLockoutState(state);

  if (s.failedCount >= MAX_FAILED_ATTEMPTS && s.lockedUntil > now) {
    return {
      locked: true,
      remainingMs: s.lockedUntil - now,
      failedCount: s.failedCount,
      attemptsRemaining: 0,
      maxAttempts: MAX_FAILED_ATTEMPTS,
    };
  }

  if (s.failedCount >= MAX_FAILED_ATTEMPTS && s.lockedUntil > 0 && s.lockedUntil <= now) {
    return {
      locked: false,
      remainingMs: 0,
      failedCount: 0,
      attemptsRemaining: MAX_FAILED_ATTEMPTS,
      maxAttempts: MAX_FAILED_ATTEMPTS,
      expired: true,
    };
  }

  return {
    locked: false,
    remainingMs: 0,
    failedCount: s.failedCount,
    attemptsRemaining: Math.max(0, MAX_FAILED_ATTEMPTS - s.failedCount),
    maxAttempts: MAX_FAILED_ATTEMPTS,
  };
}

export function applyFailedAttempt(state, now = Date.now()) {
  let s = parseLockoutState(state);
  const status = evaluateLockout(s, now);

  if (status.expired) {
    s = createEmptyLockoutState();
  }

  const lockedNow = evaluateLockout(s, now);
  if (lockedNow.locked) {
    s.lastFailedAt = now;
    s.lockedUntil = now + LOCK_DURATION_MS;
    return s;
  }

  s.failedCount += 1;
  s.lastFailedAt = now;
  if (s.failedCount >= MAX_FAILED_ATTEMPTS) {
    s.lockedUntil = now + LOCK_DURATION_MS;
  }
  return s;
}

export function applySuccessfulLogin() {
  return createEmptyLockoutState();
}

export function formatLockoutDuration(ms) {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const hours = Math.floor(totalSec / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  if (hours > 0) {
    return `${hours} giờ ${minutes} phút`;
  }
  if (minutes > 0) {
    return `${minutes} phút ${seconds} giây`;
  }
  return `${seconds} giây`;
}

/** Đồng hồ đếm ngược dạng MM:SS hoặc HH:MM:SS cho giao diện khóa đăng nhập. */
export function formatLockoutClock(ms) {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const hours = Math.floor(totalSec / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  const pad = (n) => String(n).padStart(2, '0');
  if (hours > 0) {
    return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
  }
  return `${pad(minutes)}:${pad(seconds)}`;
}
