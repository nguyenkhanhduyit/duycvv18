// CDP driver để kiểm thử tương tác admin ở nhiều kích thước màn hình.
// Cách dùng: node scripts/audit/cdp-audit.mjs scripts/audit/audit-cases.json
// Mỗi case: { name, width, height, mobile, url, script, steps: [ {eval|click|wait} ], fullPage }
import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const PORT = 9333 + Math.floor(Math.random() * 200);

const profile = mkdtempSync(join(tmpdir(), 'cdp-prof-'));
const chrome = spawn(CHROME, [
  '--headless=new',
  '--disable-gpu',
  '--hide-scrollbars',
  '--no-first-run',
  '--no-default-browser-check',
  `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${profile}`,
  'about:blank',
], { stdio: 'ignore' });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function getWsUrl() {
  for (let i = 0; i < 60; i += 1) {
    try {
      const res = await fetch(`http://127.0.0.1:${PORT}/json/version`);
      const data = await res.json();
      if (data.webSocketDebuggerUrl) return data.webSocketDebuggerUrl;
    } catch { /* retry */ }
    await sleep(300);
  }
  throw new Error('Chrome CDP kh��ng khởi động');
}

class CDP {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(JSON.stringify(msg.error)));
        else resolve(msg.result);
      }
    });
  }

  send(method, params = {}, sessionId) {
    this.id += 1;
    const id = this.id;
    const payload = { id, method, params };
    if (sessionId) payload.sessionId = sessionId;
    this.ws.send(JSON.stringify(payload));
    return new Promise((resolve, reject) => this.pending.set(id, { resolve, reject }));
  }
}

const cases = JSON.parse(await (await import('node:fs/promises')).readFile(process.argv[2], 'utf8'));

const ws = new WebSocket(await getWsUrl());
await new Promise((r) => ws.addEventListener('open', r, { once: true }));
const cdp = new CDP(ws);
const { targetId } = await cdp.send('Target.createTarget', { url: 'about:blank' });
const { sessionId } = await cdp.send('Target.attachToTarget', { targetId, flatten: true });
const S = (m, p) => cdp.send(m, p, sessionId);

await S('Page.enable');
await S('Runtime.enable');

async function evaluate(expression) {
  const res = await S('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (res.exceptionDetails) throw new Error(JSON.stringify(res.exceptionDetails));
  return res.result.value;
}

const results = [];

for (const c of cases) {
  await S('Emulation.setDeviceMetricsOverride', {
    width: c.width,
    height: c.height,
    deviceScaleFactor: 1,
    mobile: !!c.mobile,
  });
  if (c.mobile) {
    await S('Emulation.setTouchEmulationEnabled', { enabled: true });
    await S('Emulation.setUserAgentOverride', {
      userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
    });
  }
  await S('Page.navigate', { url: c.url });
  await sleep(c.wait || 4000);

  const caseResult = { name: c.name, width: c.width, height: c.height, logs: [] };

  if (c.script) {
    try {
      caseResult.data = JSON.parse(await evaluate(c.script));
    } catch (e) {
      caseResult.data = { error: String(e) };
    }
  }

  for (const step of c.steps || []) {
    try {
      if (step.eval) {
        caseResult.logs.push({ step: step.label || step.eval.slice(0, 40), value: await evaluate(step.eval) });
      } else if (step.click) {
        const ok = await evaluate(`(() => { const e = document.querySelector(${JSON.stringify(step.click)}); if (!e) return 'NOT_FOUND'; e.click(); return 'CLICKED'; })()`);
        caseResult.logs.push({ step: `click ${step.click}`, value: ok });
        await sleep(step.wait || 700);
      } else if (step.goto) {
        await S('Page.navigate', { url: step.goto });
        await sleep(step.wait || 3000);
      } else if (step.wait) {
        await sleep(step.wait);
      }
    } catch (e) {
      caseResult.logs.push({ step: step.label || 'step', error: String(e) });
    }
  }

  if (c.finalScript) {
    try {
      caseResult.final = JSON.parse(await evaluate(c.finalScript));
    } catch (e) {
      caseResult.final = { error: String(e) };
    }
  }

  const shot = join(process.env.TEMP || '.', `cdp-${c.name}.png`);
  try {
    const { data: png } = await S('Page.captureScreenshot', { format: 'png', captureBeyondViewport: !!c.fullPage });
    writeFileSync(shot, Buffer.from(png, 'base64'));
    caseResult.shot = shot;
  } catch (e) {
    caseResult.shotError = String(e);
  }

  results.push(caseResult);
  await S('Emulation.clearDeviceMetricsOverride');
  await S('Emulation.setTouchEmulationEnabled', { enabled: false });
}

console.log(JSON.stringify(results, null, 1));
ws.close();
chrome.kill();
process.exit(0);
