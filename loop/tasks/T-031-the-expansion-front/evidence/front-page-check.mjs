/**
 * T-031 A6 page check: opens demo/front.html in headless Chrome on this box, waits, prints the readout the page itself shows
 * and saves a screenshot. Usage: node front-page-check.mjs URL WAIT_MS SCREENSHOT_PATH [WIDTH HEIGHT]
 * This is a desktop Chrome on a 1 vCPU container. It proves the page runs offline and prints; it is not his phone.
 */
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
const [,, url, waitMs, shot, w = '844', h = '390'] = process.argv;
const chrome = spawn('google-chrome', ['--headless=new', '--no-sandbox', '--disable-gpu', `--window-size=${w},${h}`, '--remote-debugging-port=9333', '--user-data-dir=/tmp/cdp-prof', 'about:blank'], { stdio: 'ignore' });
const sleep = (n) => new Promise((r) => setTimeout(r, n));
let targets;
for (let i = 0; i < 40; i += 1) { try { targets = await (await fetch('http://127.0.0.1:9333/json')).json(); if (targets.length) break; } catch {} await sleep(250); }
const page = targets.find((t) => t.type === 'page');
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r));
let id = 0; const pending = new Map();
ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m.result); pending.delete(m.id); } });
const send = (method, params = {}) => new Promise((r) => { id += 1; pending.set(id, r); ws.send(JSON.stringify({ id, method, params })); });
await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: Number(w), height: Number(h), deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url });
await sleep(Number(waitMs));
const r = await send('Runtime.evaluate', { expression: 'document.getElementById("readout").textContent', returnByValue: true });
console.log(r.result.value);
const j = await send('Runtime.evaluate', { expression: 'JSON.stringify(window.frontProbeResult ? {done: window.frontProbeResult.done, ticks: window.frontProbeResult.samples.length} : null)', returnByValue: true });
console.log(j.result.value);
if (shot) { const s = await send('Page.captureScreenshot', { format: 'png' }); writeFileSync(shot, Buffer.from(s.data, 'base64')); }
chrome.kill(); process.exit(0);
