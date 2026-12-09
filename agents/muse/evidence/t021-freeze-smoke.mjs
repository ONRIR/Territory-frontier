/**
 * Opens the measurement page from `file://` in a headless browser and prints what the page reported.
 *
 *   node agents/muse/evidence/t021-freeze-smoke.mjs [--page path/to/page.html] [--seconds 240]
 *
 * This is not the measurement. It answers one question the owner asked before he opens the page on his phone: does the
 * file run at all from a file manager, with no server? So it drives the page's own automatic run (`#run`) in a browser
 * that has no server behind it, waits for the page to write its report, and prints the report and any failure the page
 * recorded. The timings here are a desktop container's and are never quoted as the phone's; only the fact that the page
 * loaded, drew, decided and produced a report is read from this run.
 *
 * The page sets `document.title` to `done <cases> <failures>` when the automatic run finishes, which is the signal this
 * waits on. Nothing in the page exists for this script's benefit.
 */

import { spawn } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';

const HERE = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const option = (name, fallback) => {
  const index = args.indexOf(`--${name}`);
  return index === -1 ? fallback : args[index + 1];
};
const pagePath = resolve(option('page', join(HERE, 't021-freeze-page.html')));
const seconds = Number(option('seconds', 240));
const port = Number(option('port', 9333));

const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

const chrome = spawn('google-chrome', [
  '--headless=new',
  '--disable-gpu',
  '--no-sandbox',
  '--disable-dev-shm-usage',
  '--allow-file-access-from-files',
  '--window-size=393,852',
  `--remote-debugging-port=${port}`,
  `--user-data-dir=${mkdtempSync(join(tmpdir(), 'freeze-'))}`,
  `file://${pagePath}#run`,
], { stdio: ['ignore', 'pipe', 'pipe'] });

let stderr = '';
chrome.stderr.on('data', (chunk) => { stderr += String(chunk); });

/** The page target's WebSocket URL, once Chrome is listening. */
async function target() {
  const deadline = Date.now() + 20000;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(`http://127.0.0.1:${port}/json/list`);
      const targets = await response.json();
      const page = targets.find((entry) => entry.type === 'page' && String(entry.url).startsWith('file://'));
      if (page && page.webSocketDebuggerUrl) return page;
    } catch (error) {
      // Chrome is not listening yet; the loop's own deadline is the guard.
    }
    await sleep(200);
  }
  throw new Error(`no page target on port ${port}`);
}

/** One CDP call, resolved by its own id. */
function connect(url) {
  const socket = new WebSocket(url);
  const waiting = new Map();
  let next = 0;
  const opened = new Promise((done, fail) => {
    socket.addEventListener('open', () => done());
    socket.addEventListener('error', (event) => fail(new Error(`websocket error: ${event.message ?? 'unknown'}`)));
  });
  socket.addEventListener('message', (event) => {
    const message = JSON.parse(String(event.data));
    const entry = waiting.get(message.id);
    if (!entry) return;
    waiting.delete(message.id);
    if (message.error) entry.fail(new Error(JSON.stringify(message.error)));
    else entry.done(message.result);
  });
  const call = async (method, params = {}) => {
    await opened;
    next += 1;
    const id = next;
    const answer = new Promise((done, fail) => waiting.set(id, { done, fail }));
    socket.send(JSON.stringify({ id, method, params }));
    return answer;
  };
  return { call, close: () => socket.close() };
}

let report = null;
try {
  const page = await target();
  const client = connect(page.webSocketDebuggerUrl);
  await client.call('Runtime.enable');
  // A phone's own box, so the layout the owner will see is the layout this run inspects.
  if (args.includes('--phone')) {
    await client.call('Emulation.setDeviceMetricsOverride', {
      width: 393, height: 852, deviceScaleFactor: 2.625, mobile: true,
    });
  }
  const expression = `(async () => {
    const deadline = Date.now() + ${seconds * 1000};
    while (Date.now() < deadline) {
      if (document.title.startsWith('done')) break;
      await new Promise((done) => setTimeout(done, 500));
    }
    return {
      title: document.title,
      protocol: location.protocol,
      rows: document.querySelectorAll('#out tbody tr').length,
      report: document.getElementById('report').value,
    };
  })()`;
  const evaluated = await client.call('Runtime.evaluate', {
    expression, awaitPromise: true, returnByValue: true, timeout: seconds * 1000,
  });
  if (evaluated.exceptionDetails) throw new Error(JSON.stringify(evaluated.exceptionDetails));
  report = evaluated.result.value;
  const shot = option('shot', null);
  if (shot) {
    await client.call('Page.enable');
    const captured = await client.call('Page.captureScreenshot', { format: 'png' });
    writeFileSync(resolve(shot), Buffer.from(captured.data, 'base64'));
    process.stdout.write(`wrote ${resolve(shot)}\n`);
  }
  client.close();
} finally {
  chrome.kill('SIGKILL');
}

process.stdout.write(`${JSON.stringify({ title: report && report.title, protocol: report && report.protocol, rows: report && report.rows }, null, 2)}\n`);
process.stdout.write(`${report && report.report ? report.report : '(the page wrote no report)'}\n`);
if (!report || !String(report.title).startsWith('done') || !String(report.title).endsWith(' 0')) {
  process.stdout.write(`\n--- chrome stderr (last 800) ---\n${stderr.slice(-800)}\n`);
  process.exitCode = 1;
}
