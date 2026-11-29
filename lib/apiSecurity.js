import { verifyCurrentAdminRequest } from './adminSessionStore.js';
import { checkRateLimit } from './rateLimit.js';
import {
  applyCorsHeaders,
  applySecurityHeaders,
  getClientIpFromReq,
  isBodyTooLarge,
  resolveAllowedOrigins,
} from './requestSecurity.js';

export async function guardApiRequest(req, res, options = {}) {
  const {
    scope = 'api_read',
    methods = ['GET'],
    requireAdminToken = false,
    maxBodyBytes = 512_000,
    corsMethods,
  } = options;

  applySecurityHeaders(res);
  applyCorsHeaders(req, res, corsMethods || methods);

  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return { handled: true };
  }

  // Cookie-backed admin writes must originate from the same site.
  // Missing Origin is supported for same-origin tools/older clients that omit it.
  if (req.method !== 'GET' && req.method !== 'HEAD' && req.headers?.origin) {
    const origin = String(req.headers.origin).replace(/\/$/, '');
    if (!resolveAllowedOrigins().includes(origin)) {
      res.status(403).json({ success: false, error: 'Cross-origin request denied' });
      return { handled: true };
    }
  }

  if (!methods.includes(req.method)) {
    res.status(405).json({ success: false, error: 'Method not allowed' });
    return { handled: true };
  }

  const ip = getClientIpFromReq(req);
  const rate = await checkRateLimit(scope, ip);
  if (!rate.allowed) {
    res.setHeader('Retry-After', String(rate.retryAfterSec));
    res.status(rate.banned ? 403 : 429).json({
      success: false,
      error: rate.banned ? 'Access temporarily blocked' : 'Too many requests',
      retryAfterSec: rate.retryAfterSec,
    });
    return { handled: true, ip };
  }

  let authorized = true;
  if (requireAdminToken) {
    try { authorized = await verifyCurrentAdminRequest(req); }
    catch { res.status(503).json({ success: false, error: 'Session storage unavailable' }); return { handled: true, ip }; }
  }
  if (!authorized) {
    res.status(401).json({ success: false, error: 'Unauthorized' });
    return { handled: true, ip };
  }

  if (['POST', 'PUT', 'PATCH'].includes(req.method) && isBodyTooLarge(req, maxBodyBytes)) {
    res.status(413).json({ success: false, error: 'Payload too large' });
    return { handled: true, ip };
  }

  return { handled: false, ip, rate };
}

export function withApiSecurity(handler, options) {
  return async (req, res) => {
    const guard = await guardApiRequest(req, res, options);
    if (guard.handled) return;
    return handler(req, res, guard);
  };
}
