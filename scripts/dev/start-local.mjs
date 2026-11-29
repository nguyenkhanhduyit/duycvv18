// Local-only launcher. Production/Vercel scripts remain unchanged.
import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { existsSync } from 'node:fs';
import net from 'node:net';

if (process.env.VERCEL === '1' || process.env.NODE_ENV === 'production') {
  throw new Error('dev:local is intended for local development only.');
}
const root = fileURLToPath(new URL('../../', import.meta.url));
const vite = fileURLToPath(new URL('../../node_modules/vite/bin/vite.js', import.meta.url));
if (!existsSync(vite)) {
  console.error('Vite not installed. Run npm install first.');
  process.exit(1);
}
const children = new Set();
let stopping = false;
function stop(code = 0) {
  if (stopping) return;
  stopping = true;
  for (const child of children) child.kill();
  process.exitCode = code;
}
process.on('SIGINT', () => stop());
process.on('SIGTERM', () => stop());
function launch(args, env, piped = false) {
  const child = spawn(process.execPath, args, { cwd: root, env, stdio: piped ? ['inherit', 'pipe', 'inherit'] : 'inherit' });
  children.add(child);
  child.on('error', err => { console.error(err.message); stop(1); });
  child.on('exit', code => { children.delete(child); if (!stopping) stop(code ?? 1); });
  return child;
}
// Fail safely if another service occupies the expected port. Do not kill it.
await new Promise((resolve, reject) => {
  const probe = net.createServer();
  probe.once('error', reject);
  probe.listen(3000, '127.0.0.1', () => probe.close(resolve));
}).catch(err => { console.error(`Cannot start local API on port 3000: ${err.code || err.message}. Stop the old local API or free the port.`); process.exit(1); });
const password = process.env.DUY_LOCAL_ADMIN_PASSWORD || randomBytes(18).toString('base64url');
const env = { ...process.env, NODE_ENV: 'development', PORT: '3000', ADMIN_SESSION_SECRET: randomBytes(48).toString('hex'), ADMIN_DEFAULT_PASSWORD: password };
// Do not pass cloud credentials to the offline API.
for (const name of Object.keys(env)) if (/^(KV_|UPSTASH_|CLOUDINARY_|REDIS_|VERCEL_|GOOGLE_TRANSLATE_)/.test(name)) delete env[name];
const api = launch(['scripts/dev/dev-stub-server.mjs'], env, true);
let buffer = '';
let started = false;
const timer = setTimeout(() => { if (!started && !stopping) { console.error('Local API startup timed out.'); stop(1); } }, 10000);
timer.unref();
api.stdout.on('data', data => {
  process.stdout.write(data);
  if (started || stopping) return;
  buffer += String(data);
  if (!buffer.includes('(local only, signed cookie sessions)')) return;
  started = true;
  clearTimeout(timer);
  console.log(`[dev-local] Admin username: admin\n[dev-local] Initial local password: ${password}\n[dev-local] A previously saved local password takes precedence. No production data is used.`);
  launch([vite, '--host', '127.0.0.1', '--port', '5173', '--strictPort'], { ...process.env, NODE_ENV: 'development' });
});
