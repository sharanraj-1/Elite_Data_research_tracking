# Live dashboard setup (Google Sheets)

Takes about 5 minutes, once. After that every answer flows into your Google Sheet in real time.

## 1. Add the script to your Sheet

1. Open the Google Sheet **Trip Debrief: Live Dashboard**.
2. Click **Extensions → Apps Script**.
3. Delete everything in `Code.gs`, then paste the whole of [`Code.gs`](Code.gs) from this folder.
4. Click **Save**.

If you created the script somewhere else (a standalone project from script.google.com), set
`SPREADSHEET_ID` at the top of `Code.gs` to your Sheet's id, the part of its URL between `/d/` and `/edit`.
`setup` then adds the **✈️ Trip Debrief** menu through an open trigger. Google may refuse to set the
recalculation interval from a standalone script. If the log shows "Recalculation not set", open the Sheet and set
**File → Settings → Calculation → Recalculation** to **On change and every minute**.

## 2. Run setup

1. In the toolbar function picker, choose **`setup`** and click **Run**.
2. Google asks for permission. Click **Review permissions**, pick your account, then **Advanced → Go to Trip Debrief (unsafe) → Allow**.
   This warning shows for every personal script that Google hasn't reviewed. The script only touches this one Sheet.
3. Go back to the Sheet. You'll see the tabs, a **✈️ Trip Debrief** menu, and a toast saying setup is done.

## 3. Deploy it so the form can send data

1. In Apps Script, click **Deploy → New deployment**.
2. Click the gear next to "Select type" and choose **Web app**.
3. Set **Execute as: Me** and **Who has access: Anyone**.
   "Anyone" only lets the form *send* answers in. Nobody can read your Sheet through this link.
4. Click **Deploy** and copy the **Web app URL**. It ends in `/exec`.

## 4. Connect the form

In `index.html`, find this line near the top of the `<script>`:

```js
const SHEETS_URL = "";
```

Paste your URL between the quotes, then commit and push. Netlify redeploys automatically.

## 5. Check it works

1. Open your live form and answer a few questions.
2. In the Sheet, rows appear in **Events** and **Sessions** within seconds, and **🚦 Drop-off** updates live.
3. Finish the form. The response lands in **Responses**, and the analysis tabs refresh within about a minute.

To see a full dashboard before real answers arrive, use **✈️ Trip Debrief → Load demo data**.
Remove it with **Remove demo data** before you share any numbers.

## Tabs

| Tab | Level | What it shows | Updates |
|---|---|---|---|
| 📊 Overview | Sample | Starts, completions, live users, personas, destinations, spend, booking channel and provider, sources, devices | KPIs live; tables within a minute |
| 🚦 Drop-off | Sample | Stage funnel and question-by-question drop-off, people on each question right now, median answer time, biggest leak | Live formulas |
| 🔍 Pain points | What happened | Preparation gaps, booking changes after confirmation, every problem reported, the main incident, time and cost bands, response and fix times, follow-ups (zero and can't recall kept apart), offline moments, helpful service | Within a minute |
| 🧳 After & corporate | What happened | Extras actually bought, recommend / rebook / review, group coordination, segments, payer vs approver on work trips, interview recruitment funnel | Within a minute |
| 🧭 Preferences | Bonus round | This-or-that, layover, wish-list extras, offer timing, channels, help preference. Ideas, not experiences | Within a minute |
| 🚀 Strategy | Bonus round | Idea appeal (menu-preference score), AI comfort, cancellation scenario, concierge reaction, reported problems vs idea appeal, segment snapshot | Within a minute |
| 💡 Insights | All | Auto-written findings with n of N, plus traveller quotes linked to their session id | Within a minute |
| ✅ Research quality | Evidence | Sample by questionnaire version, test records left out, no issue vs can't recall vs missing, usable incident accounts, defaults vs confirmed numbers, fields not collected yet | Within a minute |
| Responses / Sessions / Events | Raw | One row per completed response, per visitor, and per action. Each row records its questionnaire version | Live |

Every table states its base (N) under the title, so each share reads as n ÷ N.

## AI read (optional)

A Gemini model on OpenRouter writes a plain-English read of the results at the top of **💡 Insights**: a headline,
key findings with n of N, what to fix or build first, themes in the stories, and questions for the interviews.

1. In Apps Script, open **Project Settings** (gear icon) → **Script properties** → **Add script property**.
2. Property `OPENROUTER_API_KEY`, value: your OpenRouter key (starts with `sk-or-`). Click **Save script properties**.
3. In the Sheet, use **✈️ Trip Debrief → Write AI read now 🤖**. After that it refreshes itself whenever 3 or more
   new responses arrive (at most every 30 minutes).

Never paste the key into `Code.gs`: that file is published with the website. Optional: add `AI_MODEL` to use a
different OpenRouter model (default `google/gemini-3.8-flash`). Only aggregated counts and the stories people typed are
sent; names, phone numbers and session ids never leave the Sheet. The read is a draft: check numbers against the tables.

## Test records

Add `?test=1` to the link (for example `https://trip-debrief.netlify.app/?test=1`) to make a clearly labelled test submission.
Its session id starts with `test-`. The dashboard counts it in ✅ Research quality but never in results, and
**✈️ Trip Debrief → Remove test records** deletes it.

## Questionnaire versions

`const QV` in `index.html` is the questionnaire version, stored with every session and response. v1 is the original
questions; v2 is the revision after the research audit. Old answers are kept exactly as given. Questions added in v2 show
as "not collected" for v1 records, never as zero. Bump `QV` whenever you change questions.

## Tracking where people come from

Add `?utm_source=` to the link you share, for example `https://your-site.netlify.app/?utm_source=whatsapp`.
The Overview tab then shows completion by source.

## Privacy

- Keep the Sheet shared only with people who should see answers. Contact details (name, phone) are stored there.
- The web app link only accepts incoming data. It never returns anything from the Sheet.

## If you change the questions

Edit `index.html`, then run `node tools/build-apps-script.mjs` to regenerate `Code.gs`.
Paste the new `Code.gs` into Apps Script and run **Re-run setup** from the menu. Your existing data is kept.
Then go to **Deploy → Manage deployments → Edit → New version** so the live link uses the new code.
