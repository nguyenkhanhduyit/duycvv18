/** Non-browser regression checks: JavaScript/JSX parse, CSS parse, routing and security invariants. */
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { dirname } from 'node:path';
import { execFileSync } from 'node:child_process';
import { hashAdminPassword, verifyStoredPassword } from '../lib/adminCredentials.js';
import { hasAdminAuthConfiguration, issueAdminSession, verifyAdminRequest, clearAdminSession } from '../lib/adminAuth.js';

const base = join(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
let ts;
try { ts = require('typescript'); }
catch {
  try { ts = require(join(execFileSync('npm', ['root', '-g'], { encoding: 'utf8' }).trim(), 'typescript')); }
  catch { throw new Error('Cần cài TypeScript cho script kiểm thử: npm install --global typescript'); }
}
const postcss = require('postcss');
let checkedJS = 0;
let checkedCSS = 0;
function listFiles(root) {
  return readdirSync(root, { withFileTypes: true }).flatMap((entry) => {
    const path = join(root, entry.name);
    if (entry.isDirectory() && !['node_modules', 'dist', '.git'].includes(entry.name)) return listFiles(path);
    return entry.isFile() ? [path] : [];
  });
}
const all = ['src', 'api', 'lib', 'scripts'].flatMap((part) => listFiles(join(base, part)));
const errors = [];
for (const file of all) {
  const src = readFileSync(file, 'utf8');
  const rel = relative(base, file);
  if (/\.(js|jsx|mjs|cjs)$/.test(file)) {
    const parsed = ts.createSourceFile(file, src, ts.ScriptTarget.Latest, true, file.endsWith('.jsx') ? ts.ScriptKind.JSX : ts.ScriptKind.JS);
    checkedJS++;
    if (parsed.parseDiagnostics.length) errors.push(`${rel}: ${parsed.parseDiagnostics.map((e) => ts.flattenDiagnosticMessageText(e.messageText, '\n')).join('; ')}`);
  }
  if (file.endsWith('.css')) {
    try { postcss.parse(src, { from: file }); checkedCSS++; }
    catch (error) { errors.push(`${rel}: ${error.message}`); }
  }
}
assert.deepEqual(errors, [], 'Every authored JS/JSX/MJS and CSS file must parse');
const read = (path) => readFileSync(join(base, path), 'utf8');
for (const component of [
  'src/components/home/ServicesSection.jsx',
  'src/components/home/BenefitsSection.jsx',
  'src/components/home/PortfolioSection.jsx',
  'src/components/home/TestimonialsSection.jsx',
  'src/components/home/BlogPreviewSection.jsx',
  'src/pages/BlogPage.jsx',
]) assert.match(read(component), /<MobileCarousel\b/, `Carousel missing: ${component}`);
const vercel = JSON.parse(read('vercel.json'));
for (const route of ['admin-login', 'admin-password', 'admin-logout', 'cloudinary-sign', 'data', 'site-lock']) {
  assert.ok(vercel.rewrites.some((entry) => entry.source === `/api/${route}`), `Missing Vercel rewrite /api/${route}`);
}
assert.doesNotMatch(read('src/components/layout/Footer.jsx'), /Bảo Mật SSL|Google Partner|Top Rated/);
assert.doesNotMatch(read('api/cloudinary-sign.js'), /REPLACE_ME_TEST_ONLY/);
assert.doesNotMatch(read('src/admin/services/adminCore.js'), /REPLACE_ME_TEST_ONLY/);
assert.match(read('api/data.js'), /delete exposed\.settings\.adminPassword/);
assert.match(read('api/data.js'), /KV_SAVE_FAILED/);
assert.match(read('src/components/admin/RichTextEditor.jsx'), /source|preview/);
assert.match(read('src/utils/sanitizeHtml.js'), /DROP_SUBTREE/);
const existing = process.env.ADMIN_SESSION_SECRET;
process.env.ADMIN_SESSION_SECRET = 'test-secret-only-for-automated-syntax-audit-1234567';
try {
  assert.ok(hasAdminAuthConfiguration());
  const req = { headers: { 'x-forwarded-proto': 'https' } };
  const stored = {};
  const res = { setHeader(key, value) { stored[key] = value; } };
  assert.ok(issueAdminSession(req, res));
  assert.match(stored['Set-Cookie'], /HttpOnly.*SameSite=Strict/);
  const cookie = stored['Set-Cookie'].split(';')[0];
  assert.equal(verifyAdminRequest({ headers: { cookie } }), true);
  assert.equal(verifyAdminRequest({ headers: { cookie: cookie.replace(/.$/, 'X') } }), false);
  clearAdminSession(req, res);
  assert.match(stored['Set-Cookie'], /Max-Age=0/);
} finally {
  if (existing === undefined) delete process.env.ADMIN_SESSION_SECRET;
  else process.env.ADMIN_SESSION_SECRET = existing;
}
const candidatePassword = 'A random safe example passphrase 123!';
const hash = hashAdminPassword(candidatePassword);
assert.ok(verifyStoredPassword(candidatePassword, { settings: { adminPasswordHash: hash } }));
assert.equal(verifyStoredPassword('invalid', { settings: { adminPasswordHash: hash } }), false);
assert.equal(verifyStoredPassword('anything', { settings: {} }), false);
console.log(`PASS: ${checkedJS} authored JS/JSX/MJS/CJS files parsed; ${checkedCSS} CSS files parsed.`);
console.log('PASS: 6 carousel regions, 6 Vercel API rewrites, footer/editor/credential checks.');
console.log('PASS: signed session cookie, cookie invalidation, password scrypt hash tests.');
console.log('NOT RUN: production Vite build, browser/mobile E2E, Vercel KV/Cloudinary integration, Lighthouse/SEO field testing.');
