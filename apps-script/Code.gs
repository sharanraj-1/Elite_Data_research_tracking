/**
 * Trip Debrief: live collector + dashboard for Google Sheets (Apps Script).
 *
 * Built 2026-11-20 from index.html (16 questions). Do not edit by hand: edit Code.template.gs and rebuild.
 *
 * Setup (once): paste this file into Extensions → Apps Script, run `setup`,
 * then Deploy → New deployment → Web app (Execute as: Me, Who has access: Anyone)
 * and paste the web app URL into SHEETS_URL in index.html.
 *
 * Data flow: the form POSTs small JSON events here. doPost only ever appends
 * rows; it never returns sheet data, so the sheet itself stays private.
 */

/* ============================== config ============================== */
// Leave empty when you open this script from the Sheet (Extensions → Apps Script).
// For a standalone script project, put the Sheet's id here (the part of its URL between /d/ and /edit).
const SPREADSHEET_ID = "";
const FORM_VERSION = "3"; // questionnaire version the catalog below describes
const CATALOG = [
 {
  "i": 0,
  "id": "gate_trip",
  "stage": "gate",
  "type": "single",
  "title": "Have you booked and taken an international trip?",
  "opts": [
   "Yes",
   "No"
  ]
 },
 {
  "i": 1,
  "id": "purpose",
  "stage": "s1",
  "type": "single",
  "title": "What was the main reason for the trip?",
  "opts": [
   "Leisure holiday",
   "Work or client meetings",
   "Company offsite, conference or incentive trip",
   "Mix of work and leisure",
   "Something else"
  ],
  "other": "Something else"
 },
 {
  "i": 2,
  "id": "companions",
  "stage": "s1",
  "type": "multi",
  "title": "Who travelled with you?",
  "opts": [
   "I travelled alone",
   "Partner or spouse",
   "Children",
   "Parents or other relatives",
   "Friends",
   "Colleagues",
   "Someone else"
  ],
  "other": "Someone else",
  "exclusive": [
   "I travelled alone"
  ]
 },
 {
  "i": 3,
  "id": "arranged",
  "stage": "s1",
  "type": "single",
  "title": "Who did you book the trip with?",
  "opts": [
   "A travel company or app",
   "A local travel agent",
   "I booked it all myself",
   "A mix of these",
   "My employer or company travel desk"
  ]
 },
 {
  "i": 4,
  "id": "agency",
  "stage": "s1",
  "type": "chips",
  "title": "Which company or agent?",
  "opts": [
   "Holiday Tribe",
   "MakeMyTrip",
   "Thomas Cook",
   "SOTC",
   "Veena World",
   "EaseMyTrip",
   "Cleartrip",
   "Yatra",
   "Pickyourtrail",
   "Booking.com",
   "Agoda",
   "A local agent",
   "Another one"
  ],
  "optional": true,
  "conditional": true,
  "other": "Another one"
 },
 {
  "i": 5,
  "id": "pre_issue",
  "stage": "s2",
  "type": "chips",
  "title": "After you paid, was anything missing, unclear or late before you flew?",
  "opts": [
   "Visa or entry rules",
   "Hotel confirmation or details",
   "Airport pickup details",
   "Flight changes or new timings",
   "Final itinerary or vouchers",
   "Insurance documents",
   "Forex or payment info",
   "SIM, eSIM or roaming",
   "Tour or activity tickets",
   "Something else",
   "None",
   "Can't recall"
  ],
  "other": "Something else",
  "exclusive": [
   "None",
   "Can't recall"
  ]
 },
 {
  "i": 6,
  "id": "change",
  "stage": "s2",
  "type": "single",
  "title": "After you paid, did you need to change anything in the booking?",
  "opts": [
   "No changes",
   "Yes, and it was quick",
   "Yes, but I had to chase",
   "Yes, and it cost extra",
   "Yes, but it couldn't be done",
   "Can't recall"
  ]
 },
 {
  "i": 7,
  "id": "updates",
  "stage": "s2",
  "type": "single",
  "title": "After you paid, how were you mostly kept in the loop?",
  "opts": [
   "In the app",
   "On WhatsApp",
   "By email",
   "By phone calls",
   "I had to keep asking",
   "I handled everything myself"
  ]
 },
 {
  "i": 8,
  "id": "trip_issue",
  "stage": "s3",
  "type": "multi",
  "title": "On the trip, was there a problem that affected you?",
  "opts": [
   "Flight delay or cancellation",
   "Lost or delayed baggage",
   "Hotel not as promised",
   "Transfer late or didn't show",
   "Payment or forex trouble",
   "No data or connectivity",
   "Language barrier",
   "Health or safety scare",
   "Group coordination chaos",
   "Couldn't get bookings for food or activities",
   "Something else",
   "No inconvenience at all",
   "Can't recall"
  ],
  "other": "Something else",
  "exclusive": [
   "No inconvenience at all",
   "Can't recall"
  ]
 },
 {
  "i": 9,
  "id": "trip_worst",
  "stage": "s3",
  "type": "single",
  "title": "Which one affected you most?",
  "opts": [
   "Flight delay or cancellation",
   "Lost or delayed baggage",
   "Hotel not as promised",
   "Transfer late or didn't show",
   "Payment or forex trouble",
   "No data or connectivity",
   "Language barrier",
   "Health or safety scare",
   "Group coordination chaos",
   "Couldn't get bookings for food or activities",
   "Something else"
  ],
  "dynamicFrom": "trip_issue",
  "conditional": true
 },
 {
  "i": 10,
  "id": "trip_sev",
  "stage": "s3",
  "type": "scale",
  "title": "How much did it affect the trip?",
  "opts": [
   "Mild annoyance",
   "Irritating",
   "Really frustrating",
   "Ruined a day",
   "Ruined the trip"
  ],
  "conditional": true,
  "story": true
 },
 {
  "i": 11,
  "id": "sorted",
  "stage": "s3",
  "type": "single",
  "title": "How did it get sorted?",
  "opts": [
   "Quickly, by the travel company or app",
   "Only after I chased them",
   "By the hotel, airline or driver",
   "I sorted it myself",
   "Only partly sorted",
   "It never got sorted"
  ],
  "conditional": true
 },
 {
  "i": 12,
  "id": "app_wants",
  "stage": "s4",
  "type": "chips",
  "title": "After you've paid, what should a travel app do for you? Pick up to 3.",
  "opts": [
   "Live updates if anything changes",
   "All documents and vouchers in one place",
   "Visa and packing checklist reminders",
   "Change or cancel in a few taps",
   "24/7 human help on WhatsApp",
   "Airport transfers and local rides sorted",
   "Forex, eSIM and insurance in one place",
   "Group plans, polls and bill splitting",
   "A day plan that adapts on the go",
   "Book tables, tours and extras",
   "None of these",
   "Not sure"
  ],
  "exclusive": [
   "None of these",
   "Not sure"
  ],
  "max": 3
 },
 {
  "i": 13,
  "id": "followup",
  "stage": "s5",
  "type": "single",
  "title": "Up for a 15-minute chat about this trip?",
  "opts": [
   "Yes, happy to chat",
   "Not this time"
  ]
 },
 {
  "i": 14,
  "id": "contact",
  "stage": "s5",
  "type": "contact",
  "title": "How do we reach you?",
  "conditional": true
 },
 {
  "i": 15,
  "id": "slots",
  "stage": "s5",
  "type": "slots",
  "title": "Pick two times that suit you",
  "conditional": true
 }
];
const STAGE_NAMES = {"gate":"Pre-check","s1":"Your trip","s2":"After you paid","s3":"On the trip","s4":"In the app","s5":"Final call"};
const CAT_BY_ID = {};
CATALOG.forEach(function (q) { CAT_BY_ID[q.id] = q; });

const CFG = { TZ: "Asia/Kolkata", LOCALE: "en_IN", IDLE_MIN: 30, LIVE_MIN: 10, AUTO_REFRESH_MIN: 5 };
const B = { blue: "#2433E6", ink: "#0B1257", sun: "#FFC83D", coral: "#FF5B57", lagoon: "#14C9A6", mist: "#EEF1FF", soft: "#F7F8FF", muted: "#5A6196", white: "#FFFFFF", line: "#D9DDF7" };
const FONT_HEAD = "Unbounded", FONT_BODY = "Inter";
const T = {
  overview: "📊 Overview", dropoff: "🚦 Drop-off", pain: "🔍 Pain points", app: "📱 In the app",
  insights: "💡 Insights", quality: "✅ Research quality", responses: "Responses", sessions: "Sessions",
  events: "Events", catalog: "Questions"
};
const EVENT_HEAD = ["received_at", "sid", "event", "q_index", "qid", "stage", "value", "ms_on_question", "device", "source"];
// New columns only ever go at the END: existing sheets get them appended and old rows keep their positions.
const SESSION_HEAD = ["sid", "first_seen", "last_seen", "status", "furthest_index", "stopped_at_qid", "stopped_at_question",
  "stopped_at_stage", "questions_answered", "device", "source", "completed_at", "minutes_taken", "persona", "purpose", "answers_json", "version"];
const S = {}; SESSION_HEAD.forEach(function (h, i) { S[h] = i; });
const PERSONAS = ["The Business Jetsetter", "The Offsite Orchestrator", "The Family Navigator", "The Squad Captain",
  "The Romantic Escapist", "The Solo Explorer", "The Globe Trotter"];
const NO_ISSUE = ["None", "Can't recall", "No inconvenience at all"];
// Records whose session id starts with these are never counted in results.
const TEST_PREFIX = "test-", DEMO_PREFIX = "demo-";
// Generated tabs from the longer v1/v2 dashboard. setup removes them (they hold no raw data).
const RETIRED_TABS = ["🧳 After & corporate", "🧭 Preferences", "🚀 Strategy"];
// v1/v2 wording for "Who did you book with?" mapped to the v3 wording with the same meaning.
const ARRANGED_ALIAS = { "Through a travel company": "A travel company or app", "Through a local travel agent": "A local travel agent",
  "I booked it myself": "I booked it all myself", "A combination": "A mix of these", "Employer or company travel desk": "My employer or company travel desk" };

function responseHead_() {
  const h = ["submitted_at", "sid", "persona", "minutes_taken", "device", "source", "miles", "version"];
  CATALOG.forEach(function (q) {
    if (q.type === "tot") q.pairs.forEach(function (_, j) { h.push("tot_" + (j + 1)); });
    else if (q.type === "contact") h.push("contact_name", "contact_phone", "call_type");
    else if (q.type === "slots") h.push("slot1", "slot2", "timezone");
    else {
      h.push(q.id);
      if (q.other) h.push(q.id + "_other");
      if (q.story) h.push(q.id + "_story");
    }
  });
  h.push("answers_json");
  return h;
}

/* ============================== web app ============================== */
function doGet() {
  return ContentService.createTextOutput("Trip Debrief collector is running.");
}

function doPost(e) {
  let m;
  try { m = JSON.parse(e.postData.contents); } catch (err) { return json_({ ok: false, error: "bad json" }); }
  if (!m || typeof m.sid !== "string" || !/^[a-z0-9-]{8,64}$/i.test(m.sid)) return json_({ ok: false, error: "bad sid" });
  const lock = LockService.getScriptLock();
  try { lock.waitLock(25000); } catch (err) { return json_({ ok: false, error: "busy" }); }
  try { ingest_(m, new Date()); } finally { lock.releaseLock(); }
  return json_({ ok: true });
}

function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function clip_(v, n) { return v == null ? "" : String(v).slice(0, n); }
function ss_() {
  const id = PropertiesService.getScriptProperties().getProperty("SHEET_ID") || SPREADSHEET_ID;
  return id ? SpreadsheetApp.openById(id) : SpreadsheetApp.getActiveSpreadsheet();
}

function ingest_(m, now) {
  const type = String(m.type || "");
  if (["start", "view", "answer", "exit", "complete"].indexOf(type) < 0) return;
  const ss = ss_();
  const q = CAT_BY_ID[m.qid] || null;
  const stageName = q ? (STAGE_NAMES[q.stage] || q.stage) : "";
  const value = Array.isArray(m.value) ? m.value.join(" | ") : m.value;

  ss.getSheetByName(T.events).appendRow([now, m.sid, type, q ? q.i : "", q ? q.id : "", stageName, clip_(value, 300),
    typeof m.ms === "number" ? Math.max(0, Math.round(m.ms)) : "", clip_(m.device, 20), clip_(m.src, 80)]);

  const sh = ss.getSheetByName(T.sessions);
  const last = sh.getLastRow();
  const hit = last > 1 ? sh.getRange(2, 1, last - 1, 1).createTextFinder(m.sid).matchEntireCell(true).findNext() : null;
  let row, s;
  if (hit) { row = hit.getRow(); s = sh.getRange(row, 1, 1, SESSION_HEAD.length).getValues()[0]; }
  else {
    row = last + 1;
    s = SESSION_HEAD.map(function () { return ""; });
    s[S.sid] = m.sid; s[S.first_seen] = now; s[S.status] = "Started"; s[S.furthest_index] = -1; s[S.questions_answered] = 0;
    s[S.device] = clip_(m.device, 20); s[S.source] = clip_(m.src, 80);
  }
  s[S.last_seen] = now;
  if (m.qv) s[S.version] = clip_(m.qv, 8); // the questionnaire version this person saw (blank on old rows = v1)
  const wasDone = s[S.status] === "Completed";
  if (!wasDone) {
    if (q && type === "view" && q.i > Number(s[S.furthest_index])) {
      s[S.furthest_index] = q.i; s[S.stopped_at_qid] = q.id; s[S.stopped_at_question] = q.title; s[S.stopped_at_stage] = stageName;
    }
    if (type === "view" || type === "answer") s[S.status] = "In progress";
    if (type === "exit") s[S.status] = "Not eligible";
  }
  if (m.answers && typeof m.answers === "object") {
    s[S.answers_json] = clip_(JSON.stringify(m.answers), 45000);
    s[S.purpose] = clip_(m.answers.purpose, 80);
    s[S.questions_answered] = typeof m.n === "number" ? m.n : s[S.questions_answered];
  }
  if (m.persona) s[S.persona] = clip_(m.persona, 60);

  if (type === "complete" && !wasDone) {
    s[S.status] = "Completed"; s[S.completed_at] = now;
    s[S.stopped_at_qid] = ""; s[S.stopped_at_question] = "✅ Completed"; s[S.stopped_at_stage] = "";
    const first = s[S.first_seen] instanceof Date ? s[S.first_seen] : now;
    s[S.minutes_taken] = Math.round((now - first) / 6000) / 10;
    appendResponse_(ss, m, now, s[S.minutes_taken]);
  }
  sh.getRange(row, 1, 1, SESSION_HEAD.length).setValues([s]);
  PropertiesService.getScriptProperties().setProperty("dirty", type === "complete" ? "2" : (PropertiesService.getScriptProperties().getProperty("dirty") === "2" ? "2" : "1"));
}

function appendResponse_(ss, m, now, minutes) {
  const sh = ss.getSheetByName(T.responses);
  const head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
  const a = m.answers || {};
  const meta = { submitted_at: now, sid: m.sid, persona: m.persona || "", minutes_taken: minutes, device: m.device || "", source: m.src || "", miles: m.miles || "", version: clip_(m.qv || "1", 8) };
  const row = head.map(function (h) {
    if (h === "answers_json") return clip_(JSON.stringify(a), 45000);
    if (h in meta) return meta[h];
    const v = a[h];
    if (v == null) return "";
    return clip_(Array.isArray(v) ? v.join(" | ") : v, 2000);
  });
  sh.appendRow(row);
}

/* ============================== menu / triggers ============================== */
function onOpen() {
  let ui;
  try { ui = SpreadsheetApp.getUi(); } catch (e) { return; } // no UI when run outside an open Sheet
  ui.createMenu("✈️ Trip Debrief")
    .addItem("Refresh dashboard now", "refreshDashboard")
    .addItem("Write AI read now 🤖", "aiSummary")
    .addSeparator()
    .addItem("Load demo data (preview)", "seedDemoData")
    .addItem("Remove demo data", "clearDemoData")
    .addItem("Remove test records (?test=1 links)", "clearTestData")
    .addSeparator()
    .addItem("Re-run setup", "setup")
    .addToUi();
}

function tick() {
  const p = PropertiesService.getScriptProperties();
  const dirty = p.getProperty("dirty");
  const lastRefresh = Number(p.getProperty("lastRefresh") || 0);
  const lastIdle = Number(p.getProperty("lastIdle") || 0);
  const now = Date.now();
  if (now - lastIdle > 10 * 60000) { markIdle_(); p.setProperty("lastIdle", String(now)); }
  if (dirty === "2" || (dirty === "1" && now - lastRefresh > CFG.AUTO_REFRESH_MIN * 60000)) {
    refreshDashboard();
    // the AI read is optional and must never break the dashboard refresh
    try { const ss = ss_(), d = readData_(ss); aiMaybe_(analyze_(d.R, d.S, new Date(), d.tests)); } catch (e) { console.warn("AI read skipped: " + e.message); }
  }
}

/** Sessions idle for 30+ minutes without finishing become "Dropped". */
function markIdle_() {
  const sh = ss_().getSheetByName(T.sessions);
  const n = sh.getLastRow() - 1;
  if (n < 1) return;
  const rng = sh.getRange(2, S.last_seen + 1, n, 2);
  const v = rng.getValues();
  const cutoff = Date.now() - CFG.IDLE_MIN * 60000;
  let changed = false;
  v.forEach(function (r) {
    if ((r[1] === "In progress" || r[1] === "Started") && r[0] instanceof Date && r[0].getTime() < cutoff) { r[1] = "Dropped"; changed = true; }
  });
  if (changed) rng.setValues(v);
}

/* ============================== setup ============================== */
function setup() {
  const bound = SpreadsheetApp.getActiveSpreadsheet();
  const ss = bound || (SPREADSHEET_ID ? SpreadsheetApp.openById(SPREADSHEET_ID) : null);
  if (!ss) throw new Error("No Sheet found. Open this script from the Sheet (Extensions → Apps Script), or set SPREADSHEET_ID at the top of the file.");
  PropertiesService.getScriptProperties().setProperty("SHEET_ID", ss.getId());
  ss.setSpreadsheetTimeZone(CFG.TZ);
  try { ss.setSpreadsheetLocale(CFG.LOCALE); } catch (e) { /* keep the sheet's locale */ }
  // Keeps NOW()-based "on it now" counts fresh. Google rejects this from some standalone scripts; then set it
  // by hand in File → Settings → Calculation → "On change and every minute".
  try { ss.setRecalculationInterval(SpreadsheetApp.RecalculationInterval.ON_CHANGE_AND_MINUTE); } catch (e) { console.warn("Recalculation not set: " + e.message); }

  dataSheet_(ss, T.events, EVENT_HEAD, [150, 230, 80, 70, 130, 110, 260, 110, 80, 120]);
  dataSheet_(ss, T.sessions, SESSION_HEAD, [230, 150, 150, 100, 90, 130, 300, 120, 90, 80, 120, 150, 90, 170, 170, 300]);
  dataSheet_(ss, T.responses, responseHead_(), null);
  buildCatalog_(ss);
  [T.overview, T.dropoff, T.pain, T.app, T.insights, T.quality].forEach(function (name) { sheet_(ss, name); });
  RETIRED_TABS.forEach(function (name) { const sh = ss.getSheetByName(name); if (sh) ss.deleteSheet(sh); });
  buildDropoff_(ss);

  const order = [T.overview, T.dropoff, T.pain, T.app, T.insights, T.quality, T.responses, T.sessions, T.events, T.catalog];
  const colors = [B.blue, B.coral, B.lagoon, "#8A3FFC", B.ink, "#14A37F", "#9AA3D9", "#9AA3D9", "#9AA3D9", "#9AA3D9"];
  order.forEach(function (name, i) { const sh = ss.getSheetByName(name); ss.setActiveSheet(sh); ss.moveActiveSheet(i + 1); sh.setTabColor(colors[i]); });
  ss.getSheets().forEach(function (sh) {
    if (order.indexOf(sh.getName()) < 0 && sh.getLastRow() === 0 && ss.getSheets().length > order.length) ss.deleteSheet(sh);
  });

  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === "tick") ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger("tick").timeBased().everyMinutes(1).create();
  // A standalone script gets no automatic onOpen, so install one to show the menu. Decide by SPREADSHEET_ID, not by
  // getActiveSpreadsheet(): run from the Sheet's own menu, a standalone script also sees an active spreadsheet, and
  // re-running setup that way used to delete the menu trigger without recreating it.
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === "onOpen") ScriptApp.deleteTrigger(t); });
  if (SPREADSHEET_ID || !bound) ScriptApp.newTrigger("onOpen").forSpreadsheet(ss).onOpen().create();

  refreshDashboard();
  ss.setActiveSheet(ss.getSheetByName(T.overview));
  if (bound) ss.toast("Setup done. Next: Deploy → New deployment → Web app, then paste the URL into the form.", "✈️ Trip Debrief", 15);
}

function sheet_(ss, name) { return ss.getSheetByName(name) || ss.insertSheet(name); }

function dataSheet_(ss, name, head, widths) {
  const sh = sheet_(ss, name);
  if (sh.getMaxColumns() < head.length) sh.insertColumnsAfter(sh.getMaxColumns(), head.length - sh.getMaxColumns());
  const cur = sh.getLastColumn() ? sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0] : [];
  if (!cur.length || cur[0] === "") {
    sh.getRange(1, 1, 1, head.length).setValues([head]);
  } else {
    const missing = head.filter(function (h) { return cur.indexOf(h) < 0; });
    if (missing.length) {
      if (sh.getMaxColumns() < cur.length + missing.length) sh.insertColumnsAfter(sh.getMaxColumns(), cur.length + missing.length - sh.getMaxColumns());
      sh.getRange(1, cur.length + 1, 1, missing.length).setValues([missing]);
    }
  }
  const w = sh.getLastColumn();
  sh.getRange(1, 1, 1, w).setFontWeight("bold").setBackground(B.ink).setFontColor(B.white).setFontFamily(FONT_BODY);
  sh.setFrozenRows(1);
  if (widths) widths.forEach(function (px, i) { sh.setColumnWidth(i + 1, px); });
  return sh;
}

function buildCatalog_(ss) {
  const sh = sheet_(ss, T.catalog);
  sh.clear();
  const rows = [["#", "qid", "stage", "type", "question", "answer options", "shown to"]].concat(CATALOG.map(function (q) {
    return [q.i, q.id, STAGE_NAMES[q.stage] || q.stage, q.type, q.title,
      (q.opts || (q.pairs || []).map(function (p) { return p.join(" vs "); })).join(" | "),
      q.conditional ? "Some people (depends on earlier answers)" : "Everyone who gets here"];
  }));
  sh.getRange(1, 1, rows.length, rows[0].length).setValues(rows).setWrap(true).setVerticalAlignment("top").setFontFamily(FONT_BODY);
  sh.getRange(1, 1, 1, rows[0].length).setFontWeight("bold").setBackground(B.ink).setFontColor(B.white);
  [40, 130, 110, 70, 380, 520, 220].forEach(function (px, i) { sh.setColumnWidth(i + 1, px); });
  sh.setFrozenRows(1);
}

/* ============================== drop-off (live formulas) ============================== */
/** Text for a cell written with setFormulas. Plain text there is parsed as a formula ("Pre-check" -> #NAME?),
 *  so it must go in as a quoted string literal. */
function txt_(s) { return "=\"" + String(s).replace(/"/g, "\"\"") + "\""; }

function buildDropoff_(ss) {
  const sh = sheet_(ss, T.dropoff);
  resetSheet_(sh);
  layout_(sh, [20, 50, 120, 420, 90, 90, 90, 90, 100, 100, 160, 90, 150]);
  pageHead_(sh, "🚦 Where people drop off", "Live. Counts update the moment someone opens or answers a question. A person counts as dropped after " + CFG.IDLE_MIN + " minutes without activity.");

  const idle = "(NOW()-" + CFG.IDLE_MIN + "/1440)";
  const live = "(NOW()-" + CFG.LIVE_MIN + "/1440)";
  // KPI strip
  const k = [
    ["Started", "=COUNTIFS(Sessions!$A$2:$A,\"?*\",Sessions!$A$2:$A,\"<>test-*\")"],
    ["Live right now", "=COUNTIFS(Sessions!$A$2:$A,\"<>test-*\",Sessions!$D$2:$D,\"In progress\",Sessions!$C$2:$C,\">=\"&" + live + ")"],
    ["Dropped", "=COUNTIFS(Sessions!$D$2:$D,\"Dropped\",Sessions!$A$2:$A,\"<>test-*\")+COUNTIFS(Sessions!$A$2:$A,\"<>test-*\",Sessions!$D$2:$D,\"In progress\",Sessions!$C$2:$C,\"<\"&" + idle + ")"],
    ["Completed", "=COUNTIFS(Sessions!$D$2:$D,\"Completed\",Sessions!$A$2:$A,\"<>test-*\")"],
    ["Not eligible", "=COUNTIFS(Sessions!$D$2:$D,\"Not eligible\",Sessions!$A$2:$A,\"<>test-*\")"]
  ];
  kpis_(sh, 5, 3, k);
  sh.getRange(8, 3, 1, 2).setValues([["Completion rate (eligible starters)", "=IFERROR(F6/(C6-G6),0)"]]);
  sh.getRange(8, 3).setFontColor(B.muted).setFontWeight("bold");
  sh.getRange(8, 4).setNumberFormat("0%").setFontFamily(FONT_HEAD).setFontSize(14).setFontWeight("bold").setFontColor(B.ink).setHorizontalAlignment("left");

  // stage funnel
  let r = 10;
  blockTitle_(sh, r, 2, "Stage funnel", "How many people reached each stage of the trip.");
  r += 2;
  const stages = Object.keys(STAGE_NAMES);
  const shead = ["", "Stage", "", "Reached", "% of starters", "Lost before next stage", "", "", ""];
  sh.getRange(r, 2, 1, 9).setValues([shead]);
  styleHeader_(sh.getRange(r, 2, 1, 9));
  const fr = [];
  stages.forEach(function (st, j) {
    const name = STAGE_NAMES[st];
    const row = r + 1 + j;
    const next = j < stages.length - 1 ? "E" + (row + 1) : "COUNTIFS(Sessions!$D$2:$D,\"Completed\",Sessions!$A$2:$A,\"<>test-*\")";
    fr.push(["", txt_(name), "", "=COUNTUNIQUEIFS(Events!$B$2:$B,Events!$F$2:$F,\"" + name + "\",Events!$C$2:$C,\"view\",Events!$B$2:$B,\"<>test-*\")",
      "=IFERROR(E" + row + "/$C$6,0)", "=MAX(0,E" + row + "-" + next + ")",
      "=SPARKLINE(F" + row + ",{\"charttype\",\"bar\";\"max\",1;\"color1\",\"" + B.blue + "\"})", "", ""]);
  });
  const cRow = r + 1 + stages.length;
  fr.push(["", txt_("✅ Completed"), "", "=COUNTIFS(Sessions!$D$2:$D,\"Completed\",Sessions!$A$2:$A,\"<>test-*\")", "=IFERROR(E" + cRow + "/$C$6,0)", "",
    "=SPARKLINE(F" + cRow + ",{\"charttype\",\"bar\";\"max\",1;\"color1\",\"" + B.lagoon + "\"})", "", ""]);
  sh.getRange(r + 1, 2, fr.length, 9).setFormulas(fr.map(function (x) { return x.map(String); }));
  sh.getRange(r + 1, 6, fr.length, 1).setNumberFormat("0%");
  styleRows_(sh.getRange(r + 1, 2, fr.length, 9));
  r += fr.length + 3;

  // question funnel
  blockTitle_(sh, r, 2, "Question by question", "Reached = opened the question. Dropped here = left on this question and never came back. Median time = how long people took to answer.");
  r += 2;
  const head = ["#", "Stage", "Question", "Reached", "Answered", "Dropped here", "On it now", "Drop-off rate", "% of starters", "", "Median secs", "Flag"];
  sh.getRange(r, 2, 1, head.length).setValues([head]);
  styleHeader_(sh.getRange(r, 2, 1, head.length));
  const first = r + 1, lastRow = r + CATALOG.length;
  const rows = CATALOG.map(function (q, j) {
    const row = first + j, id = "\"" + q.id + "\"";
    return [String(q.i), txt_(STAGE_NAMES[q.stage] || q.stage), txt_(q.title + (q.conditional ? "  (some people)" : "")),
      "=COUNTUNIQUEIFS(Events!$B$2:$B,Events!$E$2:$E," + id + ",Events!$C$2:$C,\"view\",Events!$B$2:$B,\"<>test-*\")",
      "=COUNTUNIQUEIFS(Events!$B$2:$B,Events!$E$2:$E," + id + ",Events!$C$2:$C,\"answer\",Events!$B$2:$B,\"<>test-*\")",
      "=COUNTIFS(Sessions!$A$2:$A,\"<>test-*\",Sessions!$F$2:$F," + id + ",Sessions!$D$2:$D,\"Dropped\")+COUNTIFS(Sessions!$A$2:$A,\"<>test-*\",Sessions!$F$2:$F," + id + ",Sessions!$D$2:$D,\"In progress\",Sessions!$C$2:$C,\"<\"&" + idle + ")",
      "=COUNTIFS(Sessions!$A$2:$A,\"<>test-*\",Sessions!$F$2:$F," + id + ",Sessions!$D$2:$D,\"In progress\",Sessions!$C$2:$C,\">=\"&" + live + ")",
      "=IFERROR(G" + row + "/E" + row + ",0)",
      "=IFERROR(E" + row + "/$C$6,0)",
      "=SPARKLINE(J" + row + ",{\"charttype\",\"bar\";\"max\",1;\"color1\",\"" + B.blue + "\"})",
      "=IFERROR(ROUND(MEDIAN(FILTER(Events!$H$2:$H,Events!$E$2:$E=" + id + ",Events!$C$2:$C=\"answer\",LEFT(Events!$B$2:$B,5)<>\"test-\"))/1000,0),\"\")",
      "=IF(G" + row + "=0,\"\",IF(I" + row + "=MAX($I$" + first + ":$I$" + lastRow + "),\"🚨 Biggest leak\",IF(I" + row + ">=0.1,\"⚠️ Watch\",\"\")))"];
  });
  sh.getRange(first, 2, rows.length, head.length).setFormulas(rows);
  sh.getRange(first, 9, rows.length, 2).setNumberFormat("0%");
  styleRows_(sh.getRange(first, 2, rows.length, head.length));
  sh.getRange(first, 4, rows.length, 1).setWrap(true);
  const rules = [
    SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied("=$M" + first + "=\"🚨 Biggest leak\"")
      .setBackground("#FFE3E2").setRanges([sh.getRange(first, 2, rows.length, head.length)]).build(),
    SpreadsheetApp.newConditionalFormatRule().setGradientMinpointWithValue(B.white, SpreadsheetApp.InterpolationType.NUMBER, "0")
      .setGradientMaxpointWithValue(B.coral, SpreadsheetApp.InterpolationType.NUMBER, "0.4").setRanges([sh.getRange(first, 9, rows.length, 1)]).build()
  ];
  sh.setConditionalFormatRules(rules);

  const chart = sh.newChart().setChartType(Charts.ChartType.BAR)
    .addRange(sh.getRange(r, 4, rows.length + 1, 1)).addRange(sh.getRange(r, 5, rows.length + 1, 1))
    .setNumHeaders(1).setPosition(10, 15, 0, 0)
    .setOption("title", "People reaching each question").setOption("legend", { position: "none" })
    .setOption("colors", [B.blue]).setOption("width", 520).setOption("height", Math.max(420, rows.length * 18))
    .setOption("vAxis", { textStyle: { fontSize: 9 } }).build();
  sh.insertChart(chart);
  sh.setFrozenRows(3);
}

/* ============================== refresh ============================== */
function refreshDashboard() {
  const ss = ss_();
  const p = PropertiesService.getScriptProperties();
  p.setProperty("dirty", "0");
  const data = readData_(ss);
  const M = analyze_(data.R, data.S, new Date(), data.tests);
  renderOverview_(ss, M, data);
  renderPain_(ss, M);
  renderApp_(ss, M);
  renderInsights_(ss, M);
  renderQuality_(ss, M);
  p.setProperty("lastRefresh", String(Date.now()));
}

function isTest_(sid) { return String(sid).indexOf(TEST_PREFIX) === 0; }

/** Loads completed responses (R) and visitor sessions (S). Test records are counted, then left out of every result. */
function readData_(ss) {
  const rs = ss.getSheetByName(T.responses);
  const R = [], tests = { responses: 0, sessions: 0 };
  if (rs.getLastRow() > 1) {
    const v = rs.getRange(1, 1, rs.getLastRow(), rs.getLastColumn()).getValues();
    const h = v[0];
    const ix = {}; h.forEach(function (k, i) { ix[k] = i; });
    v.slice(1).forEach(function (row) {
      if (isTest_(row[ix.sid])) { tests.responses++; return; }
      let a = {};
      try { a = JSON.parse(row[ix.answers_json] || "{}"); } catch (e) { a = {}; }
      if (ARRANGED_ALIAS[a.arranged]) a.arranged = ARRANGED_ALIAS[a.arranged];
      R.push({ a: a, sid: row[ix.sid], at: row[ix.submitted_at], persona: row[ix.persona] || "The Globe Trotter",
        minutes: Number(row[ix.minutes_taken]) || null, device: row[ix.device] || "unknown", source: row[ix.source] || "direct",
        version: String((ix.version !== undefined && row[ix.version]) || a.form_version || "1") });
    });
  }
  const ssn = ss.getSheetByName(T.sessions);
  const Sx = [];
  if (ssn.getLastRow() > 1) {
    ssn.getRange(2, 1, ssn.getLastRow() - 1, Math.min(SESSION_HEAD.length, ssn.getLastColumn())).getValues().forEach(function (r) {
      if (isTest_(r[S.sid])) { tests.sessions++; return; }
      let a = {};
      try { a = JSON.parse(r[S.answers_json] || "{}"); } catch (e) { a = {}; }
      Sx.push({ sid: r[S.sid], first: r[S.first_seen], last: r[S.last_seen], status: r[S.status], stopQid: r[S.stopped_at_qid],
        stopStage: r[S.stopped_at_stage], device: r[S.device] || "unknown", source: r[S.source] || "direct", persona: r[S.persona] || "", a: a,
        version: String(r[S.version] || "1") });
    });
  }
  return { R: R, S: Sx, tests: tests };
}

/* ============================== analysis (pure) ============================== */
function arr_(v) { return Array.isArray(v) ? v : (v == null || v === "" ? [] : [v]); }
function pct_(k, n) { return n ? k / n : 0; }
function mean_(xs) { xs = xs.filter(function (x) { return typeof x === "number" && !isNaN(x); }); return xs.length ? xs.reduce(function (a, b) { return a + b; }, 0) / xs.length : null; }
function median_(xs) {
  xs = xs.filter(function (x) { return typeof x === "number" && !isNaN(x); }).sort(function (a, b) { return a - b; });
  if (!xs.length) return null;
  const m = Math.floor(xs.length / 2);
  return xs.length % 2 ? xs[m] : (xs[m - 1] + xs[m]) / 2;
}
function scaleNum_(v) { const n = parseInt(String(v || ""), 10); return isNaN(n) ? null : n; }
function answered_(R, id) { return R.filter(function (r) { return arr_(r.a[id]).length > 0; }); }
function has_(r, id, o) { return arr_(r.a[id]).indexOf(o) >= 0; }

/** [[label, count, share]] for every option; share is over people who answered the question. */
function dist_(R, id, opts, sort) {
  const base = answered_(R, id).length;
  const rows = (opts || CAT_BY_ID[id].opts).map(function (o) {
    const k = R.filter(function (r) { return has_(r, id, o); }).length;
    return [o, k, pct_(k, base)];
  });
  if (sort) rows.sort(function (x, y) { return y[1] - x[1]; });
  return { base: base, rows: rows };
}
function top_(d, skip) {
  const r = d.rows.filter(function (x) { return !skip || skip.indexOf(x[0]) < 0; }).sort(function (a, b) { return b[1] - a[1]; })[0];
  return r && r[1] > 0 ? r : null;
}
function segment_(r) {
  const p = r.a.purpose || "";
  if (p === "Work or client meetings" || p.indexOf("Company offsite") === 0) return "Business";
  if (p === "Mix of work and leisure") return "Bleisure";
  if (p === "Leisure holiday") return "Leisure";
  return "Other";
}
const NO_TRIP_ISSUE = ["No inconvenience at all", "Can't recall"];
const NOISSUE_PRE = ["None", "Can't recall"];
function tripIssues_(r) { return arr_(r.a.trip_issue).filter(function (x) { return NO_TRIP_ISSUE.indexOf(x) < 0; }); }
/** The incident the person said affected them most: asked directly when they had several, implied when they had one. */
function worst_(r) {
  if (r.a.trip_worst) return r.a.trip_worst;
  const t = tripIssues_(r);
  return t.length === 1 ? t[0] : null;
}
function story_(v) { const t = String(v || "").trim(); return t.length >= 25 ? t : ""; }
/** "n of N" label for a base. */
function nN_(n, N) { return n + " of " + N; }
const WANT_SKIP = ["None of these", "Not sure"];
const CHANGE_HARD = ["Yes, but I had to chase", "Yes, and it cost extra", "Yes, but it couldn't be done"];

// Reported problems (what happened) matched to the in-app help people asked for (what they want after paying).
const PAIN_TO_APP = [
  ["pre_issue", "Final itinerary or vouchers", "All documents and vouchers in one place"],
  ["pre_issue", "Hotel confirmation or details", "All documents and vouchers in one place"],
  ["pre_issue", "Visa or entry rules", "Visa and packing checklist reminders"],
  ["pre_issue", "Flight changes or new timings", "Live updates if anything changes"],
  ["pre_issue", "Airport pickup details", "Airport transfers and local rides sorted"],
  ["pre_issue", "Forex or payment info", "Forex, eSIM and insurance in one place"],
  ["pre_issue", "SIM, eSIM or roaming", "Forex, eSIM and insurance in one place"],
  ["change", "Booking change was hard", "Change or cancel in a few taps"],
  ["trip_issue", "Flight delay or cancellation", "Live updates if anything changes"],
  ["trip_issue", "Transfer late or didn't show", "Airport transfers and local rides sorted"],
  ["trip_issue", "Hotel not as promised", "24/7 human help on WhatsApp"],
  ["trip_issue", "Group coordination chaos", "Group plans, polls and bill splitting"],
  ["trip_issue", "Couldn't get bookings for food or activities", "Book tables, tours and extras"],
  ["trip_issue", "Payment or forex trouble", "Forex, eSIM and insurance in one place"],
  ["trip_issue", "No data or connectivity", "Forex, eSIM and insurance in one place"]
];

function analyze_(R, Sx, now, tests) {
  const M = { n: R.length, now: now, demo: R.filter(function (r) { return String(r.sid).indexOf(DEMO_PREFIX) === 0; }).length };
  const n = R.length;
  const cur = R.filter(function (r) { return r.version === FORM_VERSION; });
  M.curN = cur.length;

  /* ---------- sample ---------- */
  M.sessions = {
    started: Sx.length,
    completed: Sx.filter(function (s) { return s.status === "Completed"; }).length,
    notEligible: Sx.filter(function (s) { return s.status === "Not eligible"; }).length
  };
  M.sessions.eligible = M.sessions.started - M.sessions.notEligible;
  M.sessions.rate = pct_(M.sessions.completed, M.sessions.eligible);
  const days = [];
  for (let d = 13; d >= 0; d--) {
    const day = new Date(now.getTime() - d * 86400000);
    days.push([Utilities.formatDate(day, CFG.TZ, "d MMM"), Utilities.formatDate(day, CFG.TZ, "yyyy-MM-dd"), 0, 0]);
  }
  const dayIx = {}; days.forEach(function (d, i) { dayIx[d[1]] = i; });
  Sx.forEach(function (s) { if (s.first instanceof Date) { const k = Utilities.formatDate(s.first, CFG.TZ, "yyyy-MM-dd"); if (k in dayIx) days[dayIx[k]][2]++; } });
  R.forEach(function (r) { if (r.at instanceof Date) { const k = Utilities.formatDate(r.at, CFG.TZ, "yyyy-MM-dd"); if (k in dayIx) days[dayIx[k]][3]++; } });
  M.daily = days.map(function (d) { return [d[0], d[2], d[3]]; });
  M.persona = PERSONAS.map(function (p) { const k = R.filter(function (r) { return r.persona === p; }).length; return [p, k, pct_(k, n)]; })
    .filter(function (x) { return x[1] > 0; }).sort(function (a, b) { return b[1] - a[1]; });
  M.personasPresent = PERSONAS.filter(function (p) { return R.some(function (r) { return r.persona === p; }); });
  M.purpose = dist_(R, "purpose", null, true);
  M.companions = dist_(R, "companions", null, true);
  M.arranged = dist_(R, "arranged", null, true);
  M.agency = dist_(R, "agency", null, true);
  M.minutes = median_(R.map(function (r) { return r.minutes; }));
  M.minutesCur = median_(cur.map(function (r) { return r.minutes; }));
  function bySessionKey(key) {
    const m = {};
    Sx.filter(function (s) { return s.status !== "Not eligible"; }).forEach(function (s) {
      const k = s[key] || "unknown";
      m[k] = m[k] || [k, 0, 0];
      m[k][1]++; if (s.status === "Completed") m[k][2]++;
    });
    return Object.keys(m).map(function (k) { return [k, m[k][1], m[k][2], pct_(m[k][2], m[k][1])]; }).sort(function (a, b) { return b[1] - a[1]; });
  }
  M.bySource = bySessionKey("source");
  M.byDevice = bySessionKey("device");
  M.byVersion = bySessionKey("version").map(function (x) { return ["v" + x[0]].concat(x.slice(1)); });
  M.dropByPurpose = (function () {
    const m = {};
    Sx.filter(function (s) { return s.status !== "Not eligible" && s.a && s.a.purpose; }).forEach(function (s) {
      const k = s.a.purpose; m[k] = m[k] || [k, 0, 0]; m[k][1]++; if (s.status === "Completed") m[k][2]++;
    });
    return Object.keys(m).map(function (k) { return [k, m[k][1], m[k][2], pct_(m[k][2], m[k][1])]; }).sort(function (a, b) { return b[1] - a[1]; });
  })();
  M.dropStages = (function () {
    const m = {};
    Sx.filter(function (s) { return s.status === "Dropped" || (s.status === "In progress" && s.last instanceof Date && now - s.last > CFG.IDLE_MIN * 60000); })
      .forEach(function (s) { const k = s.stopStage || "Pre-check"; m[k] = (m[k] || 0) + 1; });
    return m;
  })();

  /* ---------- after you paid ---------- */
  M.preIssue = dist_(R, "pre_issue", null, true);
  M.preNone = pct_(R.filter(function (r) { return has_(r, "pre_issue", "None"); }).length, M.preIssue.base);
  M.preAny = R.filter(function (r) { return arr_(r.a.pre_issue).some(function (x) { return NOISSUE_PRE.indexOf(x) < 0; }); }).length;
  M.change = dist_(R, "change");
  M.changeAsked = R.filter(function (r) { return String(r.a.change || "").indexOf("Yes") === 0; }).length;
  M.changeHard = R.filter(function (r) { return CHANGE_HARD.indexOf(r.a.change) >= 0; }).length;
  M.updates = dist_(R, "updates", null, true);

  /* ---------- on the trip ---------- */
  const ti = dist_(R, "trip_issue", null, true);
  M.tripIssueBase = ti.base;
  const hadIssue = function (r) { return tripIssues_(r).length > 0; };
  const withIssue = R.filter(hadIssue);
  M.withIssueN = withIssue.length;
  M.tripNone = pct_(R.filter(function (r) { return arr_(r.a.trip_issue).length && !hadIssue(r); }).length, ti.base);
  // Severity and how it got sorted describe the problem that affected them MOST, so they are read only from
  // people whose main incident is this one. "People" counts everyone who had it at all.
  M.tripIssue = ti.rows.filter(function (x) { return NO_TRIP_ISSUE.indexOf(x[0]) < 0; }).map(function (x) {
    const main = R.filter(function (r) { return worst_(r) === x[0]; });
    const sev = mean_(main.map(function (r) { return scaleNum_(r.a.trip_sev); }));
    const sortedAns = main.filter(function (r) { return r.a.sorted; });
    const fast = pct_(sortedAns.filter(function (r) { return r.a.sorted === "Quickly, by the travel company or app"; }).length, sortedAns.length);
    const never = pct_(sortedAns.filter(function (r) { return r.a.sorted === "It never got sorted"; }).length, sortedAns.length);
    return [x[0], x[1], x[2], main.length, sev, fast, never, x[2] * (sev || 0) / 5 * 100];
  }).sort(function (a, b) { return b[7] - a[7]; });
  const W = R.filter(function (r) { return worst_(r); });
  M.worst = { base: W.length, rows: CAT_BY_ID.trip_worst.opts.map(function (o) { const k = W.filter(function (r) { return worst_(r) === o; }).length; return [o, k, pct_(k, W.length)]; })
    .filter(function (x) { return x[1] > 0; }).sort(function (a, b) { return b[1] - a[1]; }) };
  M.tripSev = scaleDist_(R, "trip_sev");
  M.sorted = dist_(withIssue, "sorted");
  // how problems got sorted, by who they booked with
  M.sortedByArranged = CAT_BY_ID.arranged.opts.map(function (o) {
    const g = withIssue.filter(function (r) { return r.a.arranged === o && r.a.sorted; });
    const k = function (v) { return pct_(g.filter(function (r) { return r.a.sorted === v; }).length, g.length); };
    return [o, g.length, k("Quickly, by the travel company or app"), k("Only after I chased them"), k("I sorted it myself"), k("It never got sorted")];
  }).filter(function (x) { return x[1] > 0; });

  /* ---------- in the app (the crux: what the post-purchase experience should do) ---------- */
  M.appWants = dist_(R, "app_wants", null, true);
  M.appWantsRanked = M.appWants.rows.filter(function (x) { return WANT_SKIP.indexOf(x[0]) < 0; });
  M.appNone = R.filter(function (r) { return arr_(r.a.app_wants).some(function (x) { return WANT_SKIP.indexOf(x) >= 0; }); }).length;
  const topWants = M.appWantsRanked.slice(0, 6).map(function (x) { return x[0]; });
  M.appByPersona = { cols: topWants, rows: M.personasPresent.map(function (p) {
    const g = answered_(R.filter(function (r) { return r.persona === p; }), "app_wants");
    return [p, g.length].concat(topWants.map(function (f) { return pct_(g.filter(function (r) { return has_(r, "app_wants", f); }).length, g.length); }));
  }).filter(function (x) { return x[1] > 0; }) };
  M.appBySegment = { cols: topWants, rows: ["Business", "Bleisure", "Leisure"].map(function (s) {
    const g = answered_(R.filter(function (r) { return segment_(r) === s; }), "app_wants");
    return [s, g.length].concat(topWants.map(function (f) { return pct_(g.filter(function (r) { return has_(r, "app_wants", f); }).length, g.length); }));
  }).filter(function (x) { return x[1] > 0; }) };
  M.appByUpdates = { cols: topWants, rows: CAT_BY_ID.updates.opts.map(function (u) {
    const g = answered_(R.filter(function (r) { return r.a.updates === u; }), "app_wants");
    return [u, g.length].concat(topWants.map(function (f) { return pct_(g.filter(function (r) { return has_(r, "app_wants", f); }).length, g.length); }));
  }).filter(function (x) { return x[1] > 0; }) };
  const wantShare = function (f) { const b = answered_(R, "app_wants").length; return pct_(R.filter(function (r) { return has_(r, "app_wants", f); }).length, b); };
  M.painToApp = PAIN_TO_APP.map(function (m) {
    let pain;
    if (m[0] === "change") pain = pct_(M.changeHard, M.change.base);
    else pain = pct_(R.filter(function (r) { return has_(r, m[0], m[1]); }).length, answered_(R, m[0]).length);
    const want = wantShare(m[2]);
    let signal = "Low on both";
    if (pain >= 0.15 && want >= 0.25) signal = "✅ Both line up: explore first";
    else if (pain >= 0.15) signal = "🕳️ Reported problem, low ask";
    else if (want >= 0.25) signal = "✨ Asked for, few reported problems";
    return [m[1] + (m[0] === "trip_issue" ? "  (on the trip)" : "  (after paying)"), pain, m[2], want, signal];
  }).sort(function (a, b) { return (b[1] + b[3]) - (a[1] + a[3]); });

  /* ---------- voice of traveller ---------- */
  M.quotes = [];
  R.forEach(function (r) {
    [["trip_sev_story", "On the trip: " + (worst_(r) || arr_(r.a.trip_issue).join(", ")), r.a.trip_sev], ["pre_impact_story", "Before the trip", r.a.pre_impact],
     ["pre_pain_story", "Hassle: " + (r.a.pre_pain || ""), ""], ["amend_outcome_story", "Booking change: " + (r.a.amend_outcome || ""), ""], ["delight_what_story", "Delight: " + (r.a.delight_who || ""), ""]]
      .forEach(function (k) { const t = String(r.a[k[0]] || "").trim(); if (t.length > 12) M.quotes.push([r.at, r.persona, k[1], k[2] || "", t, r.sid, r.version]); });
  });
  M.quotes.sort(function (a, b) { return (b[0] instanceof Date ? b[0].getTime() : 0) - (a[0] instanceof Date ? a[0].getTime() : 0); });

  /* ---------- interview recruitment: opt-in is not product demand, two slots are not a booking ---------- */
  const fuAns = R.filter(function (r) { return r.a.followup; });
  const yes = fuAns.filter(function (r) { return r.a.followup === "Yes, happy to chat"; });
  M.recruit = [["Asked about a 15-minute chat", fuAns.length], ["Said yes", yes.length],
    ["Left a contact number", yes.filter(function (r) { return String(r.a.contact_phone || "").replace(/\D/g, "").length >= 8; }).length],
    ["Gave two preferred times", yes.filter(function (r) { return r.a.slot1 && r.a.slot2; }).length],
    ["Interview confirmed", "Not tracked here"], ["Interview completed", "Not tracked here"]];

  /* ---------- evidence quality ---------- */
  const q = function (label, value, note) { return [label, value, note || ""]; };
  const askedTrip = answered_(R, "trip_issue");
  const usable = withIssue.filter(function (r) { return story_(r.a.trip_sev_story); }).length;
  M.quality = [
    q("Completed responses analysed", M.n, "Test records are never included."),
    q("Test records left out", tests ? tests.responses + " completed, " + tests.sessions + " sessions" : "0", "From links with ?test=1. Remove them from the menu once checked."),
    q("Demo responses mixed in", M.demo, M.demo ? "Remove them from the ✈️ Trip Debrief menu before sharing numbers." : ""),
    q("Short version (v" + FORM_VERSION + ")", M.curN, "Current questions. Median time " + (M.minutesCur ? M.minutesCur.toFixed(1) + " min" : "–") + "."),
    q("Earlier, longer versions (v1, v2)", M.n - M.curN, "Kept as given. Questions added in v3 show as not collected for these."),
    q("Answered the on-the-trip problem question", nN_(askedTrip.length, M.n), ""),
    q("Had at least one problem", nN_(M.withIssueN, askedTrip.length), ""),
    q("Explicitly said no inconvenience", nN_(R.filter(function (r) { return has_(r, "trip_issue", "No inconvenience at all"); }).length, askedTrip.length), "An answer, not missing data."),
    q("Couldn't recall", nN_(R.filter(function (r) { return has_(r, "trip_issue", "Can't recall"); }).length, askedTrip.length), "Kept apart from no inconvenience."),
    q("Main incident identified", nN_(W.length, M.withIssueN), "Asked directly when there were several; implied when there was one."),
    q("Problems with a usable account (25+ characters)", nN_(usable, M.withIssueN), "Only typed words count; prompts are never inserted."),
    q("Problems without an account", nN_(M.withIssueN - usable, M.withIssueN), "Good candidates for the 15-minute interview."),
    q("Said None or Not sure to app ideas", nN_(M.appNone, M.appWants.base), "A real answer: nobody has to pick ideas to finish."),
    q("Stories shared", M.quotes.length, "See 💡 Insights → Voice of the traveller, each linked to its session id."),
    q("Older answers to 'Who did you book with?'", "Relabelled", "v1–v2 wording mapped to the v3 wording with the same meaning (for example 'Through a travel company' → 'A travel company or app').")
  ];
  M.notCollected = ["change", "updates", "sorted", "app_wants"].map(function (id) {
    const k = answered_(R, id).length; return [CAT_BY_ID[id].title, k ? k : "Not collected yet"];
  });

  M.insights = insights_(M);
  return M;
}

function scaleDist_(R, id) {
  const opts = CAT_BY_ID[id].opts;
  const vals = R.map(function (r) { return scaleNum_(r.a[id]); }).filter(function (x) { return x !== null; });
  return { avg: mean_(vals), n: vals.length, rows: opts.map(function (o, i) { const k = vals.filter(function (v) { return v === i + 1; }).length; return [(i + 1) + " · " + o, k, pct_(k, vals.length)]; }) };
}

/* ============================== insights (pure) ============================== */
function P_(x) { return Math.round((x || 0) * 100) + "%"; }
function insights_(M) {
  const out = [];
  const add = function (level, icon, head, detail) { out.push([level, icon, head, detail]); };
  if (!M.n) {
    add("Status", "⏳", "No completed responses yet", "Insights appear after the first completed response. Use ✈️ Trip Debrief → Load demo data to preview the dashboard.");
    return out;
  }
  if (M.n < 20) add("Status", "🧪", "Early read: " + M.n + " response" + (M.n === 1 ? "" : "s"), "Use counts, not percentages, until you have 20-30 responses per segment. See ✅ Research quality.");
  if (M.demo) add("Status", "🎭", M.demo + " demo responses are mixed in", "Remove them from the ✈️ Trip Debrief menu before you share numbers.");

  // sample
  const stages = Object.keys(M.dropStages).map(function (k) { return [k, M.dropStages[k]]; }).sort(function (a, b) { return b[1] - a[1]; });
  add("Entry", "🚦", "Completion rate is " + P_(M.sessions.rate) + " (" + M.sessions.completed + " of " + M.sessions.eligible + " eligible starters)",
    (stages.length ? "Most drop-offs happen in “" + stages[0][0] + "” (" + stages[0][1] + " people). " : "") + (M.minutesCur ? "Median time on the short version: " + M.minutesCur.toFixed(1) + " min." : ""));
  const src = M.bySource.filter(function (x) { return x[1] >= 3; }).sort(function (a, b) { return b[3] - a[3]; });
  if (src.length >= 2) add("Entry", "📣", "Best channel: " + src[0][0] + " (" + P_(src[0][3]) + " finish) vs " + src[src.length - 1][0] + " (" + P_(src[src.length - 1][3]) + ")", "Push the next round of shares through the channel that converts.");
  if (M.persona.length) add("Entry", "🧳", "Biggest group: " + M.persona[0][0] + " (" + M.persona[0][1] + " of " + M.n + ")", "Personas are hypotheses to test, not validated segments.");

  // after you paid
  const pre = top_(M.preIssue, ["None", "Can't recall"]);
  if (pre) add("Mid", "🛂", "After paying, the top gap was: " + pre[0] + " (" + pre[1] + " of " + M.preIssue.base + ")", P_(M.preNone) + " said nothing was missing or late before the trip.");
  if (M.change.base) add("Mid", "🔁", M.changeAsked + " of " + M.change.base + " needed to change the booking after paying; " + M.changeHard + " found it hard",
    "Hard = had to chase, paid extra, or couldn't change it.");
  const asked = (M.updates.rows.filter(function (x) { return x[0] === "I had to keep asking"; })[0] || [0, 0, 0]);
  const inApp = (M.updates.rows.filter(function (x) { return x[0] === "In the app"; })[0] || [0, 0, 0]);
  const upTop = top_(M.updates);
  if (upTop) add("Mid", "📲", "After paying, most were kept in the loop " + upTop[0].replace(/^(On|By) /, "via ").toLowerCase() + " (" + upTop[1] + " of " + M.updates.base + ")",
    inApp[1] + " mainly through an app; " + asked[1] + " had to keep asking.");

  // on the trip
  const wt = M.worst.rows[0];
  if (wt) add("Mid", "🎯", "Most common main problem on the trip: " + wt[0] + " (" + wt[1] + " of " + M.worst.base + ")", "Share of reported main problems in this sample, not how often it happens in the market.");
  if (M.tripIssue.length) {
    const t = M.tripIssue[0];
    add("Mid", "🔥", "Highest reported impact: " + t[0], t[1] + " of " + M.tripIssueBase + " had it. Where it was the main problem: severity " + (t[4] ? t[4].toFixed(1) : "–") + "/5, " + P_(t[5]) + " sorted quickly by the company or app, " + P_(t[6]) + " never sorted.");
  }
  if (M.sorted.base) {
    const k = function (v) { return (M.sorted.rows.filter(function (x) { return x[0] === v; })[0] || [0, 0])[1]; };
    add("Mid", "🧰", k("Quickly, by the travel company or app") + " of " + M.sorted.base + " problems were sorted quickly by the company or app",
      k("Only after I chased them") + " only after chasing, " + k("I sorted it myself") + " sorted it themselves, " + k("It never got sorted") + " never sorted.");
  }

  // in the app
  const w = M.appWantsRanked;
  if (w.length && w[0][1] > 0) add("High", "📱", "Top ask for the app after paying: " + w[0][0] + " (" + w[0][1] + " of " + M.appWants.base + ")",
    (w[1] ? "Then " + w[1][0] + " (" + w[1][1] + ")" + (w[2] ? " and " + w[2][0] + " (" + w[2][1] + ")." : ".") : "") + " " + M.appNone + " said None or Not sure.");
  const val = M.painToApp.filter(function (x) { return x[4].indexOf("Both line up") >= 0; });
  const hid = M.painToApp.filter(function (x) { return x[4].indexOf("low ask") >= 0; });
  if (val.length) add("High", "✅", "Reported problem and app ask line up: " + val.slice(0, 3).map(function (x) { return x[2]; }).filter(function (v, i, a) { return a.indexOf(v) === i; }).join("; "), "Strongest candidates for the post-purchase experience. Explore them in the 15-minute interviews.");
  if (hid.length) add("High", "🕳️", "Problems people hit but didn't ask the app to solve: " + hid.slice(0, 2).map(function (x) { return x[0].replace(/\s+\(.*\)$/, ""); }).join("; "), "Solve these quietly in service rather than as a feature.");
  const seg = M.appBySegment.rows.filter(function (r) { return r[1] >= 3; });
  if (seg.length >= 2) {
    const topOf = function (r) { let bi = 2; for (let i = 3; i < r.length; i++) if (r[i] > r[bi]) bi = i; return M.appBySegment.cols[bi - 2]; };
    add("High", "💼", seg.map(function (r) { return r[0] + ": " + topOf(r); }).join(" · "), "Top app ask by trip type. Keep business and leisure findings apart.");
  }
  return out;
}

/* ============================== render helpers ============================== */
function resetSheet_(sh) {
  sh.getCharts().forEach(function (c) { sh.removeChart(c); });
  sh.clear(); sh.clearConditionalFormatRules();
  sh.getRange(1, 1, sh.getMaxRows(), sh.getMaxColumns()).breakApart();
  sh.setHiddenGridlines(true);
  sh.getRange(1, 1, sh.getMaxRows(), sh.getMaxColumns()).setFontFamily(FONT_BODY).setFontSize(10).setFontColor(B.ink).setVerticalAlignment("middle");
}
function layout_(sh, widths) {
  if (sh.getMaxColumns() < widths.length + 12) sh.insertColumnsAfter(sh.getMaxColumns(), widths.length + 12 - sh.getMaxColumns());
  widths.forEach(function (px, i) { sh.setColumnWidth(i + 1, px); });
}
function pageHead_(sh, title, sub) {
  sh.getRange(2, 2).setValue(title).setFontFamily(FONT_HEAD).setFontSize(20).setFontWeight("bold").setFontColor(B.ink);
  sh.getRange(3, 2).setValue(sub).setFontColor(B.muted).setFontSize(10);
  sh.setRowHeight(2, 40);
}
function blockTitle_(sh, r, c, title, note) {
  sh.getRange(r, c).setValue(title).setFontFamily(FONT_HEAD).setFontSize(12).setFontWeight("bold").setFontColor(B.ink);
  if (note) sh.getRange(r + 1, c).setValue(note).setFontColor(B.muted).setFontSize(9);
}
function styleHeader_(rng) {
  rng.setBackground(B.ink).setFontColor(B.white).setFontWeight("bold").setFontSize(9).setWrap(true).setVerticalAlignment("middle");
}
function styleRows_(rng) {
  rng.setBorder(null, null, true, null, null, true, B.line, SpreadsheetApp.BorderStyle.SOLID);
  const n = rng.getNumRows();
  for (let i = 0; i < n; i += 2) rng.offset(i, 0, 1, rng.getNumColumns()).setBackground(B.soft);
}
function kpis_(sh, r, c, items) {
  items.forEach(function (k, i) {
    sh.getRange(r, c + i).setValue(k[0]).setFontSize(9).setFontColor(B.muted).setFontWeight("bold").setBackground(B.mist);
    sh.getRange(r + 1, c + i).setFormula(k[1]).setFontFamily(FONT_HEAD).setFontSize(20).setFontWeight("bold").setFontColor(B.ink).setBackground(B.mist).setHorizontalAlignment("left");
    if (k[2]) sh.getRange(r + 1, c + i).setNumberFormat(k[2]);
  });
  sh.setRowHeight(r + 1, 44);
}
function bar_(cellA1, max, color) {
  return "=SPARKLINE(" + cellA1 + ",{\"charttype\",\"bar\";\"max\"," + (max || 1) + ";\"color1\",\"" + (color || B.blue) + "\"})";
}
function colA1_(c) { let s = ""; while (c > 0) { const m = (c - 1) % 26; s = String.fromCharCode(65 + m) + s; c = Math.floor((c - 1) / 26); } return s; }

/**
 * Writes one table block and returns the next free row.
 * spec: {title, note, head:[...], rows:[[...]], fmt:[...per column: "pct"|"int"|"dec1"|"text"], bar:{col, max, color},
 *        chart:{type, title, label:0, values:[1], height}, heat:[firstCol,lastCol]}
 */
function block_(sh, r, spec) {
  const c = 2;
  // Every share is n/N: state N (and who it is) under the title whenever a base is supplied.
  const note = spec.base !== undefined
    ? (spec.note ? spec.note + "  " : "") + "N = " + spec.base + " " + (spec.baseLabel || "who answered") + ". People = n, share = n ÷ N."
    : spec.note;
  blockTitle_(sh, r, c, spec.title, note);
  const top = r + 2;
  let head = spec.head.slice(), rows = spec.rows.map(function (x) { return x.slice(); });
  if (!rows.length) rows = [["No data yet"].concat(head.slice(1).map(function () { return ""; }))];
  const barCol = spec.bar ? head.length : -1;
  if (spec.bar) head.push("");
  const w = head.length;
  sh.getRange(top, c, 1, w).setValues([head]);
  styleHeader_(sh.getRange(top, c, 1, w));
  const vals = rows.map(function (row) {
    const out = row.map(function (v) { return v === null || v === undefined ? "" : v; });
    if (spec.bar) out.push("");
    return out;
  });
  sh.getRange(top + 1, c, vals.length, w).setValues(vals);
  (spec.fmt || []).forEach(function (f, i) {
    const rg = sh.getRange(top + 1, c + i, vals.length, 1);
    if (f === "pct") rg.setNumberFormat("0%");
    else if (f === "int") rg.setNumberFormat("#,##0");
    else if (f === "dec1") rg.setNumberFormat("0.0");
    else if (f === "time") rg.setNumberFormat("d mmm");
  });
  if (spec.bar && spec.rows.length) {
    const src = colA1_(c + spec.bar.col);
    sh.getRange(top + 1, c + barCol, vals.length, 1).setFormulas(vals.map(function (_, i) { return [bar_(src + (top + 1 + i), spec.bar.max, spec.bar.color)]; }));
  }
  styleRows_(sh.getRange(top + 1, c, vals.length, w));
  sh.getRange(top + 1, c, vals.length, 1).setWrap(true);
  if (spec.heat && spec.rows.length) {
    const rules = sh.getConditionalFormatRules();
    rules.push(SpreadsheetApp.newConditionalFormatRule().setGradientMinpointWithValue(B.white, SpreadsheetApp.InterpolationType.NUMBER, "0")
      .setGradientMaxpoint(B.sun).setRanges([sh.getRange(top + 1, c + spec.heat[0], vals.length, spec.heat[1] - spec.heat[0] + 1)]).build());
    sh.setConditionalFormatRules(rules);
  }
  let height = vals.length + 3;
  if (spec.chart && spec.rows.length) {
    const ch = spec.chart;
    const cb = sh.newChart().setChartType(Charts.ChartType[ch.type || "BAR"])
      .addRange(sh.getRange(top, c + (ch.label || 0), vals.length + 1, 1));
    (ch.values || [1]).forEach(function (v) { cb.addRange(sh.getRange(top, c + v, vals.length + 1, 1)); });
    const hpx = ch.height || Math.max(220, Math.min(420, 60 + vals.length * 26));
    cb.setNumHeaders(1).setPosition(r, spec.chartCol || 9, 0, 0)
      .setOption("title", ch.title || spec.title).setOption("legend", { position: ch.legend ? "bottom" : "none" })
      .setOption("colors", ch.colors || [B.blue, B.coral, B.lagoon, B.sun, "#8A3FFC", B.ink, "#9AA3D9"])
      .setOption("width", ch.width || 520).setOption("height", hpx)
      .setOption("titleTextStyle", { color: B.ink, fontSize: 12, bold: true })
      .setOption("backgroundColor", B.white);
    if (ch.type === "PIE") cb.setOption("pieHole", 0.5).setOption("legend", { position: "right" });
    if (ch.stacked) cb.setOption("isStacked", "percent");
    sh.insertChart(cb.build());
    height = Math.max(height, Math.ceil(hpx / 21) + 2);
  }
  return r + height + 1;
}

function nav_(sh, ss, r) {
  const tabs = [T.overview, T.dropoff, T.pain, T.app, T.insights, T.quality];
  const f = tabs.map(function (name) {
    const t = ss.getSheetByName(name);
    return t ? "=HYPERLINK(\"#gid=" + t.getSheetId() + "\",\"" + name + "\")" : "";
  });
  sh.getRange(r, 2, 1, f.length).setFormulas([f]).setFontWeight("bold").setFontColor(B.blue).setBackground(B.mist).setHorizontalAlignment("center");
}
function stamp_(sh, M) {
  sh.getRange(1, 2).setValue("Updated " + Utilities.formatDate(M.now, CFG.TZ, "d MMM yyyy, h:mm a") + " IST" + (M.demo ? "   ·   includes " + M.demo + " demo responses" : ""))
    .setFontSize(8).setFontColor(B.muted);
}
const D3 = function (d) { return d.rows.map(function (x) { return [x[0], x[1], x[2]]; }); };

/* ============================== tabs ============================== */
function renderOverview_(ss, M, data) {
  const sh = sheet_(ss, T.overview);
  resetSheet_(sh);
  layout_(sh, [20, 240, 110, 110, 110, 110, 110, 20]);
  stamp_(sh, M);
  pageHead_(sh, "✈️ Trip Debrief: live dashboard", "Who is answering, how many finish, and where they come from. Top numbers are live; tables refresh within a minute of each new response.");
  nav_(sh, ss, 4);
  const rh = ss.getSheetByName(T.responses).getRange(1, 1, 1, ss.getSheetByName(T.responses).getLastColumn()).getValues()[0];
  const fu = colA1_(rh.indexOf("followup") + 1);
  kpis_(sh, 6, 2, [
    ["Started", "=COUNTIFS(Sessions!$A$2:$A,\"?*\",Sessions!$A$2:$A,\"<>test-*\")", "#,##0"],
    ["Completed", "=COUNTIFS(Sessions!$D$2:$D,\"Completed\",Sessions!$A$2:$A,\"<>test-*\")", "#,##0"],
    ["Completion rate", "=IFERROR(C7/(B7-COUNTIFS(Sessions!$D$2:$D,\"Not eligible\",Sessions!$A$2:$A,\"<>test-*\")),0)", "0%"],
    ["Live right now", "=COUNTIFS(Sessions!$A$2:$A,\"<>test-*\",Sessions!$D$2:$D,\"In progress\",Sessions!$C$2:$C,\">=\"&(NOW()-" + CFG.LIVE_MIN + "/1440))", "#,##0"],
    ["Median minutes", "=IFERROR(MEDIAN(FILTER(Sessions!$M$2:$M,Sessions!$D$2:$D=\"Completed\",LEFT(Sessions!$A$2:$A,5)<>\"test-\")),0)", "0.0"],
    ["Want a call", "=COUNTIFS(Responses!$" + fu + "$2:$" + fu + ",\"Yes, happy to chat\",Responses!$B$2:$B,\"<>test-*\")", "#,##0"]
  ]);
  let r = 10;
  r = block_(sh, r, { title: "Responses over the last 14 days", note: "Started vs completed per day.", head: ["Day", "Started", "Completed"],
    rows: M.daily, fmt: ["text", "int", "int"], chart: { type: "COLUMN", values: [1, 2], legend: true, title: "Started vs completed" } });
  r = block_(sh, r, { title: "Completion by questionnaire version", note: "v3 is the short post-purchase version (about 3 minutes). v1 and v2 were longer.",
    head: ["Version", "Started", "Completed", "Completion"], rows: M.byVersion, fmt: ["text", "int", "int", "pct"], bar: { col: 3, color: B.lagoon } });
  r = block_(sh, r, { title: "Traveller types", note: "Persona from who they travelled with and why: a hypothesis to test, not a validated segment.", base: M.n, baseLabel: "completed responses", head: ["Persona", "People", "Share"],
    rows: M.persona, fmt: ["text", "int", "pct"], bar: { col: 2 }, chart: { type: "PIE", values: [1] } });
  r = block_(sh, r, { title: "Main reason for the trip", head: ["Purpose", "People", "Share"], rows: D3(M.purpose), base: M.purpose.base, fmt: ["text", "int", "pct"], bar: { col: 2 }, chart: { type: "BAR", values: [1] } });
  r = block_(sh, r, { title: "Who they travelled with", note: "Multi-select, so shares add up to more than 100%.", head: ["Companions", "People", "Share"], rows: D3(M.companions), base: M.companions.base, fmt: ["text", "int", "pct"], bar: { col: 2 }, chart: { type: "BAR", values: [1] } });
  r = block_(sh, r, { title: "Who they booked with", head: ["Booked with", "People", "Share"], rows: D3(M.arranged), base: M.arranged.base, fmt: ["text", "int", "pct"], bar: { col: 2 }, chart: { type: "BAR", values: [1] } });
  r = block_(sh, r, { title: "Travel companies and agents", note: "Optional. Holiday Tribe is listed so its evidence can be separated from other providers.", head: ["Company", "People", "Share"], rows: D3(M.agency).filter(function (x) { return x[1] > 0; }), base: M.agency.base, fmt: ["text", "int", "pct"], bar: { col: 2 } });
  r = block_(sh, r, { title: "Completion by source", note: "Add ?utm_source=whatsapp (or linkedin, instagram…) to the link you share to fill this in.", head: ["Source", "Started", "Completed", "Completion"], rows: M.bySource, fmt: ["text", "int", "int", "pct"], bar: { col: 3, color: B.lagoon } });
  r = block_(sh, r, { title: "Completion by device", head: ["Device", "Started", "Completed", "Completion"], rows: M.byDevice, fmt: ["text", "int", "int", "pct"], bar: { col: 3, color: B.lagoon } });
  r = block_(sh, r, { title: "Completion by trip purpose", head: ["Purpose", "Started", "Completed", "Completion"], rows: M.dropByPurpose, fmt: ["text", "int", "int", "pct"], bar: { col: 3, color: B.lagoon } });
  sh.setFrozenRows(4);
}

function renderPain_(ss, M) {
  const sh = sheet_(ss, T.pain);
  resetSheet_(sh);
  layout_(sh, [20, 280, 90, 90, 90, 90, 90, 90, 90, 20]);
  stamp_(sh, M);
  pageHead_(sh, "🔍 After you paid, and on the trip", "The post-purchase experience: what was missing after paying, booking changes, how people were kept in the loop, what went wrong on the trip, and how it got sorted.");
  nav_(sh, ss, 4);
  let r = 6;
  r = block_(sh, r, { title: "After paying: what was missing, unclear or late", note: P_(M.preNone) + " said nothing. Multi-select, so shares can add up to more than 100%.",
    head: ["Gap", "People", "Share"], rows: D3(M.preIssue).filter(function (x) { return x[0] !== "None" && x[0] !== "Can't recall"; }), base: M.preIssue.base, fmt: ["text", "int", "pct"], bar: { col: 2, color: B.coral }, chart: { type: "BAR", values: [1], colors: [B.coral] } });
  r = block_(sh, r, { title: "Changing the booking after paying", note: M.changeAsked + " needed a change; " + M.changeHard + " found it hard (chased, paid extra or couldn't).",
    head: ["Change", "People", "Share"], rows: D3(M.change), base: M.change.base, fmt: ["text", "int", "pct"], bar: { col: 2, color: B.blue }, chart: { type: "PIE", values: [1] } });
  r = block_(sh, r, { title: "How they were kept in the loop after paying", head: ["Mostly via", "People", "Share"], rows: D3(M.updates), base: M.updates.base, fmt: ["text", "int", "pct"], bar: { col: 2, color: B.blue }, chart: { type: "BAR", values: [1] } });
  r = block_(sh, r, { title: "On the trip: every problem reported", note: P_(M.tripNone) + " had no problem or couldn't recall one. 'Main for' = how many said this one affected them most; severity and sorting are read from those people only. Opportunity = share × severity.",
    head: ["Problem", "People", "Share", "Main for", "Severity /5", "Sorted fast", "Never sorted", "Opportunity"], rows: M.tripIssue, base: M.tripIssueBase,
    fmt: ["text", "int", "pct", "int", "dec1", "pct", "pct", "int"], bar: { col: 7, max: 100, color: B.coral }, chart: { type: "BAR", values: [7], colors: [B.coral], title: "Opportunity score" }, chartCol: 12 });
  r = block_(sh, r, { title: "The main problem", note: "Share of reported main problems in this sample, not how often each happens in the market.",
    head: ["Main problem", "People", "Share"], rows: M.worst.rows, base: M.worst.base, baseLabel: "who had at least one problem", fmt: ["text", "int", "pct"], bar: { col: 2, color: B.coral }, chart: { type: "PIE", values: [1] } });
  r = block_(sh, r, { title: "How much it affected the trip", note: "Average " + (M.tripSev.avg ? M.tripSev.avg.toFixed(1) : "–") + " out of 5. A feeling of severity, not a measured cost.", head: ["Severity", "People", "Share"], rows: M.tripSev.rows, base: M.tripSev.n, fmt: ["text", "int", "pct"], bar: { col: 2, color: B.coral }, chart: { type: "COLUMN", values: [1], colors: [B.coral] } });
  r = block_(sh, r, { title: "How it got sorted", head: ["Sorted", "People", "Share"], rows: D3(M.sorted), base: M.sorted.base, baseLabel: "who had a problem", fmt: ["text", "int", "pct"], bar: { col: 2, color: B.lagoon }, chart: { type: "PIE", values: [1], colors: [B.lagoon, B.sun, B.blue, "#9AA3D9", B.coral, B.ink] } });
  r = block_(sh, r, { title: "How it got sorted, by who they booked with", note: "Share of each group's problems. Small groups: read the counts.",
    head: ["Booked with", "People", "Fast by company/app", "Only after chasing", "Sorted it myself", "Never sorted"], rows: M.sortedByArranged, fmt: ["text", "int", "pct", "pct", "pct", "pct"], heat: [2, 5] });
  sh.setFrozenRows(4);
}

function renderApp_(ss, M) {
  const sh = sheet_(ss, T.app);
  resetSheet_(sh);
  layout_(sh, [20, 280, 90, 110, 110, 110, 110, 110, 110, 20]);
  stamp_(sh, M);
  pageHead_(sh, "📱 In the app, after paying", "What people want a travel app to do once they've paid: the core of the post-purchase experience. Up to 3 picks each; None and Not sure are allowed.");
  nav_(sh, ss, 4);
  let r = 6;
  r = block_(sh, r, { title: "What the app should do after paying", note: M.appNone + " said None or Not sure. Up to 3 picks, so shares add up to more than 100%.",
    head: ["Ask", "People", "Share"], rows: D3({ rows: M.appWantsRanked }), base: M.appWants.base, fmt: ["text", "int", "pct"], bar: { col: 2, color: "#8A3FFC" }, chart: { type: "BAR", values: [1], colors: ["#8A3FFC"] } });
  r = block_(sh, r, { title: "Reported problems vs what they ask the app for", note: "Problem = share who reported it. Ask = share who want the matching app help. Use it to pick what to explore in interviews, not as proof of demand.",
    head: ["Problem", "Reported", "Matching ask", "Ask share", "Signal"], rows: M.painToApp, fmt: ["text", "pct", "text", "pct", "text"], heat: [1, 1] });
  r = block_(sh, r, { title: "Top asks by trip type", note: "Share of each trip type picking the ask. Keep business and leisure apart.",
    head: ["Trip type", "People"].concat(M.appBySegment.cols), rows: M.appBySegment.rows, fmt: ["text", "int"].concat(M.appBySegment.cols.map(function () { return "pct"; })), heat: [2, 1 + M.appBySegment.cols.length] });
  r = block_(sh, r, { title: "Top asks by traveller type", note: "Personas are hypotheses; use counts below 10.",
    head: ["Persona", "People"].concat(M.appByPersona.cols), rows: M.appByPersona.rows, fmt: ["text", "int"].concat(M.appByPersona.cols.map(function () { return "pct"; })), heat: [2, 1 + M.appByPersona.cols.length] });
  r = block_(sh, r, { title: "Top asks by how they were kept in the loop", note: "Do people who had to keep asking want different things from the app?",
    head: ["Kept in the loop via", "People"].concat(M.appByUpdates.cols), rows: M.appByUpdates.rows, fmt: ["text", "int"].concat(M.appByUpdates.cols.map(function () { return "pct"; })), heat: [2, 1 + M.appByUpdates.cols.length] });
  r = block_(sh, r, { title: "Interview recruitment", note: "Opt-in is for research only: not product demand, and not consent to marketing or recording. Two preferred times are not a booked interview.",
    head: ["Stage", "People"], rows: M.recruit, fmt: ["text", "int"] });
  sh.setFrozenRows(4);
}

function renderInsights_(ss, M) {
  const sh = sheet_(ss, T.insights);
  resetSheet_(sh);
  layout_(sh, [20, 90, 50, 380, 560, 170, 240, 60]);
  stamp_(sh, M);
  pageHead_(sh, "💡 Insights", "Written automatically from the data on every refresh. Entry = who and how many. Mid = what happened after paying and on the trip. High = what the app should do after paying.");
  nav_(sh, ss, 4);
  let r = renderAiRead_(sh, 6);
  sh.getRange(r, 2, 1, 4).setValues([["Level", "", "Insight", "So what"]]);
  styleHeader_(sh.getRange(r, 2, 1, 4));
  const rows = M.insights.map(function (x) { return [x[0], x[1], x[2], x[3]]; });
  if (rows.length) {
    sh.getRange(r + 1, 2, rows.length, 4).setValues(rows).setWrap(true).setVerticalAlignment("top");
    sh.getRange(r + 1, 4, rows.length, 1).setFontWeight("bold").setFontSize(11);
    sh.getRange(r + 1, 3, rows.length, 1).setFontSize(16).setHorizontalAlignment("center");
    styleRows_(sh.getRange(r + 1, 2, rows.length, 4));
    const rules = ["Entry", "Mid", "High"].map(function (lv, i) {
      return SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo(lv).setBackground([B.mist, "#FFF4D6", "#E8F9F4"][i]).setFontColor(B.ink).setBold(true)
        .setRanges([sh.getRange(r + 1, 2, rows.length, 1)]).build();
    });
    sh.setConditionalFormatRules(rules);
  }
  r += rows.length + 3;
  const q = M.quotes.slice(0, 60).map(function (x) { return [x[0], "💬", x[1] + ", " + x[2], x[4], x[3], x[5], "v" + x[6]]; });
  r = block_(sh, r, { title: "Voice of the traveller", note: "Only words people typed themselves (prompts are never inserted). Each story links to its session id in Responses.",
    head: ["When", "", "Who and context", "In their words", "Their rating", "Session id", "Version"], rows: q, fmt: ["time", "text", "text", "text", "text", "text", "text"] });
  if (q.length) sh.getRange(r - q.length - 1, 2, q.length, 7).setWrap(true).setVerticalAlignment("top");
  sh.setFrozenRows(4);
}

function renderQuality_(ss, M) {
  const sh = sheet_(ss, T.quality);
  resetSheet_(sh);
  layout_(sh, [20, 340, 170, 520, 20]);
  stamp_(sh, M);
  pageHead_(sh, "✅ Research quality", "How much to trust the numbers: what's in the sample, what's missing, and what was never collected. No problem, can't recall, skipped and missing are always kept apart.");
  nav_(sh, ss, 4);
  let r = 6;
  r = block_(sh, r, { title: "Evidence checks", note: "n of N means n people out of the N who were asked.", head: ["Check", "Value", "What it means"], rows: M.quality, fmt: ["text", "text", "text"] });
  sh.getRange(9, 3, M.quality.length, 1).setHorizontalAlignment("left"); // header is row 8, data from row 9
  sh.getRange(9, 4, M.quality.length, 1).setWrap(true).setFontColor(B.muted);
  r = block_(sh, r, { title: "Questions added in the short version (v3)", note: "Earlier versions never asked these, so they show as not collected, not as zero.",
    head: ["Question", "People who answered", ""], rows: M.notCollected.map(function (x) { return [x[0], x[1], ""]; }), fmt: ["text", "text", "text"] });
  r = block_(sh, r, { title: "How to read this dashboard", head: ["Rule", "", ""], rows: [
    ["Every share is n ÷ N, and N is stated under each table title.", "", ""],
    ["Multi-select questions can add up to more than 100%.", "", ""],
    ["App asks show what people want within the menu shown. They are not adoption or willingness to pay.", "", ""],
    ["The main-problem share describes this sample's reported main problems, not market-wide incidence.", "", ""],
    ["Personas are hypotheses to test. Use counts for small groups.", "", ""],
    ["Test records (?test=1 links) and demo data are never counted. Quotes link to their session id for checking.", "", ""],
    ["Answers from earlier, longer versions are kept in Responses. Questions dropped in v3 are no longer charted.", "", ""]
  ], fmt: ["text", "text", "text"] });
  sh.setFrozenRows(4);
}

/* ============================== AI read (optional) ============================== */
// A Gemini model on OpenRouter writes a plain-English read of the dashboard at the top of 💡 Insights.
// The key lives ONLY in Project Settings → Script properties as OPENROUTER_API_KEY, never in this file:
// Code.gs is published with the website. Only aggregated counts and the stories people typed are sent;
// names, phone numbers and session ids never leave the Sheet.
const AI = { URL: "https://openrouter.ai/api/v1/chat/completions", MODEL: "google/gemini-3.8-flash", MIN_NEW: 3, MIN_GAP_MIN: 30 };

/** Menu item: write (or rewrite) the AI read now. */
function aiSummary() {
  const ss = ss_(), p = PropertiesService.getScriptProperties();
  if (!p.getProperty("OPENROUTER_API_KEY")) {
    ss.toast("Add OPENROUTER_API_KEY in Apps Script → Project Settings → Script properties, then try again.", "🤖 AI read", 12);
    return;
  }
  const d = readData_(ss), M = analyze_(d.R, d.S, new Date(), d.tests);
  const ok = aiWrite_(M);
  refreshDashboard();
  ss.toast(ok === true ? "AI read updated at the top of 💡 Insights." : "The AI read was not updated: " + ok, "🤖 AI read", 12);
}

/** Called from tick: refresh the AI read when enough new responses arrived and it has been a while. */
function aiMaybe_(M) {
  const p = PropertiesService.getScriptProperties();
  if (!p.getProperty("OPENROUTER_API_KEY") || !M.n) return;
  let last = {};
  try { last = JSON.parse(p.getProperty("AI_SUMMARY") || "{}"); } catch (e) { last = {}; }
  if (last.at && (M.n - (last.n || 0) < AI.MIN_NEW || Date.now() - last.at < AI.MIN_GAP_MIN * 60000)) return;
  if (aiWrite_(M) === true) p.setProperty("dirty", "2"); // re-render Insights on the next tick
}

/** Stores a new AI read. Returns true, or a short reason it failed. A failed call never replaces a good read. */
function aiWrite_(M) {
  const p = PropertiesService.getScriptProperties();
  try {
    const model = p.getProperty("AI_MODEL") || AI.MODEL;
    const text = aiCall_(p.getProperty("OPENROUTER_API_KEY"), model, aiBrief_(M));
    p.setProperty("AI_SUMMARY", JSON.stringify({ at: Date.now(), n: M.n, model: model, text: text.slice(0, 8000) }));
    return true;
  } catch (e) { console.warn("AI read failed: " + e.message); return e.message.slice(0, 160); }
}

/** A usable read has its headline and findings sections. Thinking models can run out of room and return fragments. */
function aiValid_(text) { return /HEADLINE/i.test(text || "") && /KEY FINDINGS/i.test(text || ""); }

/** Normalises bullets ("* - x", "* x", "• x" → "- x") and drops lines that are only punctuation. */
function aiClean_(text) {
  return String(text || "").replace(/\*\*/g, "").split(/\r?\n/).map(function (x) {
    return x.replace(/^\s*(?:[*•]\s*)+(?:-\s*)?/, "- ").replace(/\s+$/, "");
  }).filter(function (x) { return !x.trim() || /[A-Za-z0-9]/.test(x); }).join("\n").trim();
}

/** The numbers the model is allowed to use: aggregated counts with their bases, plus typed stories. No contact data. */
function aiBrief_(M) {
  const rows = function (d, k) { return d.rows.filter(function (x) { return x[1] > 0; }).slice(0, k || 12).map(function (x) { return [x[0], x[1]]; }); };
  return {
    survey: "Trip Debrief: research on the post-purchase experience of booking an international trip (after paying, before and during the trip) and what travellers want a travel app to do after they've paid. Mostly Indian travellers.",
    completed: M.n, eligible_starters: M.sessions.eligible, completion_rate: Math.round(M.sessions.rate * 100) + "%",
    short_version_responses: M.curN, median_minutes_short_version: M.minutesCur,
    personas: M.persona.map(function (x) { return [x[0], x[1]]; }),
    trip_purpose: { base: M.purpose.base, rows: rows(M.purpose) },
    booked_with: { base: M.arranged.base, rows: rows(M.arranged) },
    after_paying_missing_unclear_late: { base: M.preIssue.base, rows: rows(M.preIssue) },
    booking_change_after_paying: { base: M.change.base, rows: rows(M.change) },
    kept_in_the_loop_via: { base: M.updates.base, rows: rows(M.updates) },
    trip_problems: { base: M.tripIssueBase, columns: ["problem", "people", "share", "main_for", "severity_of_5", "sorted_fast_share", "never_sorted_share"],
      rows: M.tripIssue.map(function (x) { return [x[0], x[1], Math.round(x[2] * 100) + "%", x[3], x[4] ? Math.round(x[4] * 10) / 10 : null, Math.round(x[5] * 100) + "%", Math.round(x[6] * 100) + "%"]; }) },
    main_problem: { base: M.worst.base, rows: M.worst.rows.map(function (x) { return [x[0], x[1]]; }) },
    how_it_got_sorted: { base: M.sorted.base, rows: rows(M.sorted) },
    sorted_by_who_they_booked_with: { columns: ["booked_with", "people", "fast_by_company", "after_chasing", "self", "never"], rows: M.sortedByArranged.map(function (x) { return [x[0], x[1]].concat(x.slice(2).map(function (v) { return Math.round(v * 100) + "%"; })); }) },
    app_should_do_after_paying: { base: M.appWants.base, none_or_not_sure: M.appNone, rows: M.appWantsRanked.map(function (x) { return [x[0], x[1]]; }) },
    app_asks_by_trip_type: { columns: ["trip_type", "people"].concat(M.appBySegment.cols), rows: M.appBySegment.rows.map(function (x) { return [x[0], x[1]].concat(x.slice(2).map(function (v) { return Math.round(v * 100) + "%"; })); }) },
    problem_vs_app_ask: M.painToApp.map(function (x) { return [x[0], Math.round(x[1] * 100) + "%", x[2], Math.round(x[3] * 100) + "%"]; }),
    stories: M.quotes.slice(0, 30).map(function (x) { return x[2] + ": " + String(x[4]).slice(0, 300); })
  };
}

function aiCall_(key, model, brief) {
  const system = "You are a senior UX researcher. You analyse survey results for two founders building the post-purchase, in-app experience of a travel company. " +
    "Use ONLY the numbers in the data. Always cite counts as 'n of N'. Never claim market-wide incidence, demand, adoption or willingness to pay: " +
    "app asks are stated wants within a menu. Flag anything based on fewer than 10 people as early. Plain text only, no markdown tables, no bold, short lines.";
  const user = "Write the dashboard read with these sections, each starting with its heading on its own line:\n" +
    "HEADLINE: two sentences on the single most important post-purchase finding.\n" +
    "KEY FINDINGS: 4 to 6 lines, each starting with '- ', each with its numbers.\n" +
    "FIX OR BUILD FIRST: 3 lines starting with '- ', each tied to evidence (problem reported and/or app ask).\n" +
    "STORY THEMES: up to 4 lines starting with '- ': a theme, how many stories mention it, and a short quote under 15 words.\n" +
    "ASK IN THE 15-MINUTE INTERVIEWS: 3 questions starting with '- '.\n" +
    "CAVEATS: 1 to 2 lines.\n\nDATA:\n" + JSON.stringify(brief);
  // Gemini 3 models think before answering, and thinking counts against max_tokens. Keep thinking short and leave
  // plenty of room for the answer; if the answer still comes back cut off, try once more with a tighter thinking budget.
  const tries = [{ effort: "low", exclude: true }, { max_tokens: 1024, exclude: true }];
  let why = "";
  for (let i = 0; i < tries.length; i++) {
    const res = UrlFetchApp.fetch(AI.URL, {
      method: "post", contentType: "application/json", muteHttpExceptions: true,
      headers: { Authorization: "Bearer " + key, "X-Title": "Trip Debrief dashboard" },
      payload: JSON.stringify({ model: model, temperature: 0.2, max_tokens: 8000, reasoning: tries[i],
        messages: [{ role: "system", content: system }, { role: "user", content: user }] })
    });
    if (res.getResponseCode() !== 200) throw new Error("OpenRouter " + res.getResponseCode() + ": " + res.getContentText().slice(0, 200));
    const j = JSON.parse(res.getContentText());
    const c = j.choices && j.choices[0] || {}, m = c.message || {};
    const raw = Array.isArray(m.content) ? m.content.map(function (x) { return x && x.text || ""; }).join("") : String(m.content || "");
    const text = aiClean_(raw);
    if (aiValid_(text) && c.finish_reason !== "length") return text;
    why = c.finish_reason === "length" ? "the model ran out of room (finish_reason length)" : "the reply had no HEADLINE / KEY FINDINGS sections";
    console.warn("AI read attempt " + (i + 1) + ": " + why + ". Got " + raw.length + " chars.");
  }
  throw new Error(why + ". Try again, or set AI_MODEL in Script properties to another model.");
}

/** Writes the stored AI read at row r of the Insights tab and returns the next free row. */
function renderAiRead_(sh, r) {
  let s = null;
  try { s = JSON.parse(PropertiesService.getScriptProperties().getProperty("AI_SUMMARY") || "null"); } catch (e) { s = null; }
  if (s && !aiValid_(s.text)) s = null; // a cut-off read from before the fix is not shown
  const has = !!PropertiesService.getScriptProperties().getProperty("OPENROUTER_API_KEY");
  blockTitle_(sh, r, 2, "🤖 AI read (draft)", s ? "Written by " + s.model + " from " + s.n + " responses on " + Utilities.formatDate(new Date(s.at), CFG.TZ, "d MMM, h:mm a") +
    " IST. A draft: check every number against the tables before you quote it. Refreshes itself after " + AI.MIN_NEW + "+ new responses."
    : has ? "Not written yet. Use ✈️ Trip Debrief → Write AI read now." : "Off. Add OPENROUTER_API_KEY in Apps Script → Project Settings → Script properties, then use ✈️ Trip Debrief → Write AI read now.");
  r += 2;
  if (!s || !s.text) return r + 1;
  const lines = s.text.replace(/\*\*/g, "").split(/\n+/).map(function (x) { return x.trim(); }).filter(String).slice(0, 60);
  const rng = sh.getRange(r, 2, lines.length, 4);
  rng.mergeAcross();
  sh.getRange(r, 2, lines.length, 1).setValues(lines.map(function (x) { return [x]; })).setWrap(true).setVerticalAlignment("top").setFontSize(10);
  lines.forEach(function (x, i) {
    if (/^[A-Z][A-Z0-9 \-]+:?$/.test(x) || /^(HEADLINE|KEY FINDINGS|FIX OR BUILD FIRST|STORY THEMES|ASK IN THE|CAVEATS)/.test(x))
      sh.getRange(r + i, 2).setFontWeight("bold").setFontColor(B.blue).setFontFamily(FONT_HEAD);
  });
  sh.getRange(r, 2, lines.length, 4).setBackground("#F4F0FF");
  return r + lines.length + 2;
}

/* ============================== demo data ============================== */
/** Bulk-appends rows, growing the grid first (setValues can't write past the last row, appendRow can). */
function appendRows_(sh, rows) {
  if (!rows.length) return;
  const start = sh.getLastRow() + 1, need = start + rows.length - 1;
  if (need > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), need - sh.getMaxRows());
  sh.getRange(start, 1, rows.length, rows[0].length).setValues(rows);
}

function seedDemoData() {
  const ss = ss_();
  const demo = generateDemo_(80, 7);
  const ev = ss.getSheetByName(T.events), se = ss.getSheetByName(T.sessions), rs = ss.getSheetByName(T.responses);
  appendRows_(ev, demo.events);
  appendRows_(se, demo.sessions);
  const head = rs.getRange(1, 1, 1, rs.getLastColumn()).getValues()[0];
  const rows = demo.responses.map(function (x) {
    const meta = { submitted_at: x.at, sid: x.sid, persona: x.persona, minutes_taken: x.minutes, device: x.device, source: x.source, miles: 9000 + Math.round(Math.random() * 6000), version: FORM_VERSION };
    return head.map(function (h) {
      if (h === "answers_json") return JSON.stringify(x.a);
      if (h in meta) return meta[h];
      const v = x.a[h]; return v == null ? "" : (Array.isArray(v) ? v.join(" | ") : v);
    });
  });
  appendRows_(rs, rows);
  refreshDashboard();
  ss.toast("Loaded " + demo.sessions.length + " demo sessions. Remove them before sharing numbers.", "✈️ Trip Debrief", 8);
}

function clearDemoData() { removeByPrefix_(DEMO_PREFIX, "Demo data removed."); }
function clearTestData() { removeByPrefix_(TEST_PREFIX, "Test records removed."); }

function removeByPrefix_(prefix, msg) {
  const ss = ss_();
  // Rewrite each sheet without the matching rows in one pass; deleting thousands of rows one by one would time out.
  const lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try {
    [[T.events, 1], [T.sessions, 0], [T.responses, 1]].forEach(function (x) {
      const sh = ss.getSheetByName(x[0]);
      const n = sh.getLastRow() - 1, w = sh.getLastColumn();
      if (n < 1) return;
      const rng = sh.getRange(2, 1, n, w);
      const keep = rng.getValues().filter(function (r) { return String(r[x[1]]).indexOf(prefix) !== 0; });
      rng.clearContent();
      if (keep.length) sh.getRange(2, 1, keep.length, w).setValues(keep);
    });
  } finally { lock.releaseLock(); }
  refreshDashboard();
  ss.toast(msg, "✈️ Trip Debrief", 5);
}

/** Pure generator: realistic-looking answers with patterns worth discovering. */
function generateDemo_(count, seed) {
  let s = seed || 1;
  const rnd = function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  const pick = function (xs, w) {
    if (!w) return xs[Math.floor(rnd() * xs.length)];
    const t = w.reduce(function (a, b) { return a + b; }, 0); let x = rnd() * t;
    for (let i = 0; i < xs.length; i++) { x -= w[i]; if (x <= 0) return xs[i]; } return xs[xs.length - 1];
  };
  const some = function (xs, k, w) { const out = []; let guard = 0; while (out.length < k && guard++ < 50) { const v = pick(xs, w); if (out.indexOf(v) < 0) out.push(v); } return out; };
  const O = function (id) { return CAT_BY_ID[id].opts; };
  const now = Date.now();
  const events = [], sessions = [], responses = [];
  const sources = ["whatsapp", "linkedin", "instagram", "direct"], devices = ["mobile", "mobile", "mobile", "desktop"];

  for (let k = 0; k < count; k++) {
    const sid = "demo-" + Utilities.getUuid().slice(0, 13);
    const start = new Date(now - rnd() * 12 * 86400000);
    const device = pick(devices), source = pick(sources, [5, 3, 2, 2]);
    const a = {};
    a.gate_trip = rnd() < 0.06 ? "No" : "Yes";
    a.purpose = pick(O("purpose").slice(0, 4), [5, 3, 1.5, 2]);
    const biz = a.purpose !== "Leisure holiday";
    a.companions = a.purpose === "Work or client meetings" ? (rnd() < 0.6 ? ["I travelled alone"] : ["Colleagues"]) :
      a.purpose.indexOf("Company offsite") === 0 ? ["Colleagues"] :
        pick([["I travelled alone"], ["Partner or spouse"], ["Partner or spouse", "Children"], ["Friends"], ["Parents or other relatives", "Children"]], [2, 3, 2.5, 2.5, 1]);
    const alone = a.companions.indexOf("I travelled alone") >= 0;
    const family = a.companions.indexOf("Children") >= 0 || a.companions.indexOf("Parents or other relatives") >= 0;
    a.arranged = family ? pick(O("arranged"), [4, 3, 1, 1, 0]) : biz ? pick(O("arranged"), [1.5, 0.5, 2, 1, 3]) : pick(O("arranged"), [3, 1, 4, 2, 0]);
    const viaCo = a.arranged !== "I booked it all myself";
    if (viaCo && rnd() < 0.7) a.agency = some(O("agency").slice(0, 12), 1, [4, 5, 3, 2, 2, 2, 1, 1, 1, 3, 2, 2]);
    a.pre_issue = rnd() < 0.25 ? ["None"] : some(O("pre_issue").slice(0, 9), 1 + Math.floor(rnd() * 2.2), [4, 2, 3, 3, 2, 1, 2.5, 2, 1.5]);
    a.change = pick(O("change"), [5, 2, 1.5, 1, 0.5, 0.3]);
    a.updates = viaCo ? pick(O("updates"), [2, 4, 2, 1, 2, 0]) : pick(O("updates"), [1, 0.5, 1, 0, 0.3, 5]);
    a.trip_issue = rnd() < 0.22 ? ["No inconvenience at all"] : some(O("trip_issue").slice(0, 11), 1 + Math.floor(rnd() * 2.3), [6, 2, 3, 2.5, 2, 1.5, 1, 0.5, alone ? 0 : 2, 2, 1]);
    if (a.trip_issue[0] !== "No inconvenience at all") {
      if (a.trip_issue.length >= 2) a.trip_worst = pick(a.trip_issue);
      const main = a.trip_worst || a.trip_issue[0];
      const sev = main === "Flight delay or cancellation" || main === "Lost or delayed baggage" ? 3 + Math.floor(rnd() * 2.6) : 1 + Math.floor(rnd() * 3.5);
      a.trip_sev = Math.min(5, sev) + " - " + O("trip_sev")[Math.min(5, sev) - 1];
      a.sorted = viaCo ? pick(O("sorted"), [3, 3, 2, 1.5, 1, 0.5]) : pick(O("sorted"), [0.3, 0.5, 3, 4, 1, 0.5]);
      if (rnd() < 0.35) a.trip_sev_story = pick(["We lost about 6 hours because the rebooking only happened at the counter.", "The pickup never came and the agent's number went to voicemail, so we took a taxi.", "We waited three hours with no update; the app still said on time. In the end we rebooked ourselves."]);
    }
    a.app_wants = rnd() < 0.07 ? [pick(["None of these", "Not sure"])] :
      some(O("app_wants").slice(0, 10), 1 + Math.floor(rnd() * 3), [6, 5, 3, 4, a.updates === "I had to keep asking" ? 5 : 2.5, 3, 2, alone ? 0.3 : 2.5, 2, biz ? 1 : 2.5]);
    a.followup = rnd() < 0.35 ? "Yes, happy to chat" : "Not this time";
    if (a.followup === "Yes, happy to chat") { a.contact_name = pick(["Aanya", "Rohan", "Meera", "Vikram", "Isha", "Kabir"]); a.contact_phone = "+91 9" + Math.floor(100000000 + rnd() * 899999999); a.call_type = pick(["Phone call", "WhatsApp call"]); a.slot1 = "Sat, 28 Nov 2026, 7:00 PM"; a.slot2 = "Sun, 29 Nov 2026, 12:30 PM"; a.timezone = "IST, UTC+5:30 (India)"; }

    const persona = a.purpose.indexOf("Company offsite") === 0 ? "The Offsite Orchestrator" : a.purpose.indexOf("Work") === 0 ? "The Business Jetsetter" : family ? "The Family Navigator" :
      (a.companions.indexOf("Friends") >= 0 || a.companions.indexOf("Colleagues") >= 0) ? "The Squad Captain" : a.companions.indexOf("Partner or spouse") >= 0 ? "The Romantic Escapist" : alone ? "The Solo Explorer" : "The Globe Trotter";

    // walk the visible questions and decide where (if anywhere) this person stops
    const visibleIds = CATALOG.filter(function (q) {
      if (q.id === "contact" || q.id === "slots") return a.followup === "Yes, happy to chat";
      if (q.type === "tot") return a.bonus_optin === "Yes, show me";
      if (q.id === "trip_followups") return a.trip_followups !== undefined;
      return !q.conditional || a[q.id] !== undefined;
    });
    let stopAt = visibleIds.length;
    const gateAt = visibleIds.findIndex(function (q) { return q.id === "gate_trip"; });
    if (a.gate_trip === "No") stopAt = gateAt + 1; // answers the name and the trip question, then exits
    else if (rnd() < 0.32) {
      const hot = ["purpose", "pre_issue", "change", "trip_sev", "app_wants", "contact"];
      const target = rnd() < 0.7 ? pick(hot, [1, 1.5, 1, 2.5, 2, 1]) : visibleIds[1 + Math.floor(rnd() * (visibleIds.length - 2))].id;
      const ix = visibleIds.findIndex(function (q) { return q.id === target; });
      if (ix > 0) stopAt = ix;
    }
    let t = start.getTime();
    events.push([new Date(t), sid, "start", "", "", "", "", "", device, source]);
    let answered = 0, lastQ = null;
    const viewTo = a.gate_trip === "No" ? stopAt : stopAt + 1; // an exit shows no next question
    for (let j = 0; j < Math.min(viewTo, visibleIds.length); j++) {
      const q = visibleIds[j];
      const stageName = STAGE_NAMES[q.stage];
      t += 1500;
      events.push([new Date(t), sid, "view", q.i, q.id, stageName, "", "", device, source]);
      lastQ = q;
      if (j < stopAt) {
        const ms = Math.round((q.type === "chips" || q.type === "rank" || q.type === "tot" ? 9000 : 4000) + rnd() * 9000 + (q.story ? rnd() * 25000 : 0));
        t += ms;
        const v = q.type === "tot" ? "" : a[q.id];
        events.push([new Date(t), sid, "answer", q.i, q.id, stageName, Array.isArray(v) ? v.join(" | ") : (v == null ? "" : String(v)), ms, device, source]);
        answered++;
      }
    }
    const done = stopAt >= visibleIds.length;
    if (a.gate_trip === "No") events.push([new Date(t + 500), sid, "exit", "", "", "", "", "", device, source]);
    if (done) events.push([new Date(t + 800), sid, "complete", "", "", "", "", "", device, source]);
    const last = new Date(t + 800);
    const status = a.gate_trip === "No" ? "Not eligible" : done ? "Completed" : "Dropped";
    const minutes = Math.round((last - start) / 6000) / 10;
    const partial = {};
    visibleIds.slice(0, stopAt).forEach(function (q) {
      if (q.type === "tot") { Object.keys(a).forEach(function (k2) { if (k2.indexOf("tot_") === 0) partial[k2] = a[k2]; }); }
      else if (q.type === "contact") { partial.contact_name = a.contact_name; partial.contact_phone = a.contact_phone; partial.call_type = a.call_type; }
      else if (q.type === "slots") { partial.slot1 = a.slot1; partial.slot2 = a.slot2; partial.timezone = a.timezone; }
      else if (a[q.id] !== undefined) partial[q.id] = a[q.id];
    });
    ["pre_pain_story", "amend_outcome_story", "trip_sev_story", "delight_what_story"].forEach(function (k2) { if (a[k2] && partial[k2.replace("_story", "")] !== undefined) partial[k2] = a[k2]; });
    sessions.push([sid, start, last, status, lastQ ? lastQ.i : -1, done || !lastQ ? "" : lastQ.id, done ? "✅ Completed" : (lastQ ? lastQ.title : ""),
      done || !lastQ ? "" : STAGE_NAMES[lastQ.stage], answered, device, source, done ? last : "", done ? minutes : "", persona, a.purpose, JSON.stringify(partial), FORM_VERSION]);
    if (done) responses.push({ sid: sid, at: last, persona: persona, minutes: minutes, device: device, source: source, a: partial });
  }
  return { events: events, sessions: sessions, responses: responses };
}
