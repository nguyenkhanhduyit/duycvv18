const BLOCKED_PATH_PREFIXES = [
  '/.env',
  '/.git',
  '/wp-admin',
  '/wp-login',
  '/wp-content',
  '/xmlrpc.php',
  '/phpmyadmin',
  '/cgi-bin',
  '/.well-known/acme-challenge/../',
];

const BLOCKED_PATH_PATTERNS = [
  /\.\./,
  /\/\.\//,
  /<script/i,
  /union\s+select/i,
  /base64_decode/i,
  /eval\s*\(/i,
  /\/etc\/passwd/i,
];

const SUSPICIOUS_QUERY_PATTERNS = [
  /union\s+select/i,
  /<script/i,
  /javascript:/i,
  /base64_decode/i,
];

export const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'SAMEORIGIN',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'X-DNS-Prefetch-Control': 'off',
  'Cross-Origin-Opener-Policy': 'same-origin-allow-popups',
  'Cross-Origin-Resource-Policy': 'same-site',
};

export function resolveAllowedOrigins() {
  const origins = new Set([
    'http://localhost:5173',
    'http://localhost:3000',
    'http://127.0.0.1:5173',
  ]);

  const siteUrl = (process.env.SITE_URL || '').trim().replace(/\/$/, '');
  if (siteUrl) origins.add(siteUrl);

  const vercelUrl = (process.env.VERCEL_URL || '').trim();
  if (vercelUrl) origins.add(`https://${vercelUrl.replace(/^https?:\/\//, '')}`);

  origins.add('https://www.nguyenkhanhduyit.site');
  origins.add('https://nguyenkhanhduyit.site');

  return [...origins];
}

export function getClientIpFromRequest(request) {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    return forwarded.split(',')[0].trim().slice(0, 64);
  }
  return (request.headers.get('x-real-ip') || 'unknown').slice(0, 64);
}

export function getClientIpFromReq(req) {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim().slice(0, 64);
  }
  if (Array.isArray(forwarded) && forwarded[0]) {
    return String(forwarded[0]).trim().slice(0, 64);
  }
  return String(req.headers['x-real-ip'] || req.socket?.remoteAddress || 'unknown').slice(0, 64);
}

export function inspectWafRequest(url) {
  const pathname = url.pathname || '/';
  const lowerPath = pathname.toLowerCase();

  if (pathname.length > 2048 || (url.search && url.search.length > 4096)) {
    return { block: true, status: 414, reason: 'URI Too Long' };
  }

  for (const prefix of BLOCKED_PATH_PREFIXES) {
    if (lowerPath.startsWith(prefix.toLowerCase())) {
      return { block: true, status: 403, reason: 'Forbidden' };
    }
  }

  const haystack = `${pathname}${url.search || ''}`;
  for (const pattern of BLOCKED_PATH_PATTERNS) {
    if (pattern.test(haystack)) {
      return { block: true, status: 403, reason: 'Forbidden' };
    }
  }

  if (url.search) {
    for (const pattern of SUSPICIOUS_QUERY_PATTERNS) {
      if (pattern.test(url.search)) {
        return { block: true, status: 403, reason: 'Forbidden' };
      }
    }
  }

  return { block: false };
}

export function applySecurityHeaders(res) {
  for (const [key, value] of Object.entries(SECURITY_HEADERS)) {
    res.setHeader(key, value);
  }
}

export function applyCorsHeaders(req, res, methods = ['GET', 'POST', 'OPTIONS']) {
  const allowed = resolveAllowedOrigins();
  const origin = req.headers.origin;

  if (origin && allowed.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  } else if (!origin) {
    res.setHeader('Access-Control-Allow-Origin', allowed[0] || '*');
  }

  res.setHeader('Access-Control-Allow-Methods', methods.join(', '));
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Access-Control-Max-Age', '86400');
}

export function withSecurityHeaders(response, extra = {}) {
  const headers = new Headers(response.headers);
  for (const [key, value] of Object.entries(SECURITY_HEADERS)) {
    headers.set(key, value);
  }
  for (const [key, value] of Object.entries(extra)) {
    headers.set(key, value);
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

export function isBodyTooLarge(req, maxBytes = 512_000) {
  const length = Number.parseInt(req.headers['content-length'] || '0', 10);
  return Number.isFinite(length) && length > maxBytes;
}
