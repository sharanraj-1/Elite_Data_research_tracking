// Runs apps-script/Code.gs against an in-memory mock of Google Sheets.
// Catches wrong range sizes, out-of-grid writes, bad formulas and analysis crashes before you deploy.
//
//   node tools/test-apps-script.mjs [events.jsonl]
// With a JSONL file of real form payloads (one POST body per line) it replays them through doPost.
import { readFileSync, existsSync } from "node:fs";
import vm from "node:vm";
import path from "node:path";
import { fileURLToPath } from "node:url";
import crypto from "node:crypto";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const code = readFileSync(path.join(root, "apps-script", "Code.gs"), "utf8");
const problems = [];
const fail = msg => { problems.push(msg); };

const chain = (obj = {}) => new Proxy(obj, { get: (t, k) => (k in t ? t[k] : () => chain(obj)) });

let gid = 100;
class Sheet {
  constructor(name) { this.name = name; this.cells = new Map(); this.maxR = 1000; this.maxC = 26; this.charts = []; this.rules = []; this.id = gid++; this.lr = 0; }
  key(r, c) { return r + ":" + c; }
  get(r, c) { const v = this.cells.get(this.key(r, c)); return v === undefined ? "" : v; }
  set(r, c, v) {
    if (r > this.maxR || c > this.maxC) fail(`${this.name}: write outside grid (grid ${this.maxR}x${this.maxC})`);
    if (v === "" || v === null) this.cells.delete(this.key(r, c)); else { this.cells.set(this.key(r, c), v); if (r > this.lr) this.lr = r; }
  }
  insertRowsAfter(_, n) { this.maxR += n; }
  getRange(r, c, nr = 1, nc = 1) {
    if (typeof r !== "number") fail(`${this.name}: getRange called with A1 notation (${r}) not supported by mock`);
    if (r < 1 || c < 1 || nr < 1 || nc < 1 || !Number.isInteger(nr) || !Number.isInteger(nc)) fail(`${this.name}: bad range ${r},${c},${nr},${nc}`);
    if (r + nr - 1 > this.maxR || c + nc - 1 > this.maxC) fail(`${this.name}: range ${r},${c},${nr},${nc} outside grid ${this.maxR}x${this.maxC}`);
    return new Range(this, r, c, nr, nc);
  }
  getLastRow() {
    while (this.lr > 0) { let any = false; for (let c = 1; c <= this.maxC && !any; c++) if (this.cells.has(this.key(this.lr, c))) any = true; if (any) break; this.lr--; }
    return this.lr;
  }
  getLastColumn() { let m = 0; for (const k of this.cells.keys()) m = Math.max(m, +k.split(":")[1]); return m; }
  getMaxRows() { return this.maxR; } getMaxColumns() { return this.maxC; }
  insertColumnsAfter(_, n) { this.maxC += n; }
  appendRow(row) { const r = this.getLastRow() + 1; if (r > this.maxR) this.maxR = r; row.forEach((v, i) => this.set(r, i + 1, v)); }
  deleteRow(r) {
    const next = new Map();
    for (const [k, v] of this.cells) { const [rr, cc] = k.split(":").map(Number); if (rr < r) next.set(k, v); else if (rr > r) next.set((rr - 1) + ":" + cc, v); }
    this.cells = next;
  }
  clear() { this.cells.clear(); this.lr = 0; }
  getCharts() { return this.charts.slice(); } removeChart(c) { this.charts = this.charts.filter(x => x !== c); }
  newChart() {
    const sheet = this; const ranges = [];
    const b = chain({ addRange: rg => { ranges.push(rg); return b; }, build: () => ({ ranges }), setPosition: (r, c) => { if (r < 1 || c < 1) fail("chart position"); return b; } });
    return b;
  }
  insertChart(c) { if (!c.ranges.length) fail(`${this.name}: chart without data`); this.charts.push(c); }
  getConditionalFormatRules() { return this.rules.slice(); } setConditionalFormatRules(r) { this.rules = r; } clearConditionalFormatRules() { this.rules = []; }
  getName() { return this.name; } getSheetId() { return this.id; }
  setColumnWidth(c, w) { if (c > this.maxC) fail(`${this.name}: setColumnWidth(${c}) beyond ${this.maxC} columns`); }
  setRowHeight() {} setFrozenRows() {} setHiddenGridlines() {} setTabColor() {}
}
class Range {
  constructor(s, r, c, nr, nc) {
    Object.assign(this, { s, r, c, nr, nc });
    const p = new Proxy(this, { get: (t, k) => (k in t ? (typeof t[k] === "function" ? t[k].bind(p) : t[k]) : () => p) });
    return p;
  }
  dims(v, what) {
    if (!Array.isArray(v) || v.length !== this.nr || v.some(row => !Array.isArray(row) || row.length !== this.nc))
      fail(`${this.s.name}: ${what} size ${Array.isArray(v) ? v.length + "x" + (v[0] || []).length : typeof v} does not match range ${this.nr}x${this.nc} at R${this.r}C${this.c}`);
  }
  setValues(v) { this.dims(v, "setValues"); v.forEach((row, i) => row.forEach((x, j) => { if (x !== null && typeof x === "object" && !(x instanceof Date)) fail(`${this.s.name}: object written to cell R${this.r + i}C${this.c + j}`); this.s.set(this.r + i, this.c + j, x); })); return this; }
  setValue(v) { this.s.set(this.r, this.c, v); return this; }
  setFormula(f) { checkFormula(f, this); this.s.set(this.r, this.c, f); return this; }
  setFormulas(v) { this.dims(v, "setFormulas"); v.forEach((row, i) => row.forEach((x, j) => { if (typeof x !== "string") fail(`${this.s.name}: non-string in setFormulas`); checkFormula(x, this); this.s.set(this.r + i, this.c + j, x); })); return this; }
  getValues() { return Array.from({ length: this.nr }, (_, i) => Array.from({ length: this.nc }, (_, j) => this.s.get(this.r + i, this.c + j))); }
  clearContent() { for (let i = 0; i < this.nr; i++) for (let j = 0; j < this.nc; j++) this.s.set(this.r + i, this.c + j, ""); return this; }
  getRow() { return this.r; } getNumRows() { return this.nr; } getNumColumns() { return this.nc; }
  offset(dr, dc, nr, nc) { return this.s.getRange(this.r + dr, this.c + dc, nr ?? this.nr, nc ?? this.nc); }
  createTextFinder(text) {
    const self = this;
    const f = { matchEntireCell: () => f, findNext: () => {
      for (let i = 0; i < self.nr; i++) for (let j = 0; j < self.nc; j++) if (String(self.s.get(self.r + i, self.c + j)) === text) return self.s.getRange(self.r + i, self.c + j);
      return null; } };
    return f;
  }
}
function checkFormula(f, rg) {
  if (!f.startsWith("=")) return;
  let depth = 0, q = false, braces = 0;
  for (const ch of f) { if (ch === '"') q = !q; else if (!q) { if (ch === "(") depth++; if (ch === ")") depth--; if (ch === "{") braces++; if (ch === "}") braces--; } if (depth < 0) break; }
  if (depth !== 0 || q || braces !== 0) fail(`${rg.s.name}: unbalanced formula at R${rg.r}C${rg.c}: ${f.slice(0, 120)}`);
  if (/undefined|NaN|\[object/.test(f)) fail(`${rg.s.name}: suspicious formula at R${rg.r}C${rg.c}: ${f.slice(0, 120)}`);
}
class Spreadsheet {
  constructor() { this.sheets = [new Sheet("Sheet1")]; this.active = this.sheets[0]; }
  getSheetByName(n) { return this.sheets.find(s => s.name === n) || null; }
  insertSheet(n) { if (this.getSheetByName(n)) fail("duplicate sheet " + n); const s = new Sheet(n); this.sheets.push(s); return s; }
  getSheets() { return this.sheets.slice(); }
  deleteSheet(s) { this.sheets = this.sheets.filter(x => x !== s); }
  setActiveSheet(s) { this.active = s; return s; }
  moveActiveSheet(i) { this.sheets = this.sheets.filter(x => x !== this.active); this.sheets.splice(i - 1, 0, this.active); }
  getId() { return "mock-sheet"; }
  setSpreadsheetTimeZone() {} setSpreadsheetLocale() {} setRecalculationInterval() {} toast() {}
}
const ss = new Spreadsheet();
const props = new Map();
const pad = n => String(n).padStart(2, "0");
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTH = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const sandbox = {
  console, Date, Math, JSON, String, Number, Array, Object, isNaN, parseInt,
  SpreadsheetApp: {
    getActiveSpreadsheet: () => ss, openById: () => ss,
    newConditionalFormatRule: () => chain(),
    RecalculationInterval: { ON_CHANGE_AND_MINUTE: 1 }, InterpolationType: { NUMBER: 1 }, BorderStyle: { SOLID: 1 },
    getUi: () => chain()
  },
  Charts: { ChartType: { BAR: "BAR", COLUMN: "COLUMN", PIE: "PIE" } },
  Utilities: {
    getUuid: () => crypto.randomUUID(),
    formatDate: (d, tz, f) => {
      const x = new Date(d.getTime() + 5.5 * 3600000); // IST
      const Y = x.getUTCFullYear(), M = x.getUTCMonth(), D = x.getUTCDate(), h = x.getUTCHours(), m = x.getUTCMinutes();
      if (f === "yyyy-MM-dd") return `${Y}-${pad(M + 1)}-${pad(D)}`;
      if (f === "d MMM") return `${D} ${MON[M]}`;
      if (f === "MMMM yyyy") return `${MONTH[M]} ${Y}`;
      return `${D} ${MON[M]} ${Y}, ${((h + 11) % 12) + 1}:${pad(m)} ${h < 12 ? "AM" : "PM"}`;
    }
  },
  PropertiesService: { getScriptProperties: () => ({ getProperty: k => props.get(k) ?? null, setProperty: (k, v) => props.set(k, String(v)) }) },
  LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
  ContentService: { createTextOutput: t => ({ text: t, setMimeType() { return this; } }), MimeType: { JSON: "json" } },
  ScriptApp: { getProjectTriggers: () => [], deleteTrigger() {}, newTrigger: () => chain() }
};
vm.createContext(sandbox);
vm.runInContext(code, sandbox);
const G = name => vm.runInContext(name, sandbox);

const t0 = Date.now();
G("setup")();
const ev = ss.getSheetByName("Events"), se = ss.getSheetByName("Sessions"), rs = ss.getSheetByName("Responses");

// replay real payloads captured from the form, if given
const jsonl = process.argv[2];
if (jsonl && existsSync(jsonl)) {
  const lines = readFileSync(jsonl, "utf8").split("\n").filter(Boolean);
  let okCount = 0;
  for (const line of lines) {
    const res = G("doPost")({ postData: { contents: line } });
    if (JSON.parse(res.text).ok) okCount++; else fail("doPost rejected: " + res.text + " for " + line.slice(0, 120));
  }
  console.log(`Replayed ${lines.length} real payloads (${okCount} accepted).`);
  console.log("  Sessions:", se.getRange(2, 1, Math.max(1, se.getLastRow() - 1), 4).getValues().map(r => r.slice(0, 1).concat(r.slice(3)).join(" / ")).join("\n            "));
  console.log("  Responses rows:", rs.getLastRow() - 1, " Events rows:", ev.getLastRow() - 1);
  const head = rs.getRange(1, 1, 1, rs.getLastColumn()).getValues()[0];
  if (rs.getLastRow() > 1) {
    const row = rs.getRange(2, 1, 1, head.length).getValues()[0];
    const filled = head.map((h, i) => [h, row[i]]).filter(x => x[1] !== "");
    console.log("  First response, filled columns:", filled.length + "/" + head.length);
    console.log("   ", filled.filter(x => x[0] !== "answers_json").map(x => `${x[0]}=${String(x[1]).slice(0, 40)}`).join("\n    "));
  }
}

// demo data + full refresh
G("seedDemoData")();
const M = G("analyze_")(...(() => { const d = G("readData_")(ss); return [d.R, d.S, new Date()]; })());
console.log(`\nDemo: ${M.sessions.started} sessions, ${M.n} completed, completion ${(M.sessions.rate * 100).toFixed(0)}%`);
console.log("Drop-off stages:", JSON.stringify(M.dropStages));
console.log("Top features:", M.features.slice(0, 3).map(f => `${f.f} (${Math.round(f.idx)})`).join("; "));
console.log("\nInsights:");
M.insights.forEach(i => console.log(`  [${i[0]}] ${i[1]} ${i[2]}\n         ${i[3]}`));
for (const name of ["📊 Overview", "🚦 Drop-off", "🔍 Pain points", "🧭 Preferences", "🚀 Strategy", "💡 Insights"]) {
  const s = ss.getSheetByName(name);
  console.log(`Tab ${name}: ${s.getLastRow()} rows, ${s.charts.length} charts`);
}
G("clearDemoData")();
console.log(`After clearing demo: sessions=${se.getLastRow() - 1}, responses=${rs.getLastRow() - 1}, events=${ev.getLastRow() - 1}`);
G("tick")();
const uniq = [...new Set(problems)];
console.log(`\n${uniq.length ? `PROBLEMS (${uniq.length}):\n - ` + uniq.slice(0, 25).join("\n - ") : "No problems found."}  (${Date.now() - t0} ms)`);
process.exit(problems.length ? 1 : 0);
