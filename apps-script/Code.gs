/**
 * Trip Debrief: live collector + dashboard for Google Sheets (Apps Script).
 *
 * Built 2026-11-19 from index.html (54 questions). Do not edit by hand: edit Code.template.gs and rebuild.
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
const FORM_VERSION = "2"; // questionnaire version the catalog below describes
const CATALOG = [
 {
  "i": 0,
  "id": "name",
  "stage": "gate",
  "type": "name",
  "title": "First up, what should we call you?",
  "optional": true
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
   "7 or more",
   "Not sure"
  ],
  "optional": true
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
  "title": "Which travel company or agent handled it?",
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
   "Expedia",
   "Airbnb",
   "A local agent",
   "Another one",
   "Don't know"
  ],
  "optional": true,
  "conditional": true,
  "other": "Another one",
  "exclusive": [
   "Don't know"
  ]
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
  "id": "approver",
  "stage": "s1",
  "type": "single",
  "title": "Who had to approve bookings or extra costs on this trip?",
  "opts": [
   "I could approve it myself",
   "My manager",
   "Company travel desk or policy",
   "The client",
   "Nothing needed approval",
   "Not sure"
  ],
  "conditional": true
 },
 {
  "i": 13,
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
  "i": 14,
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
  "i": 15,
  "id": "pre_impact",
  "stage": "s2",
  "type": "scale",
  "title": "How much did that affect your preparation?",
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
  "i": 16,
  "id": "pre_sorted",
  "stage": "s2",
  "type": "chips",
  "title": "After booking, which of these did you arrange yourself?",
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
   "None of these",
   "Something else",
   "Someone else sorted all of it"
  ],
  "other": "Something else",
  "exclusive": [
   "None of these",
   "Someone else sorted all of it"
  ]
 },
 {
  "i": 17,
  "id": "pre_pain",
  "stage": "s2",
  "type": "single",
  "title": "Which of those was the biggest hassle to sort?",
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
   "None of these",
   "Something else",
   "Someone else sorted all of it",
   "Honestly, none were a hassle"
  ],
  "dynamicFrom": "pre_sorted",
  "conditional": true,
  "story": true
 },
 {
  "i": 18,
  "id": "amend",
  "stage": "s2",
  "type": "chips",
  "title": "After the booking was confirmed, did you ask to change anything?",
  "opts": [
   "Flights or dates",
   "Hotel or room",
   "Transfers",
   "Tours or activities",
   "Who was travelling, or names",
   "Meals or special requests",
   "Something else",
   "No, nothing changed",
   "Can't recall"
  ],
  "other": "Something else",
  "exclusive": [
   "No, nothing changed",
   "Can't recall"
  ]
 },
 {
  "i": 19,
  "id": "amend_outcome",
  "stage": "s2",
  "type": "single",
  "title": "How did the change go?",
  "opts": [
   "Done quickly, no fuss",
   "Done, but I had to chase",
   "Done, with an extra charge",
   "Couldn't be changed",
   "Still pending",
   "Can't recall"
  ],
  "conditional": true,
  "story": true
 },
 {
  "i": 20,
  "id": "amend_approver",
  "stage": "s2",
  "type": "single",
  "title": "Who had to approve the change or any extra cost?",
  "opts": [
   "I decided myself",
   "My manager",
   "Company travel desk or policy",
   "The travel company or supplier",
   "Not sure"
  ],
  "conditional": true
 },
 {
  "i": 21,
  "id": "trip_issue",
  "stage": "s3",
  "type": "multi",
  "title": "On this trip, was there an inconvenience or problem that affected you?",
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
  "i": 22,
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
   "Splitting bills",
   "Couldn't get bookings for food or activities",
   "Something else"
  ],
  "dynamicFrom": "trip_issue",
  "conditional": true
 },
 {
  "i": 23,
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
  "i": 24,
  "id": "trip_time",
  "stage": "s3",
  "type": "single",
  "title": "Roughly how much time did you lose?",
  "opts": [
   "Under an hour",
   "1 to 3 hours",
   "3 to 6 hours",
   "Most of a day",
   "More than a day",
   "Not sure"
  ],
  "conditional": true
 },
 {
  "i": 25,
  "id": "trip_money",
  "stage": "s3",
  "type": "single",
  "title": "Roughly how much extra did it cost?",
  "opts": [
   "Under ₹5,000",
   "₹5,000 to 20,000",
   "₹20,000 to 50,000",
   "₹50,000 or more",
   "Not sure"
  ],
  "conditional": true
 },
 {
  "i": 26,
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
  "i": 27,
  "id": "trip_contact",
  "stage": "s3",
  "type": "chips",
  "title": "Who did you reach out to for help?",
  "opts": [
   "Booking app support",
   "Travel agent",
   "Hotel staff",
   "Airline",
   "Driver or transfer company",
   "Company travel desk",
   "Friends or family",
   "Nobody, I sorted it myself",
   "I didn't try to get help",
   "I tried but couldn't reach anyone",
   "Someone else"
  ],
  "conditional": true,
  "other": "Someone else",
  "exclusive": [
   "Nobody, I sorted it myself",
   "I didn't try to get help"
  ]
 },
 {
  "i": 28,
  "id": "trip_ack",
  "stage": "s3",
  "type": "single",
  "title": "After you first reached out, how long until someone responded?",
  "opts": [
   "Within 15 minutes",
   "15 to 60 minutes",
   "1 to 4 hours",
   "Later that day",
   "Next day or later",
   "Nobody responded",
   "Can't recall"
  ],
  "conditional": true
 },
 {
  "i": 29,
  "id": "trip_followups",
  "stage": "s3",
  "type": "stepper",
  "title": "After that first contact, how many times did you have to follow up?",
  "quick": [
   0,
   "Can't recall"
  ],
  "conditional": true,
  "max": 30
 },
 {
  "i": 30,
  "id": "trip_resolved",
  "stage": "s3",
  "type": "single",
  "title": "Did it get resolved?",
  "opts": [
   "Yes, fully",
   "Partly",
   "No",
   "I gave up chasing",
   "Still pending",
   "Can't recall"
  ],
  "conditional": true
 },
 {
  "i": 31,
  "id": "trip_fix_time",
  "stage": "s3",
  "type": "single",
  "title": "How long until it was actually sorted?",
  "opts": [
   "Within an hour",
   "Same day",
   "1 to 3 days",
   "Longer than 3 days",
   "Can't recall"
  ],
  "conditional": true
 },
 {
  "i": 32,
  "id": "offline",
  "stage": "s3",
  "type": "single",
  "title": "Was there a moment you needed trip documents or help but couldn't get online?",
  "opts": [
   "Yes",
   "No",
   "Can't recall"
  ]
 },
 {
  "i": 33,
  "id": "offline_what",
  "stage": "s3",
  "type": "chips",
  "title": "What did you do?",
  "opts": [
   "Used screenshots or saved files",
   "Used printed copies",
   "Asked staff or locals",
   "Found Wi-Fi",
   "Waited until I was back online",
   "Couldn't get what I needed",
   "Something else"
  ],
  "conditional": true,
  "other": "Something else"
 },
 {
  "i": 34,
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
   "Company coordinator or travel desk",
   "Someone else",
   "Nobody stood out"
  ],
  "other": "Someone else"
 },
 {
  "i": 35,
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
   "Spoke my language",
   "Something else"
  ],
  "conditional": true,
  "other": "Something else",
  "story": true
 },
 {
  "i": 36,
  "id": "group_friction",
  "stage": "s4",
  "type": "chips",
  "title": "On this trip, did coordinating with your group cause a problem?",
  "opts": [
   "Deciding what to do",
   "Who owes what",
   "Splitting up and meeting again",
   "Who's booking what",
   "Everyone moves at a different pace",
   "Something else",
   "Nothing, we're in sync"
  ],
  "conditional": true,
  "other": "Something else",
  "exclusive": [
   "Nothing, we're in sync"
  ]
 },
 {
  "i": 37,
  "id": "extras_bought",
  "stage": "s4",
  "type": "chips",
  "title": "After booking, did you actually buy, or try to buy, any extras?",
  "opts": [
   "Airport transfer",
   "Lounge access",
   "Seat or cabin upgrade",
   "Tours or activities",
   "Special occasion setup",
   "Travel insurance",
   "Restaurant bookings",
   "SIM or eSIM",
   "Tried to buy, but couldn't",
   "Something else",
   "None"
  ],
  "other": "Something else",
  "exclusive": [
   "None"
  ]
 },
 {
  "i": 38,
  "id": "extras_who",
  "stage": "s4",
  "type": "single",
  "title": "Who decided on and paid for those extras?",
  "opts": [
   "I did",
   "Someone else in my group",
   "My employer",
   "A mix"
  ],
  "conditional": true
 },
 {
  "i": 39,
  "id": "after_actions",
  "stage": "s4",
  "type": "chips",
  "title": "Since the trip, have you done any of these?",
  "opts": [
   "Recommended the travel company or agent to someone",
   "Booked with them again",
   "Left a review or rating",
   "Wanted to give feedback but didn't or couldn't",
   "None of these",
   "Not applicable, I booked it myself"
  ],
  "exclusive": [
   "None of these",
   "Not applicable, I booked it myself"
  ]
 },
 {
  "i": 40,
  "id": "bonus_optin",
  "stage": "s5",
  "type": "single",
  "title": "Bonus round: 2 minutes on app ideas?",
  "opts": [
   "Yes, show me",
   "Skip to the end"
  ]
 },
 {
  "i": 41,
  "id": "tot",
  "stage": "s5",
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
  ],
  "conditional": true
 },
 {
  "i": 42,
  "id": "layover",
  "stage": "s5",
  "type": "slider",
  "title": "What's the longest layover you'd take to save money?",
  "conditional": true,
  "max": 12
 },
 {
  "i": 43,
  "id": "addons",
  "stage": "s5",
  "type": "chips",
  "title": "Which of these extras would appeal to you on a future trip?",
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
  "conditional": true,
  "exclusive": [
   "None, thanks"
  ]
 },
 {
  "i": 44,
  "id": "upsell_timing",
  "stage": "s5",
  "type": "single",
  "title": "When does an offer feel helpful instead of pushy?",
  "opts": [
   "Right at checkout",
   "About a week before I fly",
   "On the way, at the airport",
   "Once I land",
   "Only when it fits where I am right then",
   "Never, don't sell to me"
  ],
  "conditional": true
 },
 {
  "i": 45,
  "id": "features_top3",
  "stage": "s5",
  "type": "rank",
  "title": "Which of these app ideas appeal to you? Pick up to 3, in order.",
  "opts": [
   "Visa and document checklist with reminders",
   "Live disruption alerts with rebooking help",
   "Forex and card tips",
   "One-tap eSIM setup",
   "Travel, medical and self-drive insurance",
   "Guide to local ride apps like Grab, Uber and Bolt",
   "An AI that calls restaurants and books tables",
   "A group chat with an AI trip admin",
   "Built-in bill splitting",
   "Meet-up spots when the group splits up",
   "A day plan that adapts to weather and delays",
   "24/7 human concierge on WhatsApp",
   "Lounge, upgrade and transfer deals",
   "None of these appeal",
   "Not sure"
  ],
  "conditional": true,
  "exclusive": [
   "None of these appeal",
   "Not sure"
  ],
  "pick": 3
 },
 {
  "i": 46,
  "id": "disruption_mode",
  "stage": "s5",
  "type": "chips",
  "title": "Imagine your flight is cancelled at midnight. What would you want an app to do?",
  "opts": [
   "Just alert me fast",
   "Show my options, I'll choose",
   "Rebook within my rules, then tell me",
   "Connect me to a human right away"
  ],
  "conditional": true
 },
 {
  "i": 47,
  "id": "ai_tasks",
  "stage": "s5",
  "type": "chips",
  "title": "Which jobs would you be comfortable letting an AI assistant do without asking first?",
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
  "conditional": true,
  "exclusive": [
   "None, I want to approve everything"
  ]
 },
 {
  "i": 48,
  "id": "support_pref",
  "stage": "s5",
  "type": "single",
  "title": "If something went wrong abroad, how would you want help?",
  "opts": [
   "AI chat, instant",
   "Chat with a human",
   "A phone call",
   "AI first, human when I ask",
   "WhatsApp with a real person"
  ],
  "conditional": true
 },
 {
  "i": 49,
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
  "conditional": true,
  "max": 2
 },
 {
  "i": 50,
  "id": "concierge_pay",
  "stage": "s5",
  "type": "single",
  "title": "Would a paid concierge that handles everything after booking interest you?",
  "opts": [
   "No, it should be free",
   "Up to ₹999 a trip",
   "₹1,000 to ₹2,999 a trip",
   "₹3,000 or more a trip",
   "Yes, as an annual membership",
   "Not sure",
   "It wouldn't be my decision"
  ],
  "conditional": true
 },
 {
  "i": 51,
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
  "i": 52,
  "id": "contact",
  "stage": "s6",
  "type": "contact",
  "title": "How do we reach you?",
  "conditional": true
 },
 {
  "i": 53,
  "id": "slots",
  "stage": "s6",
  "type": "slots",
  "title": "Pick two times that suit you",
  "conditional": true
 }
];
const STAGE_NAMES = {"gate":"Pre-check","s1":"Check-in","s2":"Pre-flight","s3":"On the ground","s4":"After the trip","s5":"Bonus round","s6":"Final call"};
const CAT_BY_ID = {};
CATALOG.forEach(function (q) { CAT_BY_ID[q.id] = q; });

const CFG = { TZ: "Asia/Kolkata", LOCALE: "en_IN", IDLE_MIN: 30, LIVE_MIN: 10, AUTO_REFRESH_MIN: 5 };
const B = { blue: "#2433E6", ink: "#0B1257", sun: "#FFC83D", coral: "#FF5B57", lagoon: "#14C9A6", mist: "#EEF1FF", soft: "#F7F8FF", muted: "#5A6196", white: "#FFFFFF", line: "#D9DDF7" };
const FONT_HEAD = "Unbounded", FONT_BODY = "Inter";
const T = {
  overview: "📊 Overview", dropoff: "🚦 Drop-off", pain: "🔍 Pain points", after: "🧳 After & corporate", prefs: "🧭 Preferences",
  strategy: "🚀 Strategy", insights: "💡 Insights", quality: "✅ Research quality", responses: "Responses", sessions: "Sessions",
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
  [T.overview, T.dropoff, T.pain, T.after, T.prefs, T.strategy, T.insights, T.quality].forEach(function (name) { sheet_(ss, name); });
  buildDropoff_(ss);

  const order = [T.overview, T.dropoff, T.pain, T.after, T.prefs, T.strategy, T.insights, T.quality, T.responses, T.sessions, T.events, T.catalog];
  const colors = [B.blue, B.coral, B.lagoon, "#E2A000", "#B9A3F2", "#8A3FFC", B.ink, "#14A37F", "#9AA3D9", "#9AA3D9", "#9AA3D9", "#9AA3D9"];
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
  const stages = ["gate", "s1", "s2", "s3", "s4", "s5", "s6"];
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
  renderAfter_(ss, M);
  renderPrefs_(ss, M);
  renderStrategy_(ss, M);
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
/** Menu-preference score for the bonus-round idea ranking. It shows relative appeal within the shown menu, not pain or demand. */
function featureScores_(R) {
  const id = "features_top3", ex = CAT_BY_ID[id].exclusive || [];
  const opts = CAT_BY_ID[id].opts.filter(function (o) { return ex.indexOf(o) < 0; });
  const base = answered_(R, id).length;
  return opts.map(function (o) {
    let score = 0, top3 = 0, first = 0;
    R.forEach(function (r) {
      const pos = arr_(r.a[id]).filter(function (x) { return ex.indexOf(x) < 0; }).indexOf(o);
      if (pos >= 0) { score += 3 - pos; top3++; if (pos === 0) first++; }
    });
    return { f: o, score: score, idx: base ? score / (base * 3) * 100 : 0, top3: pct_(top3, base), first: pct_(first, base) };
  }).sort(function (a, b) { return b.score - a.score; });
}
function addonsCount_(r) { return arr_(r.a.addons).filter(function (x) { return x !== "None, thanks"; }).length; }
function aiCount_(r) { return arr_(r.a.ai_tasks).filter(function (x) { return x.indexOf("None") !== 0; }).length; }
function paysConcierge_(r) { return !!r.a.concierge_pay && ["No, it should be free", "Not sure", "It wouldn't be my decision"].indexOf(r.a.concierge_pay) < 0; }
const NO_TRIP_ISSUE = ["No inconvenience at all", "Can't recall"];
function tripIssues_(r) { return arr_(r.a.trip_issue).filter(function (x) { return NO_TRIP_ISSUE.indexOf(x) < 0; }); }
/** The incident the person said affected them most: asked directly when they had several, implied when they had one. */
function worst_(r) {
  if (r.a.trip_worst) return r.a.trip_worst;
  const t = tripIssues_(r);
  return t.length === 1 ? t[0] : null;
}
function corporate_(r) {
  return ["Work or client meetings", "Company offsite, conference or incentive trip", "Mix of work and leisure"].indexOf(r.a.purpose) >= 0 ||
    ["My employer (including reimbursement)", "Shared between employer and travellers"].indexOf(r.a.payer) >= 0;
}
function amended_(r) { return arr_(r.a.amend).some(function (x) { return ["No, nothing changed", "Can't recall"].indexOf(x) < 0; }); }
function story_(v) { const t = String(v || "").trim(); return t.length >= 25 ? t : ""; }
/** "n of N" label for a base. */
function nN_(n, N) { return n + " of " + N; }

const PAIN_TO_FEATURE = [
  ["pre_issue", "Visa or entry rules", "Visa and document checklist with reminders"],
  ["pre_issue", "Flight changes or new timings", "Live disruption alerts with rebooking help"],
  ["pre_issue", "Forex or payment info", "Forex and card tips"],
  ["pre_issue", "SIM, eSIM or roaming", "One-tap eSIM setup"],
  ["pre_issue", "Insurance documents", "Travel, medical and self-drive insurance"],
  ["pre_issue", "Final itinerary or vouchers", "A day plan that adapts to weather and delays"],
  ["pre_issue", "Airport pickup details", "24/7 human concierge on WhatsApp"],
  ["trip_issue", "Flight delay or cancellation", "Live disruption alerts with rebooking help"],
  ["trip_issue", "Group coordination chaos", "A group chat with an AI trip admin"],
  ["trip_issue", "Splitting bills", "Built-in bill splitting"],
  ["trip_issue", "Couldn't get bookings for food or activities", "An AI that calls restaurants and books tables"],
  ["trip_issue", "Payment or forex trouble", "Forex and card tips"],
  ["trip_issue", "No data or connectivity", "One-tap eSIM setup"],
  ["trip_issue", "Transfer late or didn't show", "24/7 human concierge on WhatsApp"],
  ["trip_issue", "Hotel not as promised", "24/7 human concierge on WhatsApp"]
];

function analyze_(R, Sx, now, tests) {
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
  // Severity, resolution and follow-ups describe the incident that affected them MOST, so they are read
  // only from people whose main incident is this one. "People" counts everyone who had it at all.
  M.tripIssue = ti.rows.filter(function (x) { return NO_ISSUE.indexOf(x[0]) < 0; }).map(function (x) {
    const main = R.filter(function (r) { return worst_(r) === x[0]; });
    const sev = mean_(main.map(function (r) { return scaleNum_(r.a.trip_sev); }));
    const fixed = pct_(main.filter(function (r) { return r.a.trip_resolved === "Yes, fully"; }).length, main.filter(function (r) { return r.a.trip_resolved; }).length);
    const fu = mean_(main.map(function (r) { return typeof r.a.trip_followups === "number" ? r.a.trip_followups : null; }));
    const opp = x[2] * (sev || 0) / 5 * 100;
    return [x[0], x[1], x[2], main.length, sev, fixed, fu, opp];
  }).sort(function (a, b) { return b[7] - a[7]; });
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
  M.contactBase = answered_(withIssue, "trip_contact").length;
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
  M.support = dist_(R, "support_pref", null, true);
  M.group = dist_(R.filter(function (r) { return !has_(r, "companions", "I travelled alone"); }), "group_friction", null, true);

  /* ---------- high: strategy ---------- */
  M.features = featureScores_(R);
  M.featureBase = answered_(R, "features_top3").length;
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
    // Labels describe what the two numbers show, not proof: interviews and real behaviour decide what gets built.
    if (pain >= 0.15 && demand >= 0.25) signal = "✅ Both line up: explore first";
    else if (pain >= 0.15) signal = "🕳️ Reported problem, low idea appeal";
    else if (demand >= 0.25) signal = "✨ Idea appeal, few reported problems";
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
    [["pre_impact_story", "Before the trip", r.a.pre_impact], ["pre_pain_story", "Hassle: " + (r.a.pre_pain || ""), ""],
     ["amend_outcome_story", "Booking change: " + (r.a.amend_outcome || ""), ""],
     ["trip_sev_story", "During the trip: " + (worst_(r) || arr_(r.a.trip_issue).join(", ")), r.a.trip_sev], ["delight_what_story", "Delight: " + (r.a.delight_who || ""), ""]]
      .forEach(function (k) { const t = String(r.a[k[0]] || "").trim(); if (t.length > 12) M.quotes.push([r.at, r.persona, k[1], k[2] || "", t, r.sid, r.version]); });
  });
  M.quotes.sort(function (a, b) { return (b[0] instanceof Date ? b[0].getTime() : 0) - (a[0] instanceof Date ? a[0].getTime() : 0); });

  /* ---------- revised questionnaire (v2): what actually happened ---------- */
  const v2 = R.filter(function (r) { return r.version !== "1"; });
  M.v2n = v2.length;
  // booking changes after confirmation
  M.amend = dist_(R, "amend", null, true);
  const am = R.filter(amended_);
  M.amendedN = am.length;
  M.amendOutcome = dist_(am, "amend_outcome");
  M.amendApprover = dist_(am, "amend_approver", null, true);
  // incidents: the one that affected them most, rough magnitude, response and fix times
  const W = R.filter(function (r) { return worst_(r); });
  M.worst = { base: W.length, rows: CAT_BY_ID.trip_worst.opts.map(function (o) { const k = W.filter(function (r) { return worst_(r) === o; }).length; return [o, k, pct_(k, W.length)]; })
    .filter(function (x) { return x[1] > 0; }).sort(function (a, b) { return b[1] - a[1]; }) };
  M.tripTime = dist_(withIssue, "trip_time");
  M.tripMoney = dist_(withIssue, "trip_money");
  M.ack = dist_(withIssue, "trip_ack");
  M.fixTime = dist_(withIssue, "trip_fix_time");
  M.contactedN = withIssue.filter(function (r) { return r.a.trip_followups !== undefined; }).length;
  const fuVals = withIssue.map(function (r) { return r.a.trip_followups; }).filter(function (v) { return v !== undefined && v !== ""; });
  const fuN = fuVals.length;
  M.followBands = [["Zero: sorted on first contact", function (v) { return v === 0; }], ["1 to 2", function (v) { return v >= 1 && v <= 2; }],
    ["3 to 5", function (v) { return v >= 3 && v <= 5; }], ["6 or more", function (v) { return v >= 6; }], ["Can't recall", function (v) { return typeof v !== "number"; }]]
    .map(function (b) { const k = fuVals.filter(function (v) { return typeof v === "number" ? b[0] !== "Can't recall" && b[1](v) : b[0] === "Can't recall"; }).length; return [b[0], k, pct_(k, fuN)]; });
  M.followN = fuN;
  M.offline = dist_(R, "offline");
  M.offlineWhat = dist_(R.filter(function (r) { return r.a.offline === "Yes"; }), "offline_what", null, true);
  M.delightN = answered_(R, "delight_what").length;
  // after the trip
  M.extrasBought = dist_(R, "extras_bought", null, true);
  M.extrasWho = dist_(R, "extras_who");
  M.after = dist_(R, "after_actions", null, true);
  M.groupN = R.filter(function (r) { return arr_(r.a.companions).length && !has_(r, "companions", "I travelled alone"); }).length;
  // corporate context: payer is not approver
  const corp = R.filter(corporate_);
  M.corpN = corp.length;
  M.approver = dist_(corp, "approver");
  M.payerApprover = { cols: CAT_BY_ID.approver.opts, rows: CAT_BY_ID.payer.opts.map(function (p) {
    const g = corp.filter(function (r) { return r.a.payer === p && r.a.approver; });
    return [p, g.length].concat(CAT_BY_ID.approver.opts.map(function (o) { return g.filter(function (r) { return r.a.approver === o; }).length; }));
  }).filter(function (x) { return x[1] > 0; }) };
  M.segmentN = ["Business", "Bleisure", "Leisure", "Other"].map(function (s) { return [s, R.filter(function (r) { return segment_(r) === s; }).length]; });
  // bonus round (concept test): exposure and opt-in. v1 respondents all saw these questions.
  const offered = R.filter(function (r) { return r.version !== "1" && r.a.bonus_optin; });
  M.bonus = { offered: offered.length, yes: offered.filter(function (r) { return r.a.bonus_optin === "Yes, show me"; }).length,
    v1: R.filter(function (r) { return r.version === "1"; }).length };
  // interview recruitment: opt-in is not product demand, and two preferred slots are not a booking
  const fuAns = R.filter(function (r) { return r.a.followup; });
  const yes = fuAns.filter(function (r) { return r.a.followup === "Yes, happy to chat"; });
  M.recruit = [["Asked about a 15-minute chat", fuAns.length], ["Said yes", yes.length],
    ["Left a contact number", yes.filter(function (r) { return String(r.a.contact_phone || "").replace(/\D/g, "").length >= 8; }).length],
    ["Gave two preferred times", yes.filter(function (r) { return r.a.slot1 && r.a.slot2; }).length],
    ["Interview confirmed", "Not tracked here"], ["Interview completed", "Not tracked here"]];
  // evidence quality: keep explicit no-issue, can't recall, not shown and skipped apart
  const q = function (label, value, note) { return [label, value, note || ""]; };
  const askedTrip = answered_(R, "trip_issue");
  const incidentN = withIssue.length;
  const usable = withIssue.filter(function (r) { return story_(r.a.trip_sev_story); }).length;
  const partyAll = R.filter(function (r) { return r.a.party !== undefined; });
  M.quality = [
    q("Completed responses analysed", M.n, "Test records and anything before the first response are not included."),
    q("Test records left out", tests ? tests.responses + " completed, " + tests.sessions + " sessions" : "0", "From links with ?test=1. Remove them from the menu once checked."),
    q("Demo responses mixed in", M.demo, M.demo ? "Remove them from the ✈️ Trip Debrief menu before sharing numbers." : ""),
    q("Questionnaire v1 (original)", R.length - v2.length, "Answers kept as they were given. Fields added in v2 show as not collected for these."),
    q("Questionnaire v2 (revised)", v2.length, "Current version."),
    q("Answered the in-trip problem question", nN_(askedTrip.length, M.n), ""),
    q("Had at least one problem", nN_(incidentN, askedTrip.length), "Of those who answered."),
    q("Explicitly said no inconvenience", nN_(R.filter(function (r) { return has_(r, "trip_issue", "No inconvenience at all"); }).length, askedTrip.length), "An answer, not missing data."),
    q("Couldn't recall", nN_(R.filter(function (r) { return has_(r, "trip_issue", "Can't recall"); }).length, askedTrip.length), "Kept apart from no inconvenience."),
    q("Problems with a usable account (25+ characters)", nN_(usable, incidentN), "Only typed words count; prompts are never inserted."),
    q("Problems without an account", nN_(incidentN - usable, incidentN), "Good candidates for the 15-minute interview."),
    q("Main incident identified", nN_(W.length, incidentN), "Asked directly when there were several; implied when there was one."),
    q("Follow-up count: number given", nN_(fuVals.filter(function (v) { return typeof v === "number"; }).length, M.contactedN), "Zero is a real answer here."),
    q("Follow-up count: can't recall", nN_(fuVals.filter(function (v) { return typeof v !== "number"; }).length, M.contactedN), "Not the same as zero."),
    q("Party size confirmed by the traveller (v2)", nN_(partyAll.filter(function (r) { return r.version !== "1"; }).length, partyAll.length), "v1 started at a default of 2, so v1 party sizes may be untouched defaults."),
    q("Trip spend given as an amount band", nN_(R.filter(function (r) { return /₹/.test(r.a.spend || ""); }).length, M.n), "Unknown or declined is not low spend; it is shown separately."),
    q("Trip spend unknown or declined", nN_(R.filter(function (r) { return r.a.spend && !/₹/.test(r.a.spend); }).length, M.n), ""),
    q("Trip spend skipped", nN_(R.filter(function (r) { return !r.a.spend; }).length, M.n), "Optional question."),
    q("Booking changes asked (v2 only)", M.v2n ? nN_(answered_(v2, "amend").length, M.v2n) : "Not collected yet", ""),
    q("Took the bonus round (v2)", M.bonus.offered ? nN_(M.bonus.yes, M.bonus.offered) : "Not collected yet", "Bonus answers are ideas, analysed apart from what happened."),
    q("Stories shared across all questions", M.quotes.length, "See 💡 Insights → Voice of the traveller, each linked to its session id.")
  ];
  M.notCollected = ["amend", "amend_outcome", "approver", "trip_worst", "trip_time", "trip_money", "trip_ack", "trip_fix_time", "offline", "extras_bought", "after_actions", "bonus_optin"]
    .map(function (id) { const n = answered_(R, id).length; return [CAT_BY_ID[id].title, n ? n : "Not collected yet"]; });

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
  const wt = M.worst.rows[0];
  if (wt) add("Mid", "🎯", "Most common main incident: " + wt[0] + " (" + wt[1] + " of " + M.worst.base + ")", "Share of reported main incidents in this sample, not how often it happens in the market.");
  if (M.tripIssue.length) {
    const t = M.tripIssue[0];
    add("Mid", "🔥", "Highest reported impact: " + t[0], t[1] + " of " + M.tripIssueBase + " had it. Among the " + t[3] + " for whom it was the main incident: severity " + (t[4] ? t[4].toFixed(1) : "–") + "/5, " + P_(t[5]) + " fully resolved.");
  }
  if (M.amendedN) {
    const ao = top_(M.amendOutcome);
    add("Mid", "🔁", M.amendedN + " of " + M.amend.base + " asked to change the booking after confirmation", ao ? "Most common outcome: “" + ao[0] + "” (" + ao[1] + " of " + M.amendOutcome.base + ")." : "");
  }
  const ak = top_(M.ack);
  if (ak) add("Mid", "⏱️", "Most common time to a first response: " + ak[0] + " (" + ak[1] + " of " + M.ack.base + ")", "Self-reported rough times. Useful for direction, not an SLA measurement.");
  if (M.followN) add("Mid", "📞", (M.followBands[0][1]) + " of " + M.followN + " sorted it on first contact; " + (M.followBands[2][1] + M.followBands[3][1]) + " had to chase 3 or more times",
    (function () { const c = M.contacts.filter(function (x) { return x[1] >= 2 && x[0].indexOf("Nobody") < 0; }).sort(function (a, b) { return a[3] - b[3]; })[0]; return c ? "Lowest full resolution: " + c[0] + " (" + P_(c[3]) + " of " + c[1] + ")." : ""; })());
  const dw = top_(M.delightWhat);
  if (dw) add("Mid", "💛", "Most valued help: “" + dw[0] + "” (" + dw[1] + " of " + M.delightWhat.base + ")", "Worth preserving. Check the stories in Voice of the traveller for why it mattered.");
  const xb = top_(M.extrasBought, ["None", "Tried to buy, but couldn't"]);
  if (xb) add("Mid", "🛍️", "Most bought extra after booking: " + xb[0] + " (" + xb[1] + " of " + M.extrasBought.base + ")", "Actual purchases. Kept apart from the bonus-round wish list.");

  // bonus round: ideas, analysed separately and never presented as demand
  const bq = " (bonus round, " + (M.bonus.yes + M.bonus.v1) + " people)";
  if (M.features.length && M.features[0].score > 0) {
    const f = M.features;
    add("High", "🧪", "Most appealing idea: " + f[0].f + bq, "Menu-preference score " + Math.round(f[0].idx) + "/100. Appeal within the menu shown, not validated demand. Next: " + f[1].f + ".");
  }
  const delegate = M.ai.rows.filter(function (x) { return x[0].indexOf("None") !== 0; });
  if (delegate.length) {
    const hi = delegate[0], lo = delegate[delegate.length - 1];
    add("High", "🤖", "AI comfort: " + P_(hi[2]) + " comfortable with “" + hi[0].toLowerCase() + "”, " + P_(lo[2]) + " with “" + lo[0].toLowerCase() + "”" + bq,
      P_(M.aiNone) + " want to approve everything. A comfort level, not permission to act.");
  }
  if (M.wtp.base) add("High", "💎", P_(M.wtpAny) + " reacted positively to a paid concierge idea" + bq, "A hypothetical reaction, not a purchase. Check payer and approver before reading it as revenue.");
  const val = M.painFeature.filter(function (x) { return x[4].indexOf("Both line up") >= 0; });
  const hid = M.painFeature.filter(function (x) { return x[4].indexOf("low idea appeal") >= 0; });
  if (val.length) add("High", "✅", "Reported problem and idea appeal line up: " + val.slice(0, 3).map(function (x) { return x[2]; }).filter(function (v, i, a) { return a.indexOf(v) === i; }).join("; "), "Strong candidates to explore in interviews. Appeal is from the bonus round, so test before building.");
  if (hid.length) add("High", "🕳️", "Reported problems with low idea appeal: " + hid.slice(0, 2).map(function (x) { return x[0].replace(/\s+\(.*\)$/, ""); }).join("; "), "People hit these but didn't pick the matching idea. Solve them quietly in service.");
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
  const tabs = [T.overview, T.dropoff, T.pain, T.after, T.prefs, T.strategy, T.insights, T.quality];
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
  r = block_(sh, r, { title: "Traveller types", note: "Persona assigned from who they travelled with and why: a working hypothesis, not a validated segment. Median party size " + (M.party.median || "–") + " (v1 started at a default of 2).", base: M.n, baseLabel: "completed responses", head: ["Persona", "People", "Share"],
    rows: M.persona, fmt: ["text", "int", "pct"], bar: { col: 2 }, chart: { type: "PIE", values: [1] } });
  r = block_(sh, r, { title: "Main reason for the trip", head: ["Purpose", "People", "Share"], rows: D3(M.purpose), base: M.purpose.base, fmt: ["text", "int", "pct"], bar: { col: 2 }, chart: { type: "BAR", values: [1] } });
  r = block_(sh, r, { title: "Who they travelled with", note: "Multi-select, so shares add up to more than 100%. Colleagues don't automatically mean a work trip.", head: ["Companions", "People", "Share"], rows: D3(M.companions), base: M.companions.base, fmt: ["text", "int", "pct"], bar: { col: 2 }, chart: { type: "BAR", values: [1] } });
  r = block_(sh, r, { title: "Trips abroad in a typical year", note: "Optional. One trip doesn't make someone a first-time traveller.", head: ["Trips", "People", "Share"], rows: D3(M.tripCount), base: M.tripCount.base, fmt: ["text", "int", "pct"], bar: { col: 2 }, chart: { type: "COLUMN", values: [1] } });
  r = block_(sh, r, { title: "Total trip spend, whole party", note: "Optional. Unknown or declined is shown as its own answer, never as low spend.", head: ["Spend", "People", "Share"], rows: D3(M.spend), base: M.spend.base, fmt: ["text", "int", "pct"], bar: { col: 2 }, chart: { type: "BAR", values: [1] } });
  r = block_(sh, r, { title: "Top destinations", head: ["Country", "People", "Share"], rows: D3(M.dest).filter(function (x) { return x[1] > 0; }).slice(0, 12), base: M.dest.base, fmt: ["text", "int", "pct"], bar: { col: 2 }, chart: { type: "BAR", values: [1] } });
  r = block_(sh, r, { title: "How the trip was arranged", head: ["Arranged via", "People", "Share"], rows: D3(M.arranged), base: M.arranged.base, fmt: ["text", "int", "pct"], bar: { col: 2 }, chart: { type: "BAR", values: [1] } });
  r = block_(sh, r, { title: "Travel companies used", note: "Holiday Tribe is listed so its evidence can be separated from other providers.", head: ["Company", "People", "Share"], rows: D3(M.agency).filter(function (x) { return x[1] > 0; }), base: M.agency.base, fmt: ["text", "int", "pct"], bar: { col: 2 } });
  r = block_(sh, r, { title: "Planning role and who paid", note: "Planning a trip isn't the same as approving it, and the payer isn't always the approver (see 🧳 After & corporate).", head: ["Answer", "People", "Share"], rows: D3(M.role).concat([["", "", ""]]).concat(D3(M.payer)), fmt: ["text", "int", "pct"] });
  r = block_(sh, r, { title: "Completion by source", note: "Add ?utm_source=whatsapp (or linkedin, instagram…) to the link you share to fill this in.", head: ["Source", "Started", "Completed", "Completion"], rows: M.bySource, fmt: ["text", "int", "int", "pct"], bar: { col: 3, color: B.lagoon } });
  r = block_(sh, r, { title: "Completion by device", head: ["Device", "Started", "Completed", "Completion"], rows: M.byDevice, fmt: ["text", "int", "int", "pct"], bar: { col: 3, color: B.lagoon } });
  r = block_(sh, r, { title: "Completion by trip purpose", note: "Who drops off? Based on what people answered before leaving.", head: ["Purpose", "Started", "Completed", "Completion"], rows: M.dropByPurpose, fmt: ["text", "int", "int", "pct"], bar: { col: 3, color: B.lagoon } });
  sh.setFrozenRows(4);
}

function renderPain_(ss, M) {
  const sh = sheet_(ss, T.pain);
  resetSheet_(sh);
  layout_(sh, [20, 280, 90, 90, 90, 90, 90, 90, 90, 20]);
  stamp_(sh, M);
  pageHead_(sh, "🔍 Preparation, incidents and recovery", "What actually happened between booking and coming home: gaps, booking changes, the main incident, what it cost, and how it was fixed. Completed responses: " + M.n + ".");
  nav_(sh, ss, 4);
  let r = 6;
  // preparation
  r = block_(sh, r, { title: "Before the trip: what was missing, unclear or late", note: P_(M.preNone) + " said nothing was missing. Multi-select, so shares can add up to more than 100%.",
    head: ["Gap", "People", "Share"], rows: D3(M.preIssue).filter(function (x) { return x[0] !== "None" && x[0] !== "Can't recall"; }), base: M.preIssue.base, fmt: ["text", "int", "pct"], bar: { col: 2, color: B.coral }, chart: { type: "BAR", values: [1], colors: [B.coral] } });
  r = block_(sh, r, { title: "How much it affected their preparation", note: "Average " + (M.preImpact.avg ? M.preImpact.avg.toFixed(1) : "–") + " out of 5. Only people who had a gap were asked.",
    head: ["Impact", "People", "Share"], rows: M.preImpact.rows, base: M.preImpact.n, fmt: ["text", "int", "pct"], bar: { col: 2, color: B.coral }, chart: { type: "COLUMN", values: [1], colors: [B.coral] } });
  r = block_(sh, r, { title: "What they arranged themselves, and what was a hassle", note: "Arranging something isn't a pain on its own. Hassle share = of people who arranged it and named a biggest hassle, how many picked this one.",
    head: ["Item", "Arranged", "Share", "Biggest hassle"], rows: M.preSorted, base: M.preSortedBase, fmt: ["text", "int", "pct", "pct"], bar: { col: 3, color: B.coral }, chart: { type: "BAR", values: [2, 3], legend: true, title: "Arranged vs biggest hassle" } });
  // booking changes
  r = block_(sh, r, { title: "Changes asked for after the booking was confirmed", note: M.amendedN + " people asked for at least one change.",
    head: ["Change", "People", "Share"], rows: D3(M.amend), base: M.amend.base, fmt: ["text", "int", "pct"], bar: { col: 2, color: B.blue }, chart: { type: "BAR", values: [1] } });
  r = block_(sh, r, { title: "How the change went", head: ["Outcome", "People", "Share"], rows: D3(M.amendOutcome), base: M.amendOutcome.base, baseLabel: "who asked for a change", fmt: ["text", "int", "pct"], bar: { col: 2 }, chart: { type: "PIE", values: [1] } });
  r = block_(sh, r, { title: "Who had to approve the change (work and mixed trips)", head: ["Approver", "People", "Share"], rows: D3(M.amendApprover), base: M.amendApprover.base, baseLabel: "work or mixed trips that asked for a change", fmt: ["text", "int", "pct"], bar: { col: 2 } });
  // incidents
  r = block_(sh, r, { title: "During the trip: every problem reported", note: P_(M.tripNone) + " had no inconvenience or couldn't recall one. 'Main' = how many said this was the one that affected them most; severity, fixes and follow-ups are read from those people only. Opportunity = share × severity.",
    head: ["Problem", "People", "Share", "Main for", "Severity /5", "Fully fixed", "Avg follow-ups", "Opportunity"], rows: M.tripIssue, base: M.tripIssueBase,
    fmt: ["text", "int", "pct", "int", "dec1", "pct", "dec1", "int"], bar: { col: 7, max: 100, color: B.coral }, chart: { type: "BAR", values: [7], colors: [B.coral], title: "Opportunity score" }, chartCol: 12 });
  r = block_(sh, r, { title: "The main incident", note: "Share of reported main incidents in this sample. It does not measure how often each problem happens in the market.",
    head: ["Main incident", "People", "Share"], rows: M.worst.rows, base: M.worst.base, baseLabel: "who had at least one problem", fmt: ["text", "int", "pct"], bar: { col: 2, color: B.coral }, chart: { type: "PIE", values: [1] } });
  r = block_(sh, r, { title: "What it cost them", head: ["Cost", "People", "Share"], rows: D3(M.tripHit), base: M.tripHit.base, baseLabel: "who had a problem", fmt: ["text", "int", "pct"], bar: { col: 2, color: B.coral }, chart: { type: "BAR", values: [1], colors: [B.coral] } });
  r = block_(sh, r, { title: "Time lost (rough band)", note: "Self-reported. Bands are not averaged into exact hours.", head: ["Time lost", "People", "Share"], rows: D3(M.tripTime), base: M.tripTime.base, baseLabel: "who lost time", fmt: ["text", "int", "pct"], bar: { col: 2, color: B.coral } });
  r = block_(sh, r, { title: "Extra cost (rough band, whole group)", note: "Self-reported. Not converted or averaged.", head: ["Extra cost", "People", "Share"], rows: D3(M.tripMoney), base: M.tripMoney.base, baseLabel: "who lost money", fmt: ["text", "int", "pct"], bar: { col: 2, color: B.coral } });
  r = block_(sh, r, { title: "How much it affected the trip", note: "Average " + (M.tripSev.avg ? M.tripSev.avg.toFixed(1) : "–") + " out of 5. A feeling of severity, not a measured cost.", head: ["Severity", "People", "Share"], rows: M.tripSev.rows, base: M.tripSev.n, fmt: ["text", "int", "pct"], bar: { col: 2, color: B.coral }, chart: { type: "COLUMN", values: [1], colors: [B.coral] } });
  // recovery
  r = block_(sh, r, { title: "Who they contacted, and did it work?", note: "Not seeking help isn't automatically a support failure. Fully fixed and follow-ups are per contact.",
    head: ["Contacted", "People", "Share", "Fully fixed", "Avg follow-ups"], rows: M.contacts.filter(function (x) { return x[1] > 0; }), base: M.contactBase, baseLabel: "who had a problem and answered", fmt: ["text", "int", "pct", "pct", "dec1"], bar: { col: 3, color: B.lagoon }, chart: { type: "BAR", values: [3], colors: [B.lagoon], title: "Fully fixed, by who they contacted" } });
  r = block_(sh, r, { title: "Time to a first response", note: "Self-reported rough times. Direction only, not an SLA measurement.", head: ["First response", "People", "Share"], rows: D3(M.ack), base: M.ack.base, baseLabel: "who reached someone", fmt: ["text", "int", "pct"], bar: { col: 2, color: B.lagoon }, chart: { type: "BAR", values: [1], colors: [B.lagoon] } });
  r = block_(sh, r, { title: "Follow-ups after first contact", note: "Zero and can't recall are kept apart. Not shown to people who sorted it themselves.", head: ["Follow-ups", "People", "Share"], rows: M.followBands, base: M.followN, baseLabel: "who reached someone", fmt: ["text", "int", "pct"], bar: { col: 2, color: B.lagoon }, chart: { type: "COLUMN", values: [1], colors: [B.lagoon] } });
  r = block_(sh, r, { title: "Did it get resolved?", head: ["Outcome", "People", "Share"], rows: D3(M.resolved), base: M.resolved.base, baseLabel: "who had a problem", fmt: ["text", "int", "pct"], bar: { col: 2, color: B.lagoon }, chart: { type: "PIE", values: [1], colors: [B.lagoon, B.sun, B.coral, B.ink, "#9AA3D9", B.muted] } });
  r = block_(sh, r, { title: "Time until it was actually sorted", head: ["Time to fix", "People", "Share"], rows: D3(M.fixTime), base: M.fixTime.base, baseLabel: "whose problem was fully or partly resolved", fmt: ["text", "int", "pct"], bar: { col: 2, color: B.lagoon } });
  r = block_(sh, r, { title: "Needed documents or help but couldn't get online", head: ["Answer", "People", "Share"], rows: D3(M.offline), base: M.offline.base, fmt: ["text", "int", "pct"], bar: { col: 2 } });
  r = block_(sh, r, { title: "What they did when offline", head: ["Workaround", "People", "Share"], rows: D3(M.offlineWhat), base: M.offlineWhat.base, baseLabel: "who were stuck offline", fmt: ["text", "int", "pct"], bar: { col: 2 } });
  // helpful service
  r = block_(sh, r, { title: "Who made them feel looked after", head: ["Who", "People", "Share"], rows: D3(M.delightWho), base: M.delightWho.base, fmt: ["text", "int", "pct"], bar: { col: 2, color: B.sun }, chart: { type: "BAR", values: [1], colors: [B.sun] } });
  r = block_(sh, r, { title: "What they did that helped", note: "Their own words are in 💡 Insights → Voice of the traveller.", head: ["Action", "People", "Share"], rows: D3(M.delightWhat), base: M.delightWhat.base, fmt: ["text", "int", "pct"], bar: { col: 2, color: B.sun }, chart: { type: "BAR", values: [1], colors: [B.sun] } });
  sh.setFrozenRows(4);
}

function renderAfter_(ss, M) {
  const sh = sheet_(ss, T.after);
  resetSheet_(sh);
  layout_(sh, [20, 280, 90, 90, 90, 90, 90, 90, 90, 20]);
  stamp_(sh, M);
  pageHead_(sh, "🧳 After the trip, and corporate context", "Real behaviour after the trip (extras bought, recommendations, repeat bookings, reviews) and who pays versus who approves on work trips.");
  nav_(sh, ss, 4);
  let r = 6;
  r = block_(sh, r, { title: "Extras they actually bought, or tried to", note: "Actual purchases on this trip. The bonus-round wish list is kept separately in 🧭 Preferences.",
    head: ["Extra", "People", "Share"], rows: D3(M.extrasBought), base: M.extrasBought.base, fmt: ["text", "int", "pct"], bar: { col: 2, color: B.sun }, chart: { type: "BAR", values: [1], colors: [B.sun] } });
  r = block_(sh, r, { title: "Who decided on and paid for those extras", head: ["Who", "People", "Share"], rows: D3(M.extrasWho), base: M.extrasWho.base, baseLabel: "who bought an extra", fmt: ["text", "int", "pct"], bar: { col: 2, color: B.sun } });
  r = block_(sh, r, { title: "Since the trip: recommend, rebook, review", note: "Past actions only. Recommending once isn't a referral rate, and rebooking isn't a retention rate.",
    head: ["Action", "People", "Share"], rows: D3(M.after), base: M.after.base, fmt: ["text", "int", "pct"], bar: { col: 2, color: B.lagoon }, chart: { type: "BAR", values: [1], colors: [B.lagoon] } });
  r = block_(sh, r, { title: "Group coordination problems on this trip", note: "Only people who travelled with others.",
    head: ["Problem", "People", "Share"], rows: D3(M.group), base: M.group.base, baseLabel: "who travelled with others and answered", fmt: ["text", "int", "pct"], bar: { col: 2, color: B.coral }, chart: { type: "BAR", values: [1], colors: [B.coral] } });
  r = block_(sh, r, { title: "Trip segments", note: "From the main reason for the trip. Keep business and leisure findings apart; read with care below 10 per segment.",
    head: ["Segment", "People"], rows: M.segmentN, fmt: ["text", "int"], bar: { col: 1, max: Math.max(1, M.n) } });
  r = block_(sh, r, { title: "Work and mixed trips: who had to approve bookings or extra costs", note: "Asked when the trip was for work or mixed, or the employer paid.",
    head: ["Approver", "People", "Share"], rows: D3(M.approver), base: M.approver.base, baseLabel: "work or employer-paid trips", fmt: ["text", "int", "pct"], bar: { col: 2 }, chart: { type: "PIE", values: [1] } });
  r = block_(sh, r, { title: "Who paid vs who approved", note: "Counts of people. The payer and the approver are often different.",
    head: ["Who paid", "People"].concat(M.payerApprover.cols), rows: M.payerApprover.rows, fmt: ["text", "int"].concat(M.payerApprover.cols.map(function () { return "int"; })), heat: [2, 1 + M.payerApprover.cols.length] });
  r = block_(sh, r, { title: "Interview recruitment", note: "Opt-in is for research only: not product demand, and not consent to marketing or recording. Two preferred times are not a booked interview. Contact details stay in the Responses tab.",
    head: ["Stage", "People"], rows: M.recruit, fmt: ["text", "int"] });
  sh.setFrozenRows(4);
}

function renderQuality_(ss, M) {
  const sh = sheet_(ss, T.quality);
  resetSheet_(sh);
  layout_(sh, [20, 340, 170, 520, 20]);
  stamp_(sh, M);
  pageHead_(sh, "✅ Research quality", "How much to trust the numbers: what's in the sample, what's missing, and what was never collected. Missing, skipped, no issue and can't recall are always kept apart.");
  nav_(sh, ss, 4);
  let r = 6;
  r = block_(sh, r, { title: "Evidence checks", note: "n of N means n people out of the N who were asked.", head: ["Check", "Value", "What it means"], rows: M.quality, fmt: ["text", "text", "text"] });
  sh.getRange(9, 3, M.quality.length, 1).setHorizontalAlignment("left"); // header is row 8, data from row 9
  sh.getRange(9, 4, M.quality.length, 1).setWrap(true).setFontColor(B.muted);
  r = block_(sh, r, { title: "Questions added in the revised questionnaire (v2)", note: "v1 records were never asked these. They show as not collected, not as zero.",
    head: ["Question", "People who answered", ""], rows: M.notCollected.map(function (x) { return [x[0], x[1], ""]; }), fmt: ["text", "text", "text"] });
  r = block_(sh, r, { title: "How to read this dashboard", head: ["Rule", "", ""], rows: [
    ["Every share is n ÷ N, and N is stated under each table title.", "", ""],
    ["Multi-select questions can add up to more than 100%.", "", ""],
    ["Bonus-round answers (🧭 Preferences, 🚀 Strategy) show appeal within a menu of ideas. They are not demand, adoption or willingness to pay.", "", ""],
    ["The main-incident share describes this sample's reported main incidents, not market-wide incidence.", "", ""],
    ["Time, cost and response bands are self-reported. Don't average them into exact numbers or SLA rates.", "", ""],
    ["Personas are hypotheses to test, not validated segments. Use counts for small groups.", "", ""],
    ["Test records (?test=1 links) and demo data are never counted. Quotes link to their session id for checking.", "", ""]
  ], fmt: ["text", "text", "text"] });
  sh.setFrozenRows(4);
}

function renderPrefs_(ss, M) {
  const sh = sheet_(ss, T.prefs);
  resetSheet_(sh);
  layout_(sh, [20, 260, 90, 90, 260, 90, 120, 20]);
  stamp_(sh, M);
  pageHead_(sh, "🧭 Bonus round: preferences", "Optional concept test. " + M.bonus.yes + " of " + M.bonus.offered + " v2 respondents opted in, plus " + M.bonus.v1 + " v1 respondents who all saw these. Ideas, not experiences: analyse apart from what happened.");
  nav_(sh, ss, 4);
  let r = 6;
  r = block_(sh, r, { title: "This or that", note: "General preferences. They don't show a post-booking need, and several pairs aren't true opposites.", head: ["Option A", "A", "B", "Option B", "Answers"],
    rows: M.tot, fmt: ["text", "pct", "pct", "text", "int"], bar: { col: 1 }, chart: { type: "BAR", values: [1, 2], stacked: true, legend: true, title: "A vs B" } });
  r = block_(sh, r, { title: "Longest layover they'd take to save money", note: "Median " + (M.layover.median !== null ? M.layover.median + "h" : "–") + ". v2 counts it only once the slider is moved; v1 may include untouched defaults of 3h.",
    head: ["Layover", "People", "Share"], rows: M.layover.buckets, base: M.layover.n, fmt: ["text", "int", "pct"], bar: { col: 2 }, chart: { type: "COLUMN", values: [1] } });
  r = block_(sh, r, { title: "Extras that would appeal on a future trip", note: "A wish list. What they actually bought is in 🧳 After & corporate.", head: ["Add-on", "People", "Share"], rows: D3(M.addons), base: M.addons.base, fmt: ["text", "int", "pct"], bar: { col: 2, color: B.sun }, chart: { type: "BAR", values: [1], colors: [B.sun] } });
  r = block_(sh, r, { title: "When an offer feels helpful, not pushy", head: ["Timing", "People", "Share"], rows: D3(M.upsell), base: M.upsell.base, fmt: ["text", "int", "pct"], bar: { col: 2, color: B.sun }, chart: { type: "BAR", values: [1], colors: [B.sun] } });
  r = block_(sh, r, { title: "Where trip updates should reach them", note: "Up to 2 picks each.", head: ["Channel", "People", "Share"], rows: D3(M.channel), base: M.channel.base, fmt: ["text", "int", "pct"], bar: { col: 2 }, chart: { type: "BAR", values: [1] } });
  r = block_(sh, r, { title: "How they'd want help if something went wrong", note: "For the help they actually used, see 🔍 Preparation, incidents and recovery.", head: ["Support", "People", "Share"], rows: D3(M.support), base: M.support.base, fmt: ["text", "int", "pct"], bar: { col: 2 }, chart: { type: "PIE", values: [1] } });
  sh.setFrozenRows(4);
}

function renderStrategy_(ss, M) {
  const sh = sheet_(ss, T.strategy);
  resetSheet_(sh);
  layout_(sh, [20, 260, 80, 100, 100, 100, 100, 100, 100, 100, 20]);
  stamp_(sh, M);
  pageHead_(sh, "🚀 Bonus round: ideas", "Optional concept test: appeal of app ideas, comfort with AI, and reactions to a paid concierge. Appeal within the menu shown, not adoption, demand or revenue. Test with real behaviour before building.");
  nav_(sh, ss, 4);
  let r = 6;
  r = block_(sh, r, { title: "Idea appeal (menu-preference score)", note: "Score = 3 points for a #1 pick, 2 for #2, 1 for #3, scaled to 100. Respondents could pick fewer than 3, None or Not sure.",
    head: ["Idea", "Score /100", "In picks", "Ranked #1"], rows: M.features.map(function (x) { return [x.f, Math.round(x.idx), x.top3, x.first]; }), base: M.featureBase, baseLabel: "who answered the ranking",
    fmt: ["text", "int", "pct", "pct"], bar: { col: 1, max: 100 }, chart: { type: "BAR", values: [1], title: "Menu-preference score" }, chartCol: 12 });
  r = block_(sh, r, { title: "Idea appeal by traveller type", note: "Share of each persona picking the idea. Personas are hypotheses; use counts below 10.",
    head: ["Persona", "People"].concat(M.featureByPersona.cols), rows: M.featureByPersona.rows,
    fmt: ["text", "int"].concat(M.featureByPersona.cols.map(function () { return "pct"; })), heat: [2, 1 + M.featureByPersona.cols.length] });
  r = block_(sh, r, { title: "AI comfort: jobs they'd be comfortable letting AI do without asking", note: P_(M.aiNone) + " want to approve everything. A comfort level, not permission to act.",
    head: ["Task", "People", "Share"], rows: D3(M.ai), base: M.ai.base, fmt: ["text", "int", "pct"], bar: { col: 2, color: "#8A3FFC" }, chart: { type: "BAR", values: [1], colors: ["#8A3FFC"] }, chartCol: 12 });
  r = block_(sh, r, { title: "AI autonomy by traveller type", note: "Tasks delegated = average number of jobs handed to AI.",
    head: ["Persona", "People", "Tasks delegated", "“AI acts, then tells me”", "Approve everything", "Top cancellation choice"], rows: M.aiByPersona,
    fmt: ["text", "int", "dec1", "pct", "pct", "text"], heat: [3, 4] });
  r = block_(sh, r, { title: "Midnight cancellation scenario: what they'd want an app to do", note: "Multi-select in v2 (choices can go together). Share of each persona.", head: ["Persona", "People"].concat(M.disruptionByPersona.cols), rows: M.disruptionByPersona.rows,
    fmt: ["text", "int"].concat(M.disruptionByPersona.cols.map(function () { return "pct"; })), heat: [2, 1 + M.disruptionByPersona.cols.length] });
  r = block_(sh, r, { title: "Reaction to a paid concierge idea, by trip spend", note: "Overall " + P_(M.wtpAny) + " picked a paid option. Hypothetical, so not a purchase; Not sure and Not my decision are not counted as yes.",
    head: ["Spend", "People"].concat(M.wtpBySpend.cols).concat(["Would pay"]), rows: M.wtpBySpend.rows,
    fmt: ["text", "int"].concat(M.wtpBySpend.cols.map(function () { return "pct"; })).concat(["pct"]), heat: [2, 2 + M.wtpBySpend.cols.length] });
  r = block_(sh, r, { title: "Upsell potential by traveller type", head: ["Persona", "People", "Add-ons each", "Top add-on", "Best timing", "Never sell to me"], rows: M.upsellByPersona,
    fmt: ["text", "int", "dec1", "text", "text", "pct"], heat: [2, 2] });
  r = block_(sh, r, { title: "Human agent vs app", note: "Share choosing “A human travel agent” in the this-or-that, by how they booked.",
    head: ["Arranged via", "People", "Prefer a human"], rows: M.humanByArranged.concat([["", "", ""]]).concat(M.humanByPersona), fmt: ["text", "int", "pct"], bar: { col: 2, color: B.coral } });
  r = block_(sh, r, { title: "Reported problems vs idea appeal", note: "Problem = share who reported it (what happened). Appeal = share picking the matching idea in the bonus round. Use it to choose what to explore in interviews, not as proof of demand.",
    head: ["Problem", "Reported", "Matching idea", "Idea appeal", "Signal"], rows: M.painFeature, fmt: ["text", "pct", "text", "pct", "text"], heat: [1, 1] });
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
  layout_(sh, [20, 90, 50, 380, 560, 170, 240, 60]);
  stamp_(sh, M);
  pageHead_(sh, "💡 Insights", "Written automatically from the data on every refresh. Entry = who and how many. Mid = what actually happened. High = bonus-round ideas, to explore in interviews, not proof of demand.");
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
  const q = M.quotes.slice(0, 60).map(function (x) { return [x[0], "💬", x[1] + ", " + x[2], x[4], x[3], x[5], "v" + x[6]]; });
  r = block_(sh, r, { title: "Voice of the traveller", note: "Only words people typed themselves (prompts are never inserted). Each story links to its session id in Responses so you can check the full answer.",
    head: ["When", "", "Who and context", "In their words", "Their rating", "Session id", "Version"], rows: q, fmt: ["time", "text", "text", "text", "text", "text", "text"] });
  if (q.length) sh.getRange(r - q.length - 1, 2, q.length, 7).setWrap(true).setVerticalAlignment("top");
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
    if (["Through a travel company", "Through a local travel agent", "A combination", "Employer or company travel desk"].indexOf(a.arranged) >= 0 && rnd() < 0.85)
      a.agency = some(O("agency").slice(0, 15), 1, [4, 5, 3, 2, 2, 2, 1, 1, 1, 3, 2, 1, 2, 2, 0.5]);
    a.role = pick(O("role"), [5, 2, 1, biz ? 1 : 0.2]);
    a.payer = biz ? pick(O("payer"), [1, 4, 2, 0.2, 0.3]) : pick(O("payer"), [8, 0, 0, 0.2, 0.5]);
    const corp = biz || a.payer.indexOf("employer") >= 0 || a.payer.indexOf("Shared between employer") === 0;
    if (corp) a.approver = pick(O("approver"), [2, 3, 3, 1, 1, 0.5]);
    if (rnd() < 0.85) a.spend = pick(O("spend"), [0.5, 2, 3, 3, 2, 0.5, biz ? 1 : 0, 1]);
    a.pre_issue = rnd() < 0.25 ? ["None"] : some(O("pre_issue").slice(0, 10), 1 + Math.floor(rnd() * 2.2), [4, 2, 3, 3, 2, 1, 2.5, 2, 1.5, 1]);
    if (a.pre_issue[0] !== "None") a.pre_impact = (1 + Math.floor(rnd() * 4.5)) + " - " + O("pre_impact")[0];
    if (a.pre_impact) { const v = parseInt(a.pre_impact, 10); a.pre_impact = v + " - " + O("pre_impact")[v - 1]; }
    a.pre_sorted = some(O("pre_sorted").slice(0, 11), 2 + Math.floor(rnd() * 3), [6, 5, 3, 3, 3, biz ? 3 : 1, 1, 1.5, 2, 0.5, 2]);
    if (a.pre_sorted.length >= 2) a.pre_pain = rnd() < 0.15 ? "Honestly, none were a hassle" : pick(a.pre_sorted);
    if (a.pre_pain && rnd() < 0.25) a.pre_pain_story = pick(["The forex card took three visits to load because the bank needed extra documents.", "Nobody could tell us which eSIM worked in both countries, so we bought two."]);
    a.amend = rnd() < 0.55 ? ["No, nothing changed"] : some(O("amend").slice(0, 6), 1 + Math.floor(rnd() * 1.5), [5, 3, 2, 2, 1, 1]);
    if (a.amend[0] !== "No, nothing changed") {
      a.amend_outcome = pick(O("amend_outcome"), [3, 3, 2, 1, 0.5, 0.3]);
      if (corp) a.amend_approver = pick(O("amend_approver"), [1, 3, 3, 1, 0.5]);
      if (rnd() < 0.3) a.amend_outcome_story = pick(["We moved the flight by a day and had to chase the agent four times before the new ticket came.", "Changing the hotel dates needed my manager's approval, which took two days."]);
    }
    a.trip_issue = rnd() < 0.22 ? ["No inconvenience at all"] : some(O("trip_issue").slice(0, 11), 1 + Math.floor(rnd() * 2.3), [6, 2, 3, 2.5, 2, 1.5, 1, 0.5, alone ? 0 : 2, alone ? 0 : 2, 2]);
    const issue = a.trip_issue[0] !== "No inconvenience at all";
    if (issue) {
      if (a.trip_issue.length >= 2) a.trip_worst = pick(a.trip_issue);
      const main = a.trip_worst || a.trip_issue[0];
      a.trip_hit = some(O("trip_hit"), 1 + Math.floor(rnd() * 2.5), [5, 3, 3, 2, 3]);
      if (a.trip_hit.indexOf("Time") >= 0) a.trip_time = pick(O("trip_time"), [2, 3, 3, 2, 1, 0.5]);
      if (a.trip_hit.indexOf("Money") >= 0) a.trip_money = pick(O("trip_money"), [3, 3, 2, 1, 0.5]);
      const sev = main === "Flight delay or cancellation" || main === "Lost or delayed baggage" ? 3 + Math.floor(rnd() * 2.6) : 1 + Math.floor(rnd() * 3.5);
      a.trip_sev = Math.min(5, sev) + " - " + O("trip_sev")[Math.min(5, sev) - 1];
      a.trip_contact = rnd() < 0.15 ? ["Nobody, I sorted it myself"] : rnd() < 0.05 ? ["I didn't try to get help"] : some(O("trip_contact").slice(0, 7), 1 + Math.floor(rnd() * 2), [4, 2, 3, 3, 2, biz ? 2 : 0, 1]);
      const reached = a.trip_contact[0] !== "Nobody, I sorted it myself" && a.trip_contact[0] !== "I didn't try to get help";
      if (reached) {
        a.trip_ack = pick(O("trip_ack"), [3, 3, 2, 1, 1, 0.5, 0.3]);
        a.trip_followups = rnd() < 0.1 ? "Can't recall" : Math.floor(rnd() * (a.trip_contact.indexOf("Booking app support") >= 0 ? 7 : 4));
      }
      a.trip_resolved = a.trip_contact.indexOf("Booking app support") >= 0 ? pick(O("trip_resolved"), [1, 2, 2, 2]) : pick(O("trip_resolved"), [4, 2, 1, 0.5]);
      if (a.trip_resolved === "Yes, fully" || a.trip_resolved === "Partly") a.trip_fix_time = pick(O("trip_fix_time"), [3, 4, 2, 1, 0.5]);
      if (rnd() < 0.35) a.trip_sev_story = pick(["We lost about 6 hours because the rebooking only happened at the counter.", "It cost us roughly ₹18,000 extra when the connection was missed and nobody helped.", "We waited three hours with no update; the app still said on time. In the end we rebooked ourselves."]);
    }
    a.offline = pick(O("offline"), [1, 6, 1]);
    if (a.offline === "Yes") a.offline_what = some(O("offline_what").slice(0, 6), 1, [4, 2, 3, 2, 2, 1]);
    a.delight_who = pick(O("delight_who").slice(0, 7).concat(["Nobody stood out"]), [2, 4, 3, 1, 1, 1.5, biz ? 1 : 0.2, 1.5]);
    if (a.delight_who !== "Nobody stood out") {
      a.delight_what = some(O("delight_what").slice(0, 8), 1 + Math.floor(rnd() * 2), [4, 3, 2, 2, 2.5, family ? 1 : 2, 1.5, 0.5]);
      if (rnd() < 0.3) a.delight_what_story = pick(["Without me asking, they moved us to a later checkout because our flight was at night.", "They went out of their way to arrange a birthday cake in the room.", "The driver waited 2 hours for our delayed flight without charging extra."]);
    }
    if (!alone) a.group_friction = rnd() < 0.15 ? ["Nothing, we're in sync"] : some(O("group_friction").slice(0, 5), 1 + Math.floor(rnd() * 2), [4, 3, 2, 2, 2]);
    a.extras_bought = rnd() < 0.3 ? ["None"] : some(O("extras_bought").slice(0, 9), 1 + Math.floor(rnd() * 2), [5, 2, 2, 4, a.companions.indexOf("Partner or spouse") >= 0 ? 2 : 0.3, 3, 2, 3, 0.5]);
    if (a.extras_bought.some(function (x) { return x !== "None" && x !== "Tried to buy, but couldn't"; })) a.extras_who = pick(O("extras_who"), [5, 2, biz ? 3 : 0.2, 1]);
    a.after_actions = a.arranged === "I booked it myself" && rnd() < 0.6 ? ["Not applicable, I booked it myself"] : rnd() < 0.3 ? ["None of these"] : some(O("after_actions").slice(0, 4), 1 + Math.floor(rnd() * 1.6), [4, 2, 2, 1.5]);
    a.bonus_optin = rnd() < 0.7 ? "Yes, show me" : "Skip to the end";
    if (a.bonus_optin === "Yes, show me") {
      a.tot_1 = rnd() < (biz ? 0.85 : 0.45) ? "Direct flight, higher fare" : "Cheaper fare, longer layover";
      a.tot_2 = rnd() < (alone ? 0.3 : 0.55) ? "Five-star polish" : "Verified real photos and spotless hygiene";
      a.tot_3 = rnd() < (family ? 0.7 : 0.3) ? "A human travel agent" : "An app that handles everything";
      a.tot_4 = rnd() < (family ? 0.8 : 0.5) ? "One base for the whole trip" : "Several stays, keep moving";
      a.tot_5 = rnd() < (biz ? 0.6 : 0.35) ? "Every hour planned" : "Room to wander";
      a.tot_6 = rnd() < 0.3 ? "AI acts, then tells me" : "Ask me before every action";
      a.layover = biz ? Math.floor(rnd() * 3) : (alone ? 3 + Math.floor(rnd() * 8) : Math.floor(rnd() * 6));
      a.addons = rnd() < 0.1 ? ["None, thanks"] : some(O("addons").slice(0, 10), 1 + Math.floor(rnd() * 3), [5, 4, 3, a.companions.indexOf("Partner or spouse") >= 0 ? 4 : 0.5, a.companions.indexOf("Partner or spouse") >= 0 ? 3 : 0.3, biz ? 3 : 0.2, 2, 2, 1, 2]);
      a.upsell_timing = pick(O("upsell_timing"), [1, 4, 1, 2, 4, 1]);
      a.features_top3 = rnd() < 0.08 ? [pick(["None of these appeal", "Not sure"])] : some(O("features_top3").slice(0, 13), 1 + Math.floor(rnd() * 3), [4, 6, 3, 3, 2, 1.5, 2, alone ? 0.3 : 2.5, alone ? 0.3 : 2.5, alone ? 0.2 : 1.5, 2, biz ? 4 : 2.5, 2]);
      a.disruption_mode = some(O("disruption_mode"), 1 + Math.floor(rnd() * 1.5), [1.5, 5, 2.5, biz ? 3 : 1.5]);
      a.ai_tasks = rnd() < 0.15 ? ["None, I want to approve everything"] : some(O("ai_tasks").slice(0, 9), 1 + Math.floor(rnd() * 3), [8, 5, 4, 2, 2, 3, 2, 1, 0.5]);
      a.support_pref = pick(O("support_pref"), [1, 2, 1.5, 3, 4]);
      a.channel = some(O("channel"), 1 + Math.floor(rnd() * 2), [8, 4, 3, 1, 2]);
      a.concierge_pay = biz || (a.spend && a.spend.indexOf("lakh or more") > 0) ? pick(O("concierge_pay"), [1, 1, 3, 2, 2, 1, biz ? 2 : 0]) : pick(O("concierge_pay"), [4, 3, 2, 0.5, 1, 1.5, 0]);
    }
    a.followup = rnd() < 0.35 ? "Yes, happy to chat" : "Not this time";
    if (a.followup === "Yes, happy to chat") { a.contact_name = a.name; a.contact_phone = "+91 9" + Math.floor(100000000 + rnd() * 899999999); a.call_type = pick(["Phone call", "WhatsApp call"]); a.slot1 = "Sat, 28 Nov 2026, 7:00 PM"; a.slot2 = "Sun, 29 Nov 2026, 12:30 PM"; a.timezone = "IST, UTC+5:30 (India)"; }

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
    ["pre_pain_story", "amend_outcome_story", "trip_sev_story", "delight_what_story"].forEach(function (k2) { if (a[k2] && partial[k2.replace("_story", "")] !== undefined) partial[k2] = a[k2]; });
    sessions.push([sid, start, last, status, lastQ ? lastQ.i : -1, done || !lastQ ? "" : lastQ.id, done ? "✅ Completed" : (lastQ ? lastQ.title : ""),
      done || !lastQ ? "" : STAGE_NAMES[lastQ.stage], answered, device, source, done ? last : "", done ? minutes : "", persona, a.purpose, JSON.stringify(partial), FORM_VERSION]);
    if (done) responses.push({ sid: sid, at: last, persona: persona, minutes: minutes, device: device, source: source, a: partial });
  }
  return { events: events, sessions: sessions, responses: responses };
}
