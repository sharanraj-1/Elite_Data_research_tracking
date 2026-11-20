// Drives the form in headless Chrome/Edge through the DevTools protocol (no npm packages needed).
//   node tools/walk-form.mjs http://localhost:5178/ full|drop:<question text>|no [variant]
// Prints the screens it passed. Pair with a collector on SHEETS_URL to capture the events.
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync } from "node:fs";
import os from "node:os";
import path from "node:path";

const [url = "http://localhost:5178/", mode = "full", variant = "0"] = process.argv.slice(2);
const browsers = ["C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"];
const exe = browsers.find(existsSync);
const port = 9300 + Math.floor(Math.random() * 600);
const profile = mkdtempSync(path.join(os.tmpdir(), "walk-"));
const proc = spawn(exe, ["--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, "--no-first-run", "--window-size=1200,900", "about:blank"], { stdio: "ignore" });
const wait = ms => new Promise(r => setTimeout(r, ms));

let targets;
for (let i = 0; i < 50; i++) { try { targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json(); if (targets.length) break; } catch { } await wait(200); }
const page = targets.find(t => t.type === "page");
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise(r => ws.addEventListener("open", r));
let id = 0; const pending = new Map();
ws.addEventListener("message", e => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } });
const cdp = (method, params = {}) => new Promise(r => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const evaluate = async expr => { const r = await cdp("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 400)); return r.result.result.value; };

await cdp("Page.enable");
// Keep test runs out of the live Google Sheet unless a local collector URL is in use.
if (!process.env.ALLOW_SHEETS) { await cdp("Network.enable"); await cdp("Network.setBlockedURLs", { urls: ["*script.google.com*"] }); }
await cdp("Page.navigate", { url });
await wait(1500);
await evaluate("localStorage.clear(); location.reload(); 1");
await wait(1500);

const walker = `(async (mode, variant) => {
  const w = ms => new Promise(r => setTimeout(r, ms));
  const log = [];
  const stop = mode.startsWith("drop:") ? mode.slice(5) : null;
  for (let k = 0; k < 140; k++) {
    await w(650);
    const ov = document.querySelector('.overlay'); if (ov) { ov.querySelector('.go').click(); await w(500); continue; }
    const h1 = document.querySelector('main h1');
    if (h1 && /landed/.test(h1.textContent)) { log.push('DONE: ' + h1.textContent); return log; }
    if (h1 && /Tell us/.test(h1.textContent)) { [...document.querySelectorAll('main button')].find(b => /Board now|Pick up/.test(b.textContent)).click(); continue; }
    const h2 = document.querySelector('main h2'); if (!h2) continue;
    const t = h2.textContent;
    if (/No trip abroad/.test(t)) { log.push('EXIT: ' + t); return log; }
    if (log[log.length - 1] === t && !/this or that/i.test(t)) { log.push('STUCK'); return log; }
    log.push(t);
    if (stop && t.includes(stop)) { log.push('STOPPED (simulated drop-off)'); return log; }
    const go = () => { const g = document.querySelector('#go'); if (g && !g.disabled) g.click(); };
    const main = document.querySelector('main');
    if (main.querySelector('#nm')) { const n = main.querySelector('#nm'); n.value = 'Test Person'; n.dispatchEvent(new Event('input')); go(); continue; }
    if (main.querySelector('.side')) { for (let i = 0; i < 8 && main.querySelector('.side'); i++) { main.querySelector(variant ? '.side.b' : '.side.a').click(); await w(420); } continue; }
    if (main.querySelector('input[type=range]')) { const r = main.querySelector('input[type=range]'); r.value = variant ? 8 : 2; r.dispatchEvent(new Event('input')); go(); continue; }
    if (main.querySelector('.stepper')) { main.querySelector('[aria-label=Increase]').click(); go(); continue; }
    if (main.querySelector('#cn')) { const s = (sel, v) => { const e = main.querySelector(sel); e.value = v; e.dispatchEvent(new Event('input')); }; s('#cn', 'Test Person'); s('#cp', '+91 98765 43210'); main.querySelectorAll('.seg button')[1].click(); go(); continue; }
    if (main.querySelector('.slot')) { const sl = main.querySelectorAll('.slot'); sl[0].querySelectorAll('.day')[1].click(); sl[0].querySelectorAll('.chip')[4].click(); sl[1].querySelectorAll('.day')[2].click(); sl[1].querySelectorAll('.chip')[5].click(); go(); continue; }
    if (main.querySelector('.scale')) { main.querySelectorAll('.sc')[variant ? 4 : 2].click(); const ta = main.querySelector('textarea'); if (ta) { ta.value = 'We lost about 5 hours and nobody told us anything until the gate.'; ta.dispatchEvent(new Event('input')); } go(); continue; }
    if (main.querySelector('.rk-slot')) { const o = main.querySelectorAll('.opt'); [1, 11, 3].forEach(i => o[i].click()); go(); continue; }
    // variant 1 reports two problems, so "Which one affected you most?" appears
    if (variant && /problem that affected you|inconvenience or problem/.test(t)) { const o = main.querySelectorAll('.opts button'); o[0].click(); o[2].click(); go(); continue; }
    const rg = main.querySelector('[role=radiogroup]');
    if (rg) {
      const opts = rg.querySelectorAll('button');
      let i = variant && opts.length > 2 ? 1 : 0;
      if (mode === 'no' && /taken an international trip/.test(t)) i = 1;
      opts[i].click(); await w(700);
      const oth = main.querySelector('.other.on input'); if (oth) { oth.value = 'x'; oth.dispatchEvent(new Event('input')); }
      // singles with an optional story (and the last screen) wait for Next instead of moving on by themselves
      const h = document.querySelector('main h2');
      if (h && h.textContent === t) go();
      continue;
    }
    const b = main.querySelector('.chips button, .opts button');
    if (b) { b.click(); const oth = main.querySelector('.other.on input'); if (oth) { oth.value = 'x'; oth.dispatchEvent(new Event('input')); } go(); continue; }
    go();
  }
  log.push('LOOP-LIMIT'); return log;
})(${JSON.stringify(mode)}, ${Number(variant)})`;

try {
  const log = await evaluate(walker);
  console.log(`${mode} (variant ${variant}): ${log.length} steps`);
  console.log("  " + (process.env.FULL ? log.join("\n  ") : log.slice(0, 3).join("\n  ") + "\n  …\n  " + log.slice(-3).join("\n  ")));
  await wait(1500); // let the last keepalive fetches land
} finally {
  ws.close(); proc.kill();
}
