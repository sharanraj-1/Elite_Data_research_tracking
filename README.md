# Trip Debrief ✈️

An interactive research survey for the post-purchase travel app case study (Karan & Sharan).
It's a single `index.html` with no build step. It runs on Netlify, and Netlify Forms collects the responses.

## Deploy on Netlify

1. Push this folder to a GitHub repo, with `index.html` at the repo root.
2. In Netlify, choose **Add new site → Import an existing project**, then pick the repo.
   - Build command: *(leave empty)*
   - Publish directory: `.`
3. **Turn on form detection:** go to **Site configuration → Forms → Enable form detection**, then **redeploy**.
   Netlify detects forms only at deploy time, so the first deploy must happen after detection is on.
4. Open the live site, submit one test response, and check **Forms → trip-debrief** in the Netlify dashboard.
   From there you can export every response to CSV.

Optional: under **Forms → Form notifications** you can get an email for every new response.

## Live dashboard in Google Sheets

The form can stream every visit, answer and drop-off into a Google Sheet. The Sheet holds the full
dashboard: overview, live drop-off funnel, pain points, preferences, strategy, and auto-written insights.
Setup takes about 5 minutes. Follow [apps-script/SETUP.md](apps-script/SETUP.md).

Tooling (Node 18+, no installs):

- `node tools/build-apps-script.mjs` regenerates `apps-script/Code.gs` from the questions in `index.html`.
- `node tools/test-apps-script.mjs [events.jsonl]` runs the script against a mock Sheet, using demo data and optionally real captured payloads.
- `node tools/walk-form.mjs http://localhost:5178/ full|no|"drop:<question text>"` clicks through the form in headless Chrome (requests to the live Sheet are blocked). Set `FULL=1` to list every screen.
- `node tools/noto-anim.mjs` refreshes the table of emoji that have Noto animated versions.

The test also checks the dashboard against labelled fixture records: no incident, zero follow-ups, an unresolved case with
unknown times, a work trip where payer and approver differ, skipped questions, no bonus-round interest, an interview opt-out,
and a `?test=1` record that must be left out.

## Questionnaire v2 (research audit, 20 Nov 2026)

The core flow asks what actually happened: profile → preparation and booking changes → the main incident and its
impact → recovery → helpful service → after the trip → optional interview. App ideas, trade-offs, AI comfort and pricing
moved to an optional, clearly labelled bonus round that is analysed separately. Story boxes show neutral prompts and never
insert text. Numbers start blank (no untouched defaults), follow-ups accept zero or can't recall, and the idea ranking allows
up to three, None or Not sure. See [apps-script/SETUP.md](apps-script/SETUP.md) for versions and test records.

## How responses are stored (Netlify backup)

- Each question is its own column (`dest`, `trip_issue`, `features_top3` and so on).
  The `answers_json` column holds the full response as JSON.
- Multi-select answers are joined with ` | `, because some answer labels contain commas. Ranked answers (`features_top3`) are in rank order.
- Scales are stored as `3 - Some scrambling` so they sort numerically.
- Contact fields (`contact_name`, `contact_phone`, `call_type`, `slot1`, `slot2`, `timezone`) are
  sent only when the person opts in to the 15-minute chat.
- Progress is saved in the visitor's browser, so a refresh doesn't lose their answers.

## Editing questions

All questions live in the `Q` array in the `<script>` at the bottom of `index.html`.
If you **add or rename** a question id, also add a matching `<input name="...">` to the hidden
`<form name="trip-debrief">` near the top of the file. Netlify only keeps fields it saw at deploy time.
When you test locally, the browser console warns about any field you forgot.

## Local preview

```
python -m http.server 5178
```

Then open http://localhost:5178. On localhost, submissions aren't sent. The payload is logged to the console instead.
