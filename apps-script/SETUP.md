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
| 📊 Overview | Entry | Starts, completions, live users, personas, destinations, spend, sources, devices | KPIs live; tables within a minute |
| 🚦 Drop-off | Entry | Stage funnel and question-by-question drop-off, people on each question right now, median answer time, biggest leak | Live formulas |
| 🔍 Pain points | Mid | Pre-trip gaps, prep impact, in-trip headaches ranked by opportunity, resolution by who they contacted, delight moments | Within a minute |
| 🧭 Preferences | Mid | This-or-that splits, layover tolerance, add-ons, offer timing, channels, message tolerance, support, data sharing, group friction | Within a minute |
| 🚀 Strategy | High | Feature priority index, demand by persona, AI trust ladder and autonomy, cancellation behaviour, willingness to pay by spend, upsell potential, human vs app, pain vs demand, segment snapshot | Within a minute |
| 💡 Insights | High | Auto-written findings with numbers, plus traveller quotes | Within a minute |
| Responses / Sessions / Events | Raw | One row per completed response, per visitor, and per action | Live |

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
