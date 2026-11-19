/**
 * Trip Debrief: live collector + dashboard for Google Sheets (Apps Script).
 *
 * Built 2026-11-19 from index.html (41 questions). Do not edit by hand: edit Code.template.gs and rebuild.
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
const CATALOG = [
 {
  "i": 0,
  "id": "name",
  "stage": "gate",
  "type": "name",
  "title": "First up, what's your name?"
 },
 {
  "i": 1,
  "id": "gate_trip",
  "stage": "gate",
  "type": "single",
  "title": "Have you taken an international trip?",
  "opts": [
   "Yes",
   "No"
  ]
 },
 {
  "i": 2,
  "id": "trip_count",
  "stage": "s1",
  "type": "single",
  "title": "How many trips abroad do you take in a typical year?",
  "opts": [
   "Just 1",
   "2 to 3",
   "4 to 6",
   "7 or more"
  ]
 },
 {
  "i": 3,
  "id": "dest",
  "stage": "s1",
  "type": "chips",
  "title": "On your most recent trip, where did you go?",
  "opts": [
   "UAE",
   "Thailand",
   "Singapore",
   "Indonesia (Bali)",
   "Vietnam",
   "Malaysia",
   "Maldives",
   "Sri Lanka",
   "Japan",
   "UK",
   "France",
   "Italy",
   "Switzerland",
   "Spain",
   "Türkiye",
   "USA",
   "Australia",
   "Somewhere else"
  ],
  "other": "Somewhere else"
 },
 {
  "i": 4,
  "id": "when",
  "stage": "s1",
  "type": "month",
  "title": "When did that trip start?"
 },
 {
  "i": 5,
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
  "i": 6,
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
  "i": 7,
  "id": "party",
  "stage": "s1",
  "type": "stepper",
  "title": "How many of you were travelling, including you?",
  "conditional": true,
  "max": 60
 },
 {
  "i": 8,
  "id": "arranged",
  "stage": "s1",
  "type": "single",
  "title": "How was the trip mainly arranged?",
  "opts": [
   "Through a travel company",
   "Through a local travel agent",
   "I booked it myself",
   "A combination",
   "Employer or company travel desk",
   "Someone else arranged it, not sure how"
  ]
 },
 {
  "i": 9,
  "id": "agency",
  "stage": "s1",
  "type": "chips",
  "title": "Which travel company or agent did you use?",
  "opts": [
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
   "Expedia",
   "Airbnb",
   "A local agent",
   "Another one"
  ],
  "optional": true,
  "conditional": true,
  "other": "Another one"
 },
 {
  "i": 10,
  "id": "role",
  "stage": "s1",
  "type": "single",
  "title": "What was your role in planning it?",
  "opts": [
   "I was the main planner",
   "We shared the planning",
   "Someone else arranged it",
   "I was the company organiser or travel coordinator"
  ]
 },
 {
  "i": 11,
  "id": "payer",
  "stage": "s1",
  "type": "single",
  "title": "Who paid for the trip?",
  "opts": [
   "Me or others in my travel party",
   "My employer (including reimbursement)",
   "Shared between employer and travellers",
   "Someone else",
   "Not sure or prefer not to say"
  ],
  "other": "Someone else"
 },
 {
  "i": 12,
  "id": "spend",
  "stage": "s1",
  "type": "single",
  "title": "Roughly what did the whole trip cost, for everyone?",
  "opts": [
   "Under ₹1 lakh",
   "₹1 to 3 lakh",
   "₹3 to 5 lakh",
   "₹5 to 10 lakh",
   "₹10 lakh or more",
   "Paid in another currency or unsure",
   "Employer paid, amount unknown",
   "Prefer not to say"
  ],
  "optional": true
 },
 {
  "i": 13,
  "id": "pre_issue",
  "stage": "s2",
  "type": "chips",
  "title": "Between booking and take-off, was anything missing, unclear or late?",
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
   "What to pack or local conditions",
   "None",
   "Can't recall"
  ],
  "exclusive": [
   "None",
   "Can't recall"
  ]
 },
 {
  "i": 14,
  "id": "pre_impact",
  "stage": "s2",
  "type": "scale",
  "title": "How much did that shake up your preparation?",
  "opts": [
   "Barely",
   "A little",
   "Some scrambling",
   "A lot",
   "Nearly derailed it"
  ],
  "conditional": true,
  "story": true
 },
 {
  "i": 15,
  "id": "pre_sorted",
  "stage": "s2",
  "type": "chips",
  "title": "After booking, which of these did you sort out for the trip?",
  "opts": [
   "Forex card or cash",
   "eSIM or roaming pack",
   "Travel or medical insurance",
   "Visa",
   "Airport transfers",
   "Lounge access",
   "Seat or cabin upgrade",
   "Restaurant reservations",
   "Tours and experiences",
   "Self-drive car hire",
   "Local apps like Grab, Uber or Bolt",
   "None of these"
  ],
  "exclusive": [
   "None of these"
  ]
 },
 {
  "i": 16,
  "id": "pre_pain",
  "stage": "s2",
  "type": "single",
  "title": "Which of those was the biggest hassle to sort?",
  "conditional": true,
  "dynamicFrom": "pre_sorted"
 },
 {
  "i": 17,
  "id": "trip_issue",
  "stage": "s3",
  "type": "multi",
  "title": "During the trip, what were the headaches?",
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
   "Splitting bills",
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
  "i": 18,
  "id": "trip_hit",
  "stage": "s3",
  "type": "chips",
  "title": "What did it cost you?",
  "opts": [
   "Time",
   "Money",
   "Plans",
   "Comfort",
   "Peace of mind"
  ],
  "conditional": true
 },
 {
  "i": 19,
  "id": "trip_sev",
  "stage": "s3",
  "type": "scale",
  "title": "How bad was the worst of it, honestly?",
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
  "i": 20,
  "id": "trip_contact",
  "stage": "s3",
  "type": "chips",
  "title": "Who did you reach out to?",
  "opts": [
   "Booking app support",
   "Travel agent",
   "Hotel staff",
   "Airline",
   "Driver or transfer company",
   "Company travel desk",
   "Friends or family",
   "Nobody, I sorted it myself"
  ],
  "conditional": true,
  "exclusive": [
   "Nobody, I sorted it myself"
  ]
 },
 {
  "i": 21,
  "id": "trip_followups",
  "stage": "s3",
  "type": "stepper",
  "title": "How many times did you have to follow up?",
  "conditional": true,
  "max": 30
 },
 {
  "i": 22,
  "id": "trip_resolved",
  "stage": "s3",
  "type": "single",
  "title": "Did it get resolved?",
  "opts": [
   "Yes, fully",
   "Partly",
   "No",
   "I gave up chasing"
  ],
  "conditional": true
 },
 {
  "i": 23,
  "id": "delight_who",
  "stage": "s3",
  "type": "single",
  "title": "Who made you feel looked after on this trip?",
  "opts": [
   "Agent or travel company",
   "Hotel",
   "Driver",
   "Airline",
   "An app",
   "A local or a stranger",
   "Nobody stood out"
  ]
 },
 {
  "i": 24,
  "id": "delight_what",
  "stage": "s3",
  "type": "chips",
  "title": "What did they do that helped?",
  "opts": [
   "Updated me before I had to ask",
   "Fixed a problem without me chasing",
   "Gave an upgrade or extra",
   "Waited for a late arrival",
   "Shared a great local tip",
   "Celebrated an occasion",
   "Handled bags or logistics",
   "Spoke my language"
  ],
  "conditional": true,
  "story": true
 },
 {
  "i": 25,
  "id": "tot",
  "stage": "s4",
  "type": "tot",
  "title": "Quick-fire: this or that?",
  "pairs": [
   [
    "Direct flight, higher fare",
    "Cheaper fare, longer layover"
   ],
   [
    "Five-star polish",
    "Verified real photos and spotless hygiene"
   ],
   [
    "A human travel agent",
    "An app that handles everything"
   ],
   [
    "One base for the whole trip",
    "Several stays, keep moving"
   ],
   [
    "Every hour planned",
    "Room to wander"
   ],
   [
    "AI acts, then tells me",
    "Ask me before every action"
   ]
  ]
 },
 {
  "i": 26,
  "id": "layover",
  "stage": "s4",
  "type": "slider",
  "title": "What's the longest layover you'd take to save money?",
  "max": 12
 },
 {
  "i": 27,
  "id": "group_friction",
  "stage": "s4",
  "type": "chips",
  "title": "When you travel with others, what causes the most friction?",
  "opts": [
   "Deciding what to do",
   "Who owes what",
   "Splitting up and meeting again",
   "Who's booking what",
   "Everyone moves at a different pace",
   "Nothing, we're in sync"
  ],
  "conditional": true,
  "exclusive": [
   "Nothing, we're in sync"
  ]
 },
 {
  "i": 28,
  "id": "addons",
  "stage": "s4",
  "type": "chips",
  "title": "After booking, which extras would you happily pay for?",
  "opts": [
   "Lounge access",
   "Seat or cabin upgrade",
   "Luxury airport transfer",
   "Anniversary cake or surprise setup",
   "Candlelight dinner",
   "Boardroom or workspace access",
   "Spa or wellness booking",
   "Skip-the-line experiences",
   "Private photographer",
   "Premium insurance cover",
   "None, thanks"
  ],
  "exclusive": [
   "None, thanks"
  ]
 },
 {
  "i": 29,
  "id": "upsell_timing",
  "stage": "s4",
  "type": "single",
  "title": "When does an offer feel helpful instead of pushy?",
  "opts": [
   "Right at checkout",
   "About a week before I fly",
   "On the way, at the airport",
   "Once I land",
   "Only when it fits where I am right then",
   "Never, don't sell to me"
  ]
 },
 {
  "i": 30,
  "id": "features_top3",
  "stage": "s5",
  "type": "rank",
  "title": "After you book, what should the app do for you? Pick your top 3, in order.",
  "opts": [
   "Visa and document checklist with reminders",
   "Live disruption alerts with instant rebooking",
   "Best-rate forex and card tips",
   "One-tap eSIM setup",
   "Travel, medical and self-drive insurance",
   "Guide to local ride apps like Grab, Uber and Bolt",
   "An AI that calls restaurants and books tables",
   "A group chat with an AI trip admin",
   "Built-in bill splitting",
   "Meet-up spots when the group splits up",
   "A day plan that adapts to weather and delays",
   "24/7 human concierge on WhatsApp",
   "Lounge, upgrade and transfer deals"
  ],
  "pick": 3
 },
 {
  "i": 31,
  "id": "disruption_mode",
  "stage": "s5",
  "type": "single",
  "title": "Your flight gets cancelled at midnight. What should the app do?",
  "opts": [
   "Just alert me fast",
   "Show my options, I'll choose",
   "Rebook within my rules, then tell me",
   "Connect me to a human right away"
  ]
 },
 {
  "i": 32,
  "id": "ai_tasks",
  "stage": "s5",
  "type": "chips",
  "title": "Which jobs would you let an AI assistant do without asking you first?",
  "opts": [
   "Track my flights",
   "Build my itinerary",
   "Call and book restaurant tables",
   "Run polls in the group chat",
   "Divide trip tasks in the group",
   "Track and split expenses",
   "Suggest where to meet",
   "Rebook a cancelled flight",
   "Buy small add-ons under ₹5,000",
   "None, I want to approve everything"
  ],
  "exclusive": [
   "None, I want to approve everything"
  ]
 },
 {
  "i": 33,
  "id": "support_pref",
  "stage": "s5",
  "type": "single",
  "title": "Something goes wrong abroad. How do you want help?",
  "opts": [
   "AI chat, instant",
   "Chat with a human",
   "A phone call",
   "AI first, human when I ask",
   "WhatsApp with a real person"
  ]
 },
 {
  "i": 34,
  "id": "data_share",
  "stage": "s5",
  "type": "single",
  "title": "To get proactive help, how much would you share?",
  "opts": [
   "All of it, make it seamless",
   "Some of it, case by case",
   "Only passport details",
   "None of it"
  ]
 },
 {
  "i": 35,
  "id": "channel",
  "stage": "s5",
  "type": "chips",
  "title": "Where should trip updates reach you? Pick up to 2.",
  "opts": [
   "WhatsApp",
   "App notifications",
   "Email",
   "SMS",
   "A call, for anything urgent"
  ],
  "max": 2
 },
 {
  "i": 36,
  "id": "msg_freq",
  "stage": "s5",
  "type": "single",
  "title": "Before the trip, how many non-urgent messages a week is fine?",
  "opts": [
   "Zero, only urgent stuff",
   "One",
   "2 to 3",
   "4 or more, keep me posted"
  ]
 },
 {
  "i": 37,
  "id": "concierge_pay",
  "stage": "s5",
  "type": "single",
  "title": "Would you pay for a premium concierge that handles everything after booking?",
  "opts": [
   "No, it should be free",
   "Up to ₹999 a trip",
   "₹1,000 to ₹2,999 a trip",
   "₹3,000 or more a trip",
   "Yes, as an annual membership"
  ]
 },
 {
  "i": 38,
  "id": "followup",
  "stage": "s6",
  "type": "single",
  "title": "Up for a 15-minute chat about this trip?",
  "opts": [
   "Yes, happy to chat",
   "Not this time"
  ]
 },
 {
  "i": 39,
  "id": "contact",
  "stage": "s6",
  "type": "contact",
  "title": "How do we reach you?",
  "conditional": true
 },
 {
  "i": 40,
  "id": "slots",
  "stage": "s6",
  "type": "slots",
  "title": "Pick two times that suit you",
  "conditional": true
 }
];
const STAGE_NAMES = {"gate":"Pre-check","s1":"Check-in","s2":"Pre-flight","s3":"On the ground","s4":"Travel style","s5":"Co-pilot","s6":"Final call"};
const CAT_BY_ID = {};
CATALOG.forEach(function (q) { CAT_BY_ID[q.id] = q; });

const CFG = { TZ: "Asia/Kolkata", LOCALE: "en_IN", IDLE_MIN: 30, LIVE_MIN: 10, AUTO_REFRESH_MIN: 5 };
const B = { blue: "#2433E6", ink: "#0B1257", sun: "#FFC83D", coral: "#FF5B57", lagoon: "#14C9A6", mist: "#EEF1FF", soft: "#F7F8FF", muted: "#5A6196", white: "#FFFFFF", line: "#D9DDF7" };
const FONT_HEAD = "Unbounded", FONT_BODY = "Inter";
const T = {
  overview: "📊 Overview", dropoff: "🚦 Drop-off", pain: "🔍 Pain points", prefs: "🧭 Preferences",
  strategy: "🚀 Strategy", insights: "💡 Insights", responses: "Responses", sessions: "Sessions",
  events: "Events", catalog: "Questions"
};
const EVENT_HEAD = ["received_at", "sid", "event", "q_index", "qid", "stage", "value", "ms_on_question", "device", "source"];
const SESSION_HEAD = ["sid", "first_seen", "last_seen", "status", "furthest_index", "stopped_at_qid", "stopped_at_question",
  "stopped_at_stage", "questions_answered", "device", "source", "completed_at", "minutes_taken", "persona", "purpose", "answers_json"];
const S = {}; SESSION_HEAD.forEach(function (h, i) { S[h] = i; });
const PERSONAS = ["The Business Jetsetter", "The Offsite Orchestrator", "The Family Navigator", "The Squad Captain",
  "The Romantic Escapist", "The Solo Explorer", "The Globe Trotter"];
const NO_ISSUE = ["None", "Can't recall", "No inconvenience at all"];

function responseHead_() {
  const h = ["submitted_at", "sid", "persona", "minutes_taken", "device", "source", "miles"];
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
  const meta = { submitted_at: now, sid: m.sid, persona: m.persona || "", minutes_taken: minutes, device: m.device || "", source: m.src || "", miles: m.miles || "" };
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
    .addSeparator()
    .addItem("Load demo data (preview)", "seedDemoData")
    .addItem("Remove demo data", "clearDemoData")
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
  if (dirty === "2" || (dirty === "1" && now - lastRefresh > CFG.AUTO_REFRESH_MIN * 60000)) refreshDashboard();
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
  [T.overview, T.dropoff, T.pain, T.prefs, T.strategy, T.insights].forEach(function (name) { sheet_(ss, name); });
  buildDropoff_(ss);

  const order = [T.overview, T.dropoff, T.pain, T.prefs, T.strategy, T.insights, T.responses, T.sessions, T.events, T.catalog];
  const colors = [B.blue, B.coral, B.lagoon, B.sun, "#8A3FFC", B.ink, "#9AA3D9", "#9AA3D9", "#9AA3D9", "#9AA3D9"];
  order.forEach(function (name, i) { const sh = ss.getSheetByName(name); ss.setActiveSheet(sh); ss.moveActiveSheet(i + 1); sh.setTabColor(colors[i]); });
  ss.getSheets().forEach(function (sh) {
    if (order.indexOf(sh.getName()) < 0 && sh.getLastRow() === 0 && ss.getSheets().length > order.length) ss.deleteSheet(sh);
  });

  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === "tick") ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger("tick").timeBased().everyMinutes(1).create();
  // A standalone script gets no automatic onOpen, so install one to show the menu.
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === "onOpen") ScriptApp.deleteTrigger(t); });
  if (!bound) ScriptApp.newTrigger("onOpen").forSpreadsheet(ss).onOpen().create();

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
function buildDropoff_(ss) {
  const sh = sheet_(ss, T.dropoff);
  resetSheet_(sh);
  layout_(sh, [20, 50, 120, 420, 90, 90, 90, 90, 100, 100, 160, 90, 150]);
  pageHead_(sh, "🚦 Where people drop off", "Live. Counts update the moment someone opens or answers a question. A person counts as dropped after " + CFG.IDLE_MIN + " minutes without activity.");

  const idle = "(NOW()-" + CFG.IDLE_MIN + "/1440)";
  const live = "(NOW()-" + CFG.LIVE_MIN + "/1440)";
  // KPI strip
  const k = [
    ["Started", "=COUNTA(Sessions!$A$2:$A)"],
    ["Live right now", "=COUNTIFS(Sessions!$D$2:$D,\"In progress\",Sessions!$C$2:$C,\">=\"&" + live + ")"],
    ["Dropped", "=COUNTIF(Sessions!$D$2:$D,\"Dropped\")+COUNTIFS(Sessions!$D$2:$D,\"In progress\",Sessions!$C$2:$C,\"<\"&" + idle + ")"],
    ["Completed", "=COUNTIF(Sessions!$D$2:$D,\"Completed\")"],
    ["Not eligible", "=COUNTIF(Sessions!$D$2:$D,\"Not eligible\")"]
  ];
  kpis_(sh, 5, 3, k);
  sh.getRange(8, 3, 1, 2).setValues([["Completion rate (eligible starters)", "=IFERROR(F6/(C6-G6),0)"]]);
  sh.getRange(8, 3).setFontColor(B.muted).setFontWeight("bold");
  sh.getRange(8, 4).setNumberFormat("0%").setFontFamily(FONT_HEAD).setFontSize(14).setFontWeight("bold").setFontColor(B.ink).setHorizontalAlignment("left");

  // stage funnel
  let r = 10;
  blockTitle_(sh, r, 2, "Stage funnel", "How many people reached each stage of the trip.");
  r += 2;
  const stages = ["gate", "s1", "s2", "s3", "s4", "s5", "s6"];
  const shead = ["", "Stage", "", "Reached", "% of starters", "Lost before next stage", "", "", ""];
  sh.getRange(r, 2, 1, 9).setValues([shead]);
  styleHeader_(sh.getRange(r, 2, 1, 9));
  const fr = [];
  stages.forEach(function (st, j) {
    const name = STAGE_NAMES[st];
    const row = r + 1 + j;
    const next = j < stages.length - 1 ? "E" + (row + 1) : "COUNTIF(Sessions!$D$2:$D,\"Completed\")";
    fr.push(["", name, "", "=COUNTUNIQUEIFS(Events!$B$2:$B,Events!$F$2:$F,\"" + name + "\",Events!$C$2:$C,\"view\")",
      "=IFERROR(E" + row + "/$C$6,0)", "=MAX(0,E" + row + "-" + next + ")",
      "=SPARKLINE(F" + row + ",{\"charttype\",\"bar\";\"max\",1;\"color1\",\"" + B.blue + "\"})", "", ""]);
  });
  const cRow = r + 1 + stages.length;
  fr.push(["", "✅ Completed", "", "=COUNTIF(Sessions!$D$2:$D,\"Completed\")", "=IFERROR(E" + cRow + "/$C$6,0)", "",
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
    return [String(q.i), STAGE_NAMES[q.stage] || q.stage, q.title + (q.conditional ? "  (some people)" : ""),
      "=COUNTUNIQUEIFS(Events!$B$2:$B,Events!$E$2:$E," + id + ",Events!$C$2:$C,\"view\")",
      "=COUNTUNIQUEIFS(Events!$B$2:$B,Events!$E$2:$E," + id + ",Events!$C$2:$C,\"answer\")",
      "=COUNTIFS(Sessions!$F$2:$F," + id + ",Sessions!$D$2:$D,\"Dropped\")+COUNTIFS(Sessions!$F$2:$F," + id + ",Sessions!$D$2:$D,\"In progress\",Sessions!$C$2:$C,\"<\"&" + idle + ")",
      "=COUNTIFS(Sessions!$F$2:$F," + id + ",Sessions!$D$2:$D,\"In progress\",Sessions!$C$2:$C,\">=\"&" + live + ")",
      "=IFERROR(G" + row + "/E" + row + ",0)",
      "=IFERROR(E" + row + "/$C$6,0)",
      "=SPARKLINE(J" + row + ",{\"charttype\",\"bar\";\"max\",1;\"color1\",\"" + B.blue + "\"})",
      "=IFERROR(ROUND(MEDIAN(FILTER(Events!$H$2:$H,Events!$E$2:$E=" + id + ",Events!$C$2:$C=\"answer\"))/1000,0),\"\")",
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
  const M = analyze_(data.R, data.S, new Date());
  renderOverview_(ss, M, data);
  renderPain_(ss, M);
  renderPrefs_(ss, M);
  renderStrategy_(ss, M);
  renderInsights_(ss, M);
  p.setProperty("lastRefresh", String(Date.now()));
}

function readData_(ss) {
  const rs = ss.getSheetByName(T.responses);
  const R = [];
  if (rs.getLastRow() > 1) {
    const v = rs.getRange(1, 1, rs.getLastRow(), rs.getLastColumn()).getValues();
    const h = v[0];
    const ix = {}; h.forEach(function (k, i) { ix[k] = i; });
    v.slice(1).forEach(function (row) {
      let a = {};
      try { a = JSON.parse(row[ix.answers_json] || "{}"); } catch (e) { a = {}; }
      R.push({ a: a, sid: row[ix.sid], at: row[ix.submitted_at], persona: row[ix.persona] || "The Globe Trotter",
        minutes: Number(row[ix.minutes_taken]) || null, device: row[ix.device] || "unknown", source: row[ix.source] || "direct" });
    });
  }
  const ssn = ss.getSheetByName(T.sessions);
  const Sx = [];
  if (ssn.getLastRow() > 1) {
    ssn.getRange(2, 1, ssn.getLastRow() - 1, SESSION_HEAD.length).getValues().forEach(function (r) {
      let a = {};
      try { a = JSON.parse(r[S.answers_json] || "{}"); } catch (e) { a = {}; }
      Sx.push({ sid: r[S.sid], first: r[S.first_seen], last: r[S.last_seen], status: r[S.status], stopQid: r[S.stopped_at_qid],
        stopStage: r[S.stopped_at_stage], device: r[S.device] || "unknown", source: r[S.source] || "direct", persona: r[S.persona] || "", a: a });
    });
  }
  return { R: R, S: Sx };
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
function featureScores_(R) {
  const id = "features_top3", opts = CAT_BY_ID[id].opts;
  const base = answered_(R, id).length;
  return opts.map(function (o) {
    let score = 0, top3 = 0, first = 0;
    R.forEach(function (r) {
      const pos = arr_(r.a[id]).indexOf(o);
      if (pos >= 0) { score += 3 - pos; top3++; if (pos === 0) first++; }
    });
    return { f: o, score: score, idx: base ? score / (base * 3) * 100 : 0, top3: pct_(top3, base), first: pct_(first, base) };
  }).sort(function (a, b) { return b.score - a.score; });
}
function addonsCount_(r) { return arr_(r.a.addons).filter(function (x) { return x !== "None, thanks"; }).length; }
function aiCount_(r) { return arr_(r.a.ai_tasks).filter(function (x) { return x.indexOf("None") !== 0; }).length; }
function paysConcierge_(r) { return r.a.concierge_pay && r.a.concierge_pay !== "No, it should be free"; }

const PAIN_TO_FEATURE = [
  ["pre_issue", "Visa or entry rules", "Visa and document checklist with reminders"],
  ["pre_issue", "Flight changes or new timings", "Live disruption alerts with instant rebooking"],
  ["pre_issue", "Forex or payment info", "Best-rate forex and card tips"],
  ["pre_issue", "SIM, eSIM or roaming", "One-tap eSIM setup"],
  ["pre_issue", "Insurance documents", "Travel, medical and self-drive insurance"],
  ["pre_issue", "Final itinerary or vouchers", "A day plan that adapts to weather and delays"],
  ["pre_issue", "Airport pickup details", "24/7 human concierge on WhatsApp"],
  ["trip_issue", "Flight delay or cancellation", "Live disruption alerts with instant rebooking"],
  ["trip_issue", "Group coordination chaos", "A group chat with an AI trip admin"],
  ["trip_issue", "Splitting bills", "Built-in bill splitting"],
  ["trip_issue", "Couldn't get bookings for food or activities", "An AI that calls restaurants and books tables"],
  ["trip_issue", "Payment or forex trouble", "Best-rate forex and card tips"],
  ["trip_issue", "No data or connectivity", "One-tap eSIM setup"],
  ["trip_issue", "Transfer late or didn't show", "24/7 human concierge on WhatsApp"],
  ["trip_issue", "Hotel not as promised", "24/7 human concierge on WhatsApp"]
];

function analyze_(R, Sx, now) {
  const M = { n: R.length, now: now, demo: R.filter(function (r) { return String(r.sid).indexOf("demo-") === 0; }).length };
  const n = R.length;

  /* ---------- entry ---------- */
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
    const key = Utilities.formatDate(day, CFG.TZ, "yyyy-MM-dd");
    days.push([Utilities.formatDate(day, CFG.TZ, "d MMM"), key, 0, 0]);
  }
  const dayIx = {}; days.forEach(function (d, i) { dayIx[d[1]] = i; });
  Sx.forEach(function (s) {
    if (s.first instanceof Date) { const k = Utilities.formatDate(s.first, CFG.TZ, "yyyy-MM-dd"); if (k in dayIx) days[dayIx[k]][2]++; }
  });
  R.forEach(function (r) {
    if (r.at instanceof Date) { const k = Utilities.formatDate(r.at, CFG.TZ, "yyyy-MM-dd"); if (k in dayIx) days[dayIx[k]][3]++; }
  });
  M.daily = days.map(function (d) { return [d[0], d[2], d[3]]; });

  M.persona = PERSONAS.map(function (p) { const k = R.filter(function (r) { return r.persona === p; }).length; return [p, k, pct_(k, n)]; })
    .filter(function (x) { return x[1] > 0; }).sort(function (a, b) { return b[1] - a[1]; });
  M.purpose = dist_(R, "purpose", null, true);
  M.companions = dist_(R, "companions", null, true);
  M.tripCount = dist_(R, "trip_count");
  M.spend = dist_(R, "spend");
  M.arranged = dist_(R, "arranged", null, true);
  M.agency = dist_(R, "agency", null, true);
  M.dest = dist_(R, "dest", null, true);
  M.payer = dist_(R, "payer", null, true);
  M.role = dist_(R, "role", null, true);
  M.party = { median: median_(R.map(function (r) { return typeof r.a.party === "number" ? r.a.party : (has_(r, "companions", "I travelled alone") ? 1 : null); })) };
  M.minutes = median_(R.map(function (r) { return r.minutes; }));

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

  /* ---------- mid: pain ---------- */
  M.preIssue = dist_(R, "pre_issue", null, true);
  M.preNone = pct_(R.filter(function (r) { return has_(r, "pre_issue", "None"); }).length, M.preIssue.base);
  M.preImpact = scaleDist_(R, "pre_impact");
  const sorted = dist_(R, "pre_sorted", null, true);
  M.preSorted = sorted.rows.filter(function (x) { return x[0] !== "None of these"; }).map(function (x) {
    const arrangers = R.filter(function (r) { return has_(r, "pre_sorted", x[0]); });
    const pain = arrangers.filter(function (r) { return r.a.pre_pain === x[0]; }).length;
    return [x[0], x[1], x[2], pct_(pain, arrangers.filter(function (r) { return r.a.pre_pain; }).length)];
  });
  M.preSortedBase = sorted.base;

  const ti = dist_(R, "trip_issue", null, true);
  M.tripIssueBase = ti.base;
  // trip_issue is multi-select: a person can have several headaches, or one of the NO_ISSUE answers.
  const hadIssue = function (r) { return arr_(r.a.trip_issue).some(function (x) { return NO_ISSUE.indexOf(x) < 0; }); };
  M.tripNone = pct_(R.filter(function (r) { return arr_(r.a.trip_issue).length && !hadIssue(r); }).length, ti.base);
  M.tripIssue = ti.rows.filter(function (x) { return NO_ISSUE.indexOf(x[0]) < 0; }).map(function (x) {
    const hit = R.filter(function (r) { return has_(r, "trip_issue", x[0]); });
    const sev = mean_(hit.map(function (r) { return scaleNum_(r.a.trip_sev); }));
    const fixed = pct_(hit.filter(function (r) { return r.a.trip_resolved === "Yes, fully"; }).length, hit.filter(function (r) { return r.a.trip_resolved; }).length);
    const fu = mean_(hit.map(function (r) { return typeof r.a.trip_followups === "number" ? r.a.trip_followups : null; }));
    const opp = x[2] * (sev || 0) / 5 * 100;
    return [x[0], x[1], x[2], sev, fixed, fu, opp];
  }).sort(function (a, b) { return b[6] - a[6]; });
  const withIssue = R.filter(hadIssue);
  M.tripHit = dist_(withIssue, "trip_hit", null, true);
  M.tripSev = scaleDist_(R, "trip_sev");
  M.resolved = dist_(withIssue, "trip_resolved");
  M.contacts = CAT_BY_ID.trip_contact.opts.map(function (o) {
    const who = withIssue.filter(function (r) { return has_(r, "trip_contact", o); });
    return [o, who.length, pct_(who.length, answered_(withIssue, "trip_contact").length),
      pct_(who.filter(function (r) { return r.a.trip_resolved === "Yes, fully"; }).length, who.length),
      mean_(who.map(function (r) { return typeof r.a.trip_followups === "number" ? r.a.trip_followups : null; }))];
  }).sort(function (a, b) { return b[1] - a[1]; });
  M.followups = mean_(withIssue.map(function (r) { return typeof r.a.trip_followups === "number" ? r.a.trip_followups : null; }));
  M.delightWho = dist_(R, "delight_who", null, true);
  M.delightWhat = dist_(R, "delight_what", null, true);

  /* ---------- mid: preferences ---------- */
  M.tot = CAT_BY_ID.tot.pairs.map(function (p, j) {
    const key = "tot_" + (j + 1);
    const a = R.filter(function (r) { return r.a[key] === p[0]; }).length, b = R.filter(function (r) { return r.a[key] === p[1]; }).length;
    return [p[0], pct_(a, a + b), pct_(b, a + b), p[1], a + b];
  });
  const lay = R.map(function (r) { return typeof r.a.layover === "number" ? r.a.layover : null; }).filter(function (x) { return x !== null; });
  M.layover = { median: median_(lay), n: lay.length, buckets: [["Direct only (0h)", 0, 0], ["Quick connection (1-2h)", 1, 2], ["Lounge time (3-5h)", 3, 5], ["City tour (6-8h)", 6, 8], ["Mini-trip (9h+)", 9, 99]]
    .map(function (b) { const k = lay.filter(function (x) { return x >= b[1] && x <= b[2]; }).length; return [b[0], k, pct_(k, lay.length)]; }) };
  M.addons = dist_(R, "addons", null, true);
  M.upsell = dist_(R, "upsell_timing", null, true);
  M.channel = dist_(R, "channel", null, true);
  M.msgFreq = dist_(R, "msg_freq");
  M.support = dist_(R, "support_pref", null, true);
  M.dataShare = dist_(R, "data_share");
  M.group = dist_(R.filter(function (r) { return !has_(r, "companions", "I travelled alone"); }), "group_friction", null, true);

  /* ---------- high: strategy ---------- */
  M.features = featureScores_(R);
  M.personasPresent = PERSONAS.filter(function (p) { return R.some(function (r) { return r.persona === p; }); });
  const topF = M.features.slice(0, 7).map(function (x) { return x.f; });
  M.featureByPersona = { cols: topF, rows: M.personasPresent.map(function (p) {
    const g = R.filter(function (r) { return r.persona === p; });
    const base = answered_(g, "features_top3").length;
    return [p, g.length].concat(topF.map(function (f) { return pct_(g.filter(function (r) { return has_(r, "features_top3", f); }).length, base); }));
  }) };
  M.ai = dist_(R, "ai_tasks", null, true);
  M.aiNone = pct_(R.filter(function (r) { return has_(r, "ai_tasks", "None, I want to approve everything"); }).length, M.ai.base);
  M.aiByPersona = M.personasPresent.map(function (p) {
    const g = R.filter(function (r) { return r.persona === p; });
    const dm = dist_(g, "disruption_mode");
    const topDm = top_(dm);
    return [p, g.length, mean_(g.map(aiCount_)), pct_(g.filter(function (r) { return r.a.tot_6 === "AI acts, then tells me"; }).length, g.filter(function (r) { return r.a.tot_6; }).length),
      pct_(g.filter(function (r) { return has_(r, "ai_tasks", "None, I want to approve everything"); }).length, answered_(g, "ai_tasks").length), topDm ? topDm[0] : "–"];
  });
  M.disruption = dist_(R, "disruption_mode", null, true);
  M.disruptionByPersona = { cols: CAT_BY_ID.disruption_mode.opts, rows: M.personasPresent.map(function (p) {
    const g = R.filter(function (r) { return r.persona === p; });
    const d = dist_(g, "disruption_mode");
    return [p, d.base].concat(d.rows.map(function (x) { return x[2]; }));
  }) };
  M.wtpBySpend = { cols: CAT_BY_ID.concierge_pay.opts, rows: CAT_BY_ID.spend.opts.map(function (s) {
    const g = R.filter(function (r) { return r.a.spend === s; });
    const d = dist_(g, "concierge_pay");
    return [s, d.base].concat(d.rows.map(function (x) { return x[2]; })).concat([pct_(g.filter(paysConcierge_).length, d.base)]);
  }).filter(function (r) { return r[1] > 0; }) };
  M.wtp = dist_(R, "concierge_pay");
  M.wtpAny = pct_(R.filter(paysConcierge_).length, M.wtp.base);
  M.upsellByPersona = M.personasPresent.map(function (p) {
    const g = R.filter(function (r) { return r.persona === p; });
    const ta = top_(dist_(g, "addons"), ["None, thanks"]);
    const tt = top_(dist_(g, "upsell_timing"));
    return [p, g.length, mean_(g.map(addonsCount_)), ta ? ta[0] : "–", tt ? tt[0] : "–", pct_(g.filter(function (r) { return r.a.upsell_timing === "Never, don't sell to me"; }).length, g.filter(function (r) { return r.a.upsell_timing; }).length)];
  });
  M.humanByArranged = CAT_BY_ID.arranged.opts.map(function (o) {
    const g = R.filter(function (r) { return r.a.arranged === o && r.a.tot_3; });
    return [o, g.length, pct_(g.filter(function (r) { return r.a.tot_3 === "A human travel agent"; }).length, g.length)];
  }).filter(function (x) { return x[1] > 0; });
  M.humanByPersona = M.personasPresent.map(function (p) {
    const g = R.filter(function (r) { return r.persona === p && r.a.tot_3; });
    return [p, g.length, pct_(g.filter(function (r) { return r.a.tot_3 === "A human travel agent"; }).length, g.length)];
  });
  const fIdx = {}; M.features.forEach(function (x) { fIdx[x.f] = x; });
  M.painFeature = PAIN_TO_FEATURE.map(function (m) {
    const base = answered_(R, m[0]).length;
    const pain = pct_(R.filter(function (r) { return has_(r, m[0], m[1]); }).length, base);
    const demand = fIdx[m[2]] ? fIdx[m[2]].top3 : 0;
    let signal = "Low priority";
    if (pain >= 0.15 && demand >= 0.25) signal = "✅ Validated: build it";
    else if (pain >= 0.15) signal = "🕳️ Hidden need: solve it quietly";
    else if (demand >= 0.25) signal = "✨ Aspiration: market it";
    return [m[1] + (m[0] === "pre_issue" ? "  (before trip)" : "  (during trip)"), pain, m[2], demand, signal];
  }).sort(function (a, b) { return (b[1] + b[3]) - (a[1] + a[3]); });
  M.segments = ["Business", "Bleisure", "Leisure"].map(function (seg) {
    const g = R.filter(function (r) { return segment_(r) === seg; });
    const fs = featureScores_(g)[0];
    const ti = top_(dist_(g, "trip_issue"), NO_ISSUE);
    const share = function (key, val) { const b = g.filter(function (r) { return r.a[key]; }); return pct_(b.filter(function (r) { return r.a[key] === val; }).length, b.length); };
    return { seg: seg, n: g.length, direct: share("tot_1", "Direct flight, higher fare"), human: share("tot_3", "A human travel agent"),
      ai: share("tot_6", "AI acts, then tells me"), photos: share("tot_2", "Verified real photos and spotless hygiene"),
      layover: median_(g.map(function (r) { return typeof r.a.layover === "number" ? r.a.layover : null; })),
      addons: mean_(g.map(addonsCount_)), pay: pct_(g.filter(paysConcierge_).length, g.filter(function (r) { return r.a.concierge_pay; }).length),
      autoRebook: share("disruption_mode", "Rebook within my rules, then tell me"),
      topFeature: fs && fs.score > 0 ? fs.f : "–", topIssue: ti ? ti[0] : "–" };
  });

  /* ---------- voice of traveller ---------- */
  M.quotes = [];
  R.forEach(function (r) {
    [["pre_impact_story", "Before the trip", r.a.pre_impact], ["trip_sev_story", "During the trip: " + arr_(r.a.trip_issue).join(", "), r.a.trip_sev], ["delight_what_story", "Delight: " + (r.a.delight_who || ""), ""]]
      .forEach(function (k) { const t = String(r.a[k[0]] || "").trim(); if (t.length > 12) M.quotes.push([r.at, r.persona, k[1], k[2] || "", t]); });
  });
  M.quotes.sort(function (a, b) { return (b[0] instanceof Date ? b[0].getTime() : 0) - (a[0] instanceof Date ? a[0].getTime() : 0); });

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
  if (M.n < 20) add("Status", "🧪", "Early read: " + M.n + " response" + (M.n === 1 ? "" : "s"), "Treat percentages as directional until you have 20-30 responses per segment.");
  if (M.demo) add("Status", "🎭", M.demo + " demo responses are mixed in", "Remove them from the ✈️ Trip Debrief menu before you share numbers.");

  // funnel
  const stages = Object.keys(M.dropStages).map(function (k) { return [k, M.dropStages[k]]; }).sort(function (a, b) { return b[1] - a[1]; });
  add("Entry", "🚦", "Completion rate is " + P_(M.sessions.rate) + " (" + M.sessions.completed + " of " + M.sessions.eligible + " eligible starters)",
    stages.length ? "Most drop-offs happen in “" + stages[0][0] + "” (" + stages[0][1] + " people). Check the 🚦 Drop-off tab for the exact question." : "No drop-offs recorded yet.");
  const src = M.bySource.filter(function (x) { return x[1] >= 3; }).sort(function (a, b) { return b[3] - a[3]; });
  if (src.length >= 2) add("Entry", "📣", "Best channel: " + src[0][0] + " (" + P_(src[0][3]) + " finish) vs " + src[src.length - 1][0] + " (" + P_(src[src.length - 1][3]) + ")", "Push the next round of shares through the channel that converts.");
  if (M.persona.length) add("Entry", "🧳", "Biggest group: " + M.persona[0][0] + " (" + P_(M.persona[0][2]) + ")", "Median party size " + (M.party.median || "–") + ", median survey time " + (M.minutes ? M.minutes.toFixed(1) + " min" : "–") + ".");

  // pain
  const pre = top_(M.preIssue, ["None", "Can't recall"]);
  if (pre) add("Mid", "🛂", "Top pre-trip gap: " + pre[0] + " (" + P_(pre[2]) + ")", P_(M.preNone) + " said nothing was missing. Average prep disruption: " + (M.preImpact.avg ? M.preImpact.avg.toFixed(1) + "/5" : "–") + ".");
  if (M.tripIssue.length) {
    const t = M.tripIssue[0];
    add("Mid", "🔥", "Biggest opportunity: " + t[0], P_(t[2]) + " hit it, average severity " + (t[3] ? t[3].toFixed(1) : "–") + "/5, only " + P_(t[4]) + " fully resolved. Opportunity score " + Math.round(t[6]) + ".");
  }
  if (M.followups !== null) add("Mid", "📞", "People chased " + M.followups.toFixed(1) + " times on average to fix a problem",
    (function () { const c = M.contacts.filter(function (x) { return x[1] >= 2 && x[0].indexOf("Nobody") < 0; }).sort(function (a, b) { return a[3] - b[3]; })[0]; return c ? "Worst resolution: " + c[0] + " (" + P_(c[3]) + " fully resolved)." : ""; })());
  const dw = top_(M.delightWhat);
  if (dw) add("Mid", "💛", "What delights most: “" + dw[0] + "” (" + P_(dw[2]) + ")", "Design the post-booking experience around this moment.");

  // preferences
  M.tot.forEach(function (t) {
    if (t[4] >= 5 && Math.abs(t[1] - t[2]) >= 0.3) add("Mid", "⚖️", (t[1] > t[2] ? t[0] : t[3]) + " wins " + P_(Math.max(t[1], t[2])) + " to " + P_(Math.min(t[1], t[2])), "Clear preference in “" + t[0] + " vs " + t[3] + "”.");
  });
  const ch = top_(M.channel), ut = top_(M.upsell), ad = top_(M.addons, ["None, thanks"]);
  if (ch) add("Mid", "💬", "Reach them on " + ch[0] + " (" + P_(ch[2]) + ")", "Most common message tolerance: " + ((top_(M.msgFreq) || ["–"])[0]) + ".");
  if (ad && ut) add("Mid", "🛍️", "Most wanted add-on: " + ad[0] + " (" + P_(ad[2]) + ")", "Best moment to offer: " + ut[0] + ". " + P_((M.upsell.rows.filter(function (x) { return x[0].indexOf("Never") === 0; })[0] || [0, 0, 0])[2]) + " never want offers.");

  // strategy
  if (M.features.length && M.features[0].score > 0) {
    const f = M.features;
    add("High", "🏆", "#1 feature to build: " + f[0].f, "Priority index " + Math.round(f[0].idx) + "/100, in " + P_(f[0].top3) + " of top-3 lists. Next: " + f[1].f + ", then " + f[2].f + ".");
  }
  const delegate = M.ai.rows.filter(function (x) { return x[0].indexOf("None") !== 0; });
  if (delegate.length) {
    const hi = delegate[0], lo = delegate[delegate.length - 1];
    add("High", "🤖", "AI trust ladder: " + P_(hi[2]) + " let AI “" + hi[0].toLowerCase() + "”, only " + P_(lo[2]) + " let it “" + lo[0].toLowerCase() + "”",
      P_(M.aiNone) + " want to approve everything. Design AI to monitor and suggest, and ask before it spends money or rebooks.");
  }
  const dm = top_(M.disruption);
  if (dm) add("High", "⚠️", "On a midnight cancellation, most want: “" + dm[0] + "” (" + P_(dm[2]) + ")", "Default the disruption flow to this behaviour and let others opt in.");
  add("High", "💎", P_(M.wtpAny) + " would pay for a premium post-booking concierge",
    (function () { const r = M.wtpBySpend.rows.filter(function (x) { return x[1] >= 3; }).sort(function (a, b) { return b[b.length - 1] - a[a.length - 1]; })[0]; return r ? "Highest willingness in the " + r[0] + " bracket (" + P_(r[r.length - 1]) + ")." : ""; })());
  const val = M.painFeature.filter(function (x) { return x[4].indexOf("Validated") >= 0; });
  const hid = M.painFeature.filter(function (x) { return x[4].indexOf("Hidden") >= 0; });
  if (val.length) add("High", "✅", "Validated by both pain and demand: " + val.slice(0, 3).map(function (x) { return x[2]; }).filter(function (v, i, a) { return a.indexOf(v) === i; }).join("; "), "These are your strongest case-study recommendations.");
  if (hid.length) add("High", "🕳️", "Hidden needs: " + hid.slice(0, 2).map(function (x) { return x[0].replace(/\s+\(.*\)$/, ""); }).join("; "), "People suffer from these but don't ask for a feature. Solve them in the background.");
  const segs = M.segments.filter(function (s) { return s.n >= 3; });
  if (segs.length >= 2) {
    const b = segs.filter(function (s) { return s.seg === "Business"; })[0], l = segs.filter(function (s) { return s.seg === "Leisure"; })[0];
    if (b && l) add("High", "💼", "Business vs leisure: direct flights " + P_(b.direct) + " vs " + P_(l.direct) + ", human agent " + P_(b.human) + " vs " + P_(l.human),
      "Business top feature: " + b.topFeature + ". Leisure top feature: " + l.topFeature + ".");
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
  blockTitle_(sh, r, c, spec.title, spec.note);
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
  const tabs = [T.overview, T.dropoff, T.pain, T.prefs, T.strategy, T.insights, T.responses];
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
  pageHead_(sh, "✈️ Trip Debrief: live dashboard", "Entry-level view: who is answering, how many finish, and where they come from. Top numbers are live; tables refresh within a minute of each new response.");
  nav_(sh, ss, 4);
  const rh = ss.getSheetByName(T.responses).getRange(1, 1, 1, ss.getSheetByName(T.responses).getLastColumn()).getValues()[0];
  const fu = colA1_(rh.indexOf("followup") + 1);
  kpis_(sh, 6, 2, [
    ["Started", "=COUNTA(Sessions!$A$2:$A)", "#,##0"],
    ["Completed", "=COUNTIF(Sessions!$D$2:$D,\"Completed\")", "#,##0"],
    ["Completion rate", "=IFERROR(C7/(B7-COUNTIF(Sessions!$D$2:$D,\"Not eligible\")),0)", "0%"],
    ["Live right now", "=COUNTIFS(Sessions!$D$2:$D,\"In progress\",Sessions!$C$2:$C,\">=\"&(NOW()-" + CFG.LIVE_MIN + "/1440))", "#,##0"],
    ["Median minutes", "=IFERROR(MEDIAN(FILTER(Sessions!$M$2:$M,Sessions!$D$2:$D=\"Completed\")),0)", "0.0"],
    ["Want a call", "=COUNTIF(Responses!$" + fu + "$2:$" + fu + ",\"Yes, happy to chat\")", "#,##0"]
  ]);
  let r = 10;
  r = block_(sh, r, { title: "Responses over the last 14 days", note: "Started vs completed per day.", head: ["Day", "Started", "Completed"],
    rows: M.daily, fmt: ["text", "int", "int"], chart: { type: "COLUMN", values: [1, 2], legend: true, title: "Started vs completed" } });
  r = block_(sh, r, { title: "Traveller types", note: "Persona assigned from who they travelled with and why.", head: ["Persona", "People", "Share"],
    rows: M.persona, fmt: ["text", "int", "pct"], bar: { col: 2 }, chart: { type: "PIE", values: [1] } });
  r = block_(sh, r, { title: "Main reason for the trip", head: ["Purpose", "People", "Share"], rows: D3(M.purpose), fmt: ["text", "int", "pct"], bar: { col: 2 }, chart: { type: "BAR", values: [1] } });
  r = block_(sh, r, { title: "Who they travelled with", note: "Multi-select, so shares add up to more than 100%.", head: ["Companions", "People", "Share"], rows: D3(M.companions), fmt: ["text", "int", "pct"], bar: { col: 2 }, chart: { type: "BAR", values: [1] } });
  r = block_(sh, r, { title: "Trips abroad in the last 12 months", head: ["Trips", "People", "Share"], rows: D3(M.tripCount), fmt: ["text", "int", "pct"], bar: { col: 2 }, chart: { type: "COLUMN", values: [1] } });
  r = block_(sh, r, { title: "Total trip spend", note: "Optional question; share is of those who answered.", head: ["Spend", "People", "Share"], rows: D3(M.spend), fmt: ["text", "int", "pct"], bar: { col: 2 }, chart: { type: "BAR", values: [1] } });
  r = block_(sh, r, { title: "Top destinations", head: ["Country", "People", "Share"], rows: D3(M.dest).filter(function (x) { return x[1] > 0; }).slice(0, 12), fmt: ["text", "int", "pct"], bar: { col: 2 }, chart: { type: "BAR", values: [1] } });
  r = block_(sh, r, { title: "How the trip was arranged", head: ["Arranged via", "People", "Share"], rows: D3(M.arranged), fmt: ["text", "int", "pct"], bar: { col: 2 }, chart: { type: "BAR", values: [1] } });
  r = block_(sh, r, { title: "Travel companies used", head: ["Company", "People", "Share"], rows: D3(M.agency).filter(function (x) { return x[1] > 0; }), fmt: ["text", "int", "pct"], bar: { col: 2 } });
  r = block_(sh, r, { title: "Planning role and who paid", head: ["Answer", "People", "Share"], rows: D3(M.role).concat([["", "", ""]]).concat(D3(M.payer)), fmt: ["text", "int", "pct"] });
  r = block_(sh, r, { title: "Completion by source", note: "Add ?utm_source=whatsapp (or linkedin, instagram…) to the link you share to fill this in.", head: ["Source", "Started", "Completed", "Completion"], rows: M.bySource, fmt: ["text", "int", "int", "pct"], bar: { col: 3, color: B.lagoon } });
  r = block_(sh, r, { title: "Completion by device", head: ["Device", "Started", "Completed", "Completion"], rows: M.byDevice, fmt: ["text", "int", "int", "pct"], bar: { col: 3, color: B.lagoon } });
  r = block_(sh, r, { title: "Completion by trip purpose", note: "Who drops off? Based on what people answered before leaving.", head: ["Purpose", "Started", "Completed", "Completion"], rows: M.dropByPurpose, fmt: ["text", "int", "int", "pct"], bar: { col: 3, color: B.lagoon } });
  sh.setFrozenRows(4);
}

function renderPain_(ss, M) {
  const sh = sheet_(ss, T.pain);
  resetSheet_(sh);
  layout_(sh, [20, 280, 90, 90, 90, 90, 90, 90, 20]);
  stamp_(sh, M);
  pageHead_(sh, "🔍 Pain points", "Mid-level view: what goes wrong between booking and coming home, how bad it is, and who fixes it. Base: " + M.n + " completed responses.");
  nav_(sh, ss, 4);
  let r = 6;
  r = block_(sh, r, { title: "Before the trip: what was missing, unclear or late", note: P_(M.preNone) + " said nothing went wrong. Shares are of everyone who answered.",
    head: ["Gap", "People", "Share"], rows: D3(M.preIssue).filter(function (x) { return x[0] !== "None" && x[0] !== "Can't recall"; }), fmt: ["text", "int", "pct"], bar: { col: 2, color: B.coral }, chart: { type: "BAR", values: [1], colors: [B.coral] } });
  r = block_(sh, r, { title: "How much it shook up their prep", note: "Average " + (M.preImpact.avg ? M.preImpact.avg.toFixed(1) : "–") + " out of 5 (" + M.preImpact.n + " people).",
    head: ["Impact", "People", "Share"], rows: M.preImpact.rows, fmt: ["text", "int", "pct"], bar: { col: 2, color: B.coral }, chart: { type: "COLUMN", values: [1], colors: [B.coral] } });
  r = block_(sh, r, { title: "What they arranged after booking, and what was a hassle", note: "Hassle share = of people who arranged it and named a biggest hassle, how many picked this one.",
    head: ["Item", "Arranged", "Share", "Biggest hassle"], rows: M.preSorted, fmt: ["text", "int", "pct", "pct"], bar: { col: 3, color: B.coral }, chart: { type: "BAR", values: [2, 3], legend: true, title: "Arranged vs biggest hassle" } });
  r = block_(sh, r, { title: "During the trip: biggest headaches, ranked by opportunity", note: "Opportunity = share hit × average severity. " + P_(M.tripNone) + " had no inconvenience.",
    head: ["Headache", "People", "Share", "Severity /5", "Fully fixed", "Avg follow-ups", "Opportunity"], rows: M.tripIssue,
    fmt: ["text", "int", "pct", "dec1", "pct", "dec1", "int"], bar: { col: 6, max: 100, color: B.coral }, chart: { type: "BAR", values: [6], colors: [B.coral], title: "Opportunity score" }, chartCol: 11 });
  r = block_(sh, r, { title: "How bad it was", note: "Average " + (M.tripSev.avg ? M.tripSev.avg.toFixed(1) : "–") + " out of 5.", head: ["Severity", "People", "Share"], rows: M.tripSev.rows, fmt: ["text", "int", "pct"], bar: { col: 2, color: B.coral }, chart: { type: "COLUMN", values: [1], colors: [B.coral] } });
  r = block_(sh, r, { title: "What it cost them", head: ["Cost", "People", "Share"], rows: D3(M.tripHit), fmt: ["text", "int", "pct"], bar: { col: 2, color: B.coral }, chart: { type: "BAR", values: [1], colors: [B.coral] } });
  r = block_(sh, r, { title: "Who they contacted, and did it work?", note: "Average follow-ups across everyone with a problem: " + (M.followups !== null ? M.followups.toFixed(1) : "–") + ".",
    head: ["Contacted", "People", "Share", "Fully fixed", "Avg follow-ups"], rows: M.contacts.filter(function (x) { return x[1] > 0; }), fmt: ["text", "int", "pct", "pct", "dec1"], bar: { col: 3, color: B.lagoon }, chart: { type: "BAR", values: [3], colors: [B.lagoon], title: "Fully fixed, by who they contacted" } });
  r = block_(sh, r, { title: "Did it get resolved?", head: ["Outcome", "People", "Share"], rows: D3(M.resolved), fmt: ["text", "int", "pct"], bar: { col: 2, color: B.lagoon }, chart: { type: "PIE", values: [1], colors: [B.lagoon, B.sun, B.coral, B.ink] } });
  r = block_(sh, r, { title: "Who made them feel looked after", head: ["Who", "People", "Share"], rows: D3(M.delightWho), fmt: ["text", "int", "pct"], bar: { col: 2, color: B.sun }, chart: { type: "BAR", values: [1], colors: [B.sun] } });
  r = block_(sh, r, { title: "What they did that helped", head: ["Action", "People", "Share"], rows: D3(M.delightWhat), fmt: ["text", "int", "pct"], bar: { col: 2, color: B.sun }, chart: { type: "BAR", values: [1], colors: [B.sun] } });
  sh.setFrozenRows(4);
}

function renderPrefs_(ss, M) {
  const sh = sheet_(ss, T.prefs);
  resetSheet_(sh);
  layout_(sh, [20, 260, 90, 90, 260, 90, 120, 20]);
  stamp_(sh, M);
  pageHead_(sh, "🧭 Preferences", "Mid-level view: how they like to travel, what they'd buy, and how they want to hear from you.");
  nav_(sh, ss, 4);
  let r = 6;
  r = block_(sh, r, { title: "This or that", note: "Share choosing each side of the pair.", head: ["Option A", "A", "B", "Option B", "Answers"],
    rows: M.tot, fmt: ["text", "pct", "pct", "text", "int"], bar: { col: 1 }, chart: { type: "BAR", values: [1, 2], stacked: true, legend: true, title: "A vs B" } });
  r = block_(sh, r, { title: "Longest layover they'd take to save money", note: "Median " + (M.layover.median !== null ? M.layover.median + "h" : "–") + " (" + M.layover.n + " people).",
    head: ["Layover", "People", "Share"], rows: M.layover.buckets, fmt: ["text", "int", "pct"], bar: { col: 2 }, chart: { type: "COLUMN", values: [1] } });
  r = block_(sh, r, { title: "Extras they'd pay for after booking", head: ["Add-on", "People", "Share"], rows: D3(M.addons), fmt: ["text", "int", "pct"], bar: { col: 2, color: B.sun }, chart: { type: "BAR", values: [1], colors: [B.sun] } });
  r = block_(sh, r, { title: "When an offer feels helpful, not pushy", head: ["Timing", "People", "Share"], rows: D3(M.upsell), fmt: ["text", "int", "pct"], bar: { col: 2, color: B.sun }, chart: { type: "BAR", values: [1], colors: [B.sun] } });
  r = block_(sh, r, { title: "Where trip updates should reach them", note: "Up to 2 picks each.", head: ["Channel", "People", "Share"], rows: D3(M.channel), fmt: ["text", "int", "pct"], bar: { col: 2 }, chart: { type: "BAR", values: [1] } });
  r = block_(sh, r, { title: "Non-urgent messages per week before the trip", head: ["Tolerance", "People", "Share"], rows: D3(M.msgFreq), fmt: ["text", "int", "pct"], bar: { col: 2 }, chart: { type: "COLUMN", values: [1] } });
  r = block_(sh, r, { title: "How they want help when something goes wrong", head: ["Support", "People", "Share"], rows: D3(M.support), fmt: ["text", "int", "pct"], bar: { col: 2 }, chart: { type: "PIE", values: [1] } });
  r = block_(sh, r, { title: "Data they'd share for proactive help", head: ["Comfort", "People", "Share"], rows: D3(M.dataShare), fmt: ["text", "int", "pct"], bar: { col: 2 }, chart: { type: "PIE", values: [1] } });
  r = block_(sh, r, { title: "Group travel friction", note: "Only people who travelled with others.", head: ["Friction", "People", "Share"], rows: D3(M.group), fmt: ["text", "int", "pct"], bar: { col: 2, color: B.coral }, chart: { type: "BAR", values: [1], colors: [B.coral] } });
  sh.setFrozenRows(4);
}

function renderStrategy_(ss, M) {
  const sh = sheet_(ss, T.strategy);
  resetSheet_(sh);
  layout_(sh, [20, 260, 80, 100, 100, 100, 100, 100, 100, 100, 20]);
  stamp_(sh, M);
  pageHead_(sh, "🚀 Strategy", "High-level view: what to build first, how far to trust AI, who will pay, and how segments differ.");
  nav_(sh, ss, 4);
  let r = 6;
  r = block_(sh, r, { title: "Feature priority", note: "Priority index: 3 points for a #1 pick, 2 for #2, 1 for #3, scaled to 100.",
    head: ["Feature", "Index /100", "In top 3", "Ranked #1"], rows: M.features.map(function (x) { return [x.f, Math.round(x.idx), x.top3, x.first]; }),
    fmt: ["text", "int", "pct", "pct"], bar: { col: 1, max: 100 }, chart: { type: "BAR", values: [1], title: "Priority index" }, chartCol: 12 });
  r = block_(sh, r, { title: "Feature demand by traveller type", note: "Share of each persona putting the feature in their top 3. Darker = stronger.",
    head: ["Persona", "People"].concat(M.featureByPersona.cols), rows: M.featureByPersona.rows,
    fmt: ["text", "int"].concat(M.featureByPersona.cols.map(function () { return "pct"; })), heat: [2, 1 + M.featureByPersona.cols.length] });
  r = block_(sh, r, { title: "AI trust ladder: jobs they'd let AI do without asking", note: P_(M.aiNone) + " want to approve everything.",
    head: ["Task", "People", "Share"], rows: D3(M.ai), fmt: ["text", "int", "pct"], bar: { col: 2, color: "#8A3FFC" }, chart: { type: "BAR", values: [1], colors: ["#8A3FFC"] }, chartCol: 12 });
  r = block_(sh, r, { title: "AI autonomy by traveller type", note: "Tasks delegated = average number of jobs handed to AI.",
    head: ["Persona", "People", "Tasks delegated", "“AI acts, then tells me”", "Approve everything", "Top cancellation choice"], rows: M.aiByPersona,
    fmt: ["text", "int", "dec1", "pct", "pct", "text"], heat: [3, 4] });
  r = block_(sh, r, { title: "Midnight cancellation: what should the app do?", head: ["Persona", "People"].concat(M.disruptionByPersona.cols), rows: M.disruptionByPersona.rows,
    fmt: ["text", "int"].concat(M.disruptionByPersona.cols.map(function () { return "pct"; })), heat: [2, 1 + M.disruptionByPersona.cols.length] });
  r = block_(sh, r, { title: "Willingness to pay for a concierge, by trip spend", note: "Overall " + P_(M.wtpAny) + " would pay something.",
    head: ["Spend", "People"].concat(M.wtpBySpend.cols).concat(["Would pay"]), rows: M.wtpBySpend.rows,
    fmt: ["text", "int"].concat(M.wtpBySpend.cols.map(function () { return "pct"; })).concat(["pct"]), heat: [2, 2 + M.wtpBySpend.cols.length] });
  r = block_(sh, r, { title: "Upsell potential by traveller type", head: ["Persona", "People", "Add-ons each", "Top add-on", "Best timing", "Never sell to me"], rows: M.upsellByPersona,
    fmt: ["text", "int", "dec1", "text", "text", "pct"], heat: [2, 2] });
  r = block_(sh, r, { title: "Human agent vs app", note: "Share choosing “A human travel agent” in the this-or-that, by how they booked.",
    head: ["Arranged via", "People", "Prefer a human"], rows: M.humanByArranged.concat([["", "", ""]]).concat(M.humanByPersona), fmt: ["text", "int", "pct"], bar: { col: 2, color: B.coral } });
  r = block_(sh, r, { title: "Pain vs demand: what's worth building", note: "Pain = share who hit the problem. Demand = share putting the matching feature in their top 3.",
    head: ["Problem", "Pain", "Matching feature", "Demand", "Signal"], rows: M.painFeature, fmt: ["text", "pct", "text", "pct", "text"], heat: [1, 1] });
  const seg = M.segments;
  r = block_(sh, r, { title: "Segment snapshot: business vs bleisure vs leisure", note: "Purpose-based segments. Read with care below 10 people per segment.",
    head: ["Metric"].concat(seg.map(function (s) { return s.seg + " (" + s.n + ")"; })),
    rows: [
      ["Prefer direct flight, higher fare"].concat(seg.map(function (s) { return s.direct; })),
      ["Prefer a human travel agent"].concat(seg.map(function (s) { return s.human; })),
      ["Let AI act, then tell them"].concat(seg.map(function (s) { return s.ai; })),
      ["Want auto-rebooking on cancellation"].concat(seg.map(function (s) { return s.autoRebook; })),
      ["Prefer verified photos over five-star polish"].concat(seg.map(function (s) { return s.photos; })),
      ["Would pay for a concierge"].concat(seg.map(function (s) { return s.pay; })),
      ["Median layover tolerance (h)"].concat(seg.map(function (s) { return s.layover === null ? "–" : s.layover; })),
      ["Add-ons they'd buy (avg)"].concat(seg.map(function (s) { return s.addons === null ? "–" : Math.round(s.addons * 10) / 10; })),
      ["Top feature"].concat(seg.map(function (s) { return s.topFeature; })),
      ["Top in-trip headache"].concat(seg.map(function (s) { return s.topIssue; }))
    ], fmt: ["text", "pct", "pct", "pct"] });
  // the last four rows are not percentages
  sh.getRange(r - 5, 3, 4, 3).setNumberFormat("0.0");
  sh.setFrozenRows(4);
}

function renderInsights_(ss, M) {
  const sh = sheet_(ss, T.insights);
  resetSheet_(sh);
  layout_(sh, [20, 90, 50, 380, 560, 170]);
  stamp_(sh, M);
  pageHead_(sh, "💡 Insights", "Written automatically from the data every time it refreshes. Entry = who and how many. Mid = pains and preferences. High = what to build and why.");
  nav_(sh, ss, 4);
  let r = 6;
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
  const q = M.quotes.slice(0, 60).map(function (x) { return [x[0], "💬", x[1] + ", " + x[2], x[4], x[3]]; });
  r = block_(sh, r, { title: "Voice of the traveller", note: "Latest stories people typed. Use them as quotes in the case study.",
    head: ["When", "", "Who and context", "In their words", "Their rating"], rows: q, fmt: ["time", "text", "text", "text", "text"] });
  if (q.length) sh.getRange(r - q.length - 1, 2, q.length, 5).setWrap(true).setVerticalAlignment("top");
  sh.setFrozenRows(4);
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
    const meta = { submitted_at: x.at, sid: x.sid, persona: x.persona, minutes_taken: x.minutes, device: x.device, source: x.source, miles: 9000 + Math.round(Math.random() * 6000) };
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

function clearDemoData() {
  const ss = ss_();
  // Rewrite each sheet without demo rows in one pass; deleting thousands of rows one by one would time out.
  const lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try {
    [[T.events, 1], [T.sessions, 0], [T.responses, 1]].forEach(function (x) {
      const sh = ss.getSheetByName(x[0]);
      const n = sh.getLastRow() - 1, w = sh.getLastColumn();
      if (n < 1) return;
      const rng = sh.getRange(2, 1, n, w);
      const keep = rng.getValues().filter(function (r) { return String(r[x[1]]).indexOf("demo-") !== 0; });
      rng.clearContent();
      if (keep.length) sh.getRange(2, 1, keep.length, w).setValues(keep);
    });
  } finally { lock.releaseLock(); }
  refreshDashboard();
  ss.toast("Demo data removed.", "✈️ Trip Debrief", 5);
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
    a.name = pick(["Aanya", "Rohan", "Meera", "Vikram", "Isha", "Kabir", "Tara", "Arjun", "Naina", "Dev"]);
    a.gate_trip = rnd() < 0.06 ? "No" : "Yes";
    a.trip_count = pick(O("trip_count"), [3, 5, 3, 1]);
    a.dest = some(O("dest").slice(0, 17), rnd() < 0.7 ? 1 : 2, [9, 6, 6, 4, 4, 3, 3, 2, 4, 5, 3, 3, 4, 2, 3, 4, 2]);
    a.when = Utilities.formatDate(new Date(now - rnd() * 300 * 86400000), CFG.TZ, "MMMM yyyy");
    a.purpose = pick(O("purpose").slice(0, 4), [5, 3, 1.5, 2]);
    const biz = a.purpose !== "Leisure holiday";
    a.companions = a.purpose === "Work or client meetings" ? (rnd() < 0.6 ? ["I travelled alone"] : ["Colleagues"]) :
      a.purpose.indexOf("Company offsite") === 0 ? ["Colleagues"] :
        pick([["I travelled alone"], ["Partner or spouse"], ["Partner or spouse", "Children"], ["Friends"], ["Parents or other relatives", "Children"]], [2, 3, 2.5, 2.5, 1]);
    const alone = a.companions.indexOf("I travelled alone") >= 0;
    if (!alone) a.party = a.companions.indexOf("Colleagues") >= 0 ? 3 + Math.floor(rnd() * 12) : 2 + Math.floor(rnd() * 4);
    const family = a.companions.indexOf("Children") >= 0 || a.companions.indexOf("Parents or other relatives") >= 0;
    a.arranged = family ? pick(O("arranged"), [3, 3, 1, 1, 0, 0.3]) : biz ? pick(O("arranged"), [1, 0.5, 2, 1, 3, 0.5]) : pick(O("arranged"), [2, 1, 4, 2, 0, 0.3]);
    if (["Through a travel company", "Through a local travel agent", "A combination"].indexOf(a.arranged) >= 0) a.agency = some(O("agency"), 1, [5, 3, 2, 2, 2, 1, 1, 1, 3, 2, 1, 2, 2, 0.5]);
    a.role = pick(O("role"), [5, 2, 1, biz ? 1 : 0.2]);
    a.payer = biz ? pick(O("payer"), [1, 4, 2, 0.2, 0.3]) : pick(O("payer"), [8, 0, 0, 0.2, 0.5]);
    if (rnd() < 0.85) a.spend = pick(O("spend"), [0.5, 2, 3, 3, 2, 0.5, biz ? 1 : 0, 1]);
    a.pre_issue = rnd() < 0.25 ? ["None"] : some(O("pre_issue").slice(0, 10), 1 + Math.floor(rnd() * 2.2), [4, 2, 3, 3, 2, 1, 2.5, 2, 1.5, 1]);
    if (a.pre_issue[0] !== "None") a.pre_impact = (1 + Math.floor(rnd() * 4.5)) + " - " + O("pre_impact")[0];
    if (a.pre_impact) { const v = parseInt(a.pre_impact, 10); a.pre_impact = v + " - " + O("pre_impact")[v - 1]; }
    a.pre_sorted = some(O("pre_sorted").slice(0, 11), 2 + Math.floor(rnd() * 3), [6, 5, 3, 3, 3, biz ? 3 : 1, 1, 1.5, 2, 0.5, 2]);
    if (a.pre_sorted.length >= 2) a.pre_pain = rnd() < 0.15 ? "Honestly, none were a hassle" : pick(a.pre_sorted);
    a.trip_issue = rnd() < 0.22 ? ["No inconvenience at all"] : some(O("trip_issue").slice(0, 11), 1 + Math.floor(rnd() * 2.3), [6, 2, 3, 2.5, 2, 1.5, 1, 0.5, alone ? 0 : 2, alone ? 0 : 2, 2]);
    const issue = a.trip_issue[0] !== "No inconvenience at all";
    if (issue) {
      a.trip_hit = some(O("trip_hit"), 1 + Math.floor(rnd() * 2.5), [5, 3, 3, 2, 3]);
      const sev = a.trip_issue.indexOf("Flight delay or cancellation") >= 0 || a.trip_issue.indexOf("Lost or delayed baggage") >= 0 ? 3 + Math.floor(rnd() * 2.6) : 1 + Math.floor(rnd() * 3.5);
      a.trip_sev = Math.min(5, sev) + " - " + O("trip_sev")[Math.min(5, sev) - 1];
      a.trip_contact = rnd() < 0.15 ? ["Nobody, I sorted it myself"] : some(O("trip_contact").slice(0, 7), 1 + Math.floor(rnd() * 2), [4, 2, 3, 3, 2, biz ? 2 : 0, 1]);
      if (a.trip_contact[0] !== "Nobody, I sorted it myself") a.trip_followups = Math.floor(rnd() * (a.trip_contact.indexOf("Booking app support") >= 0 ? 7 : 4));
      a.trip_resolved = a.trip_contact.indexOf("Booking app support") >= 0 ? pick(O("trip_resolved"), [1, 2, 2, 2]) : pick(O("trip_resolved"), [4, 2, 1, 0.5]);
      if (rnd() < 0.35) a.trip_sev_story = pick(["We lost about 6 hours because the rebooking only happened at the counter.", "It cost us roughly ₹18,000 extra when the connection was missed and nobody helped.", "The worst part was not knowing anything for three hours, the app said on time."]);
    }
    a.delight_who = pick(O("delight_who"), [2, 4, 3, 1, 1, 1.5, 1.5]);
    if (a.delight_who !== "Nobody stood out") {
      a.delight_what = some(O("delight_what"), 1 + Math.floor(rnd() * 2), [4, 3, 2, 2, 2.5, family ? 1 : 2, 1.5, 0.5]);
      if (rnd() < 0.3) a.delight_what_story = pick(["Without me asking, they moved us to a later checkout because our flight was at night.", "They went out of their way to arrange a birthday cake in the room.", "The driver waited 2 hours for our delayed flight without charging extra."]);
    }
    a.tot_1 = rnd() < (biz ? 0.85 : 0.45) ? "Direct flight, higher fare" : "Cheaper fare, longer layover";
    a.tot_2 = rnd() < (alone ? 0.3 : 0.55) ? "Five-star polish" : "Verified real photos and spotless hygiene";
    a.tot_3 = rnd() < (family ? 0.7 : 0.3) ? "A human travel agent" : "An app that handles everything";
    a.tot_4 = rnd() < (family ? 0.8 : 0.5) ? "One base for the whole trip" : "Several stays, keep moving";
    a.tot_5 = rnd() < (biz ? 0.6 : 0.35) ? "Every hour planned" : "Room to wander";
    a.tot_6 = rnd() < 0.3 ? "AI acts, then tells me" : "Ask me before every action";
    a.layover = biz ? Math.floor(rnd() * 3) : (alone ? 3 + Math.floor(rnd() * 8) : Math.floor(rnd() * 6));
    if (!alone) a.group_friction = rnd() < 0.15 ? ["Nothing, we're in sync"] : some(O("group_friction").slice(0, 5), 1 + Math.floor(rnd() * 2), [4, 3, 2, 2, 2]);
    a.addons = rnd() < 0.1 ? ["None, thanks"] : some(O("addons").slice(0, 10), 1 + Math.floor(rnd() * 3), [5, 4, 3, a.companions.indexOf("Partner or spouse") >= 0 ? 4 : 0.5, a.companions.indexOf("Partner or spouse") >= 0 ? 3 : 0.3, biz ? 3 : 0.2, 2, 2, 1, 2]);
    a.upsell_timing = pick(O("upsell_timing"), [1, 4, 1, 2, 4, 1]);
    a.features_top3 = some(O("features_top3"), 3, [4, 6, 3, 3, 2, 1.5, 2, alone ? 0.3 : 2.5, alone ? 0.3 : 2.5, alone ? 0.2 : 1.5, 2, biz ? 4 : 2.5, 2]);
    a.disruption_mode = pick(O("disruption_mode"), [1.5, 5, 2.5, biz ? 3 : 1.5]);
    a.ai_tasks = rnd() < 0.15 ? ["None, I want to approve everything"] : some(O("ai_tasks").slice(0, 9), 1 + Math.floor(rnd() * 3), [8, 5, 4, 2, 2, 3, 2, 1, 0.5]);
    a.support_pref = pick(O("support_pref"), [1, 2, 1.5, 3, 4]);
    a.data_share = pick(O("data_share"), [2, 5, 2, 1]);
    a.channel = some(O("channel"), 1 + Math.floor(rnd() * 2), [8, 4, 3, 1, 2]);
    a.msg_freq = pick(O("msg_freq"), [3, 4, 3, 1]);
    a.concierge_pay = biz || (a.spend && a.spend.indexOf("lakh or more") > 0) ? pick(O("concierge_pay"), [1, 1, 3, 2, 2]) : pick(O("concierge_pay"), [4, 3, 2, 0.5, 1]);
    a.followup = rnd() < 0.35 ? "Yes, happy to chat" : "Not this time";
    if (a.followup === "Yes, happy to chat") { a.contact_name = a.name; a.contact_phone = "+91 9" + Math.floor(100000000 + rnd() * 899999999); a.call_type = pick(["Phone call", "WhatsApp call"]); a.slot1 = "Sat, 28 Nov 2026, 7:00 PM"; a.slot2 = "Sun, 29 Nov 2026, 12:30 PM"; a.timezone = "IST, UTC+5:30 (India)"; }

    const persona = a.purpose.indexOf("Company offsite") === 0 ? "The Offsite Orchestrator" : a.purpose.indexOf("Work") === 0 ? "The Business Jetsetter" : family ? "The Family Navigator" :
      (a.companions.indexOf("Friends") >= 0 || a.companions.indexOf("Colleagues") >= 0) ? "The Squad Captain" : a.companions.indexOf("Partner or spouse") >= 0 ? "The Romantic Escapist" : alone ? "The Solo Explorer" : "The Globe Trotter";

    // walk the visible questions and decide where (if anywhere) this person stops
    const visibleIds = CATALOG.filter(function (q) {
      if (q.id === "contact" || q.id === "slots") return a.followup === "Yes, happy to chat";
      if (q.type === "tot") return true;
      if (q.id === "trip_followups") return a.trip_followups !== undefined;
      return !q.conditional || a[q.id] !== undefined;
    });
    let stopAt = visibleIds.length;
    const gateAt = visibleIds.findIndex(function (q) { return q.id === "gate_trip"; });
    if (a.gate_trip === "No") stopAt = gateAt + 1; // answers the name and the trip question, then exits
    else if (rnd() < 0.32) {
      const hot = ["dest", "pre_issue", "trip_sev", "delight_what", "tot", "features_top3", "ai_tasks", "contact"];
      const target = rnd() < 0.7 ? pick(hot, [1, 1.2, 2.5, 1.5, 1, 2, 1, 1]) : visibleIds[1 + Math.floor(rnd() * (visibleIds.length - 2))].id;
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
    ["trip_sev_story", "delight_what_story"].forEach(function (k2) { if (a[k2] && partial[k2.replace("_story", "")] !== undefined) partial[k2] = a[k2]; });
    sessions.push([sid, start, last, status, lastQ ? lastQ.i : -1, done || !lastQ ? "" : lastQ.id, done ? "✅ Completed" : (lastQ ? lastQ.title : ""),
      done || !lastQ ? "" : STAGE_NAMES[lastQ.stage], answered, device, source, done ? last : "", done ? minutes : "", persona, a.purpose, JSON.stringify(partial)]);
    if (done) responses.push({ sid: sid, at: last, persona: persona, minutes: minutes, device: device, source: source, a: partial });
  }
  return { events: events, sessions: sessions, responses: responses };
}
