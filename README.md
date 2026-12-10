# Kingdom Fit: Your Ministry Compass

**Dr. Santosh Sharma | Eternal Word Ministry**

Kingdom Fit is a free, mobile-first web tool that helps believers find how God has wired them to serve in their local church. It moves people away from the "warm-body model" (filling empty slots out of need) and toward serving where God designed them to fit.

Planned home: **eternalwordministry.com/kingdom-fit** (hosted with GitHub Pages).

## The Three Layers

| Layer | Focus | What the person gets |
|---|---|---|
| 1. Lane & Wiring | Where you naturally connect | A Primary and Secondary pillar: Builder, Shepherd, Mobilizer or Communicator |
| 2. Self-Discovery & Blind Spots | Who you are underneath | Core burden, hidden fear under pressure, and the shadow side of your strengths |
| 3. Leader Development Path | How you grow next | A 30-Day Leader Development Path, tied to pastoral mentoring and workshops |

## The Four Pillars

- **Builder** (Nehemiah & Bezalel): stewardship, order and faithfulness
- **Shepherd** (Barnabas & Phoebe): presence, mercy and restoration
- **Mobilizer** (Deborah & Paul): courage, vision and momentum
- **Communicator** (Priscilla, Aquila & Timothy): truth, clarity and spiritual formation

## Pastoral Guardrails

1. No "spiritual caste system": up-front and behind-the-scenes roles carry equal dignity.
2. A 360-degree check: results are reviewed with a pastor or two mature believers.
3. Plain church language, not business jargon, so it translates well.
4. Honors the local pastor: each result is "Prepared for [Member] to serve at [Their Local Church]."
5. No orphaned results: every result leads into the 30-Day Path.

## Languages

- Core: English, Nepali (नेपाली), Hindi (हिन्दी)
- Wider: a universal selector for other languages

## Privacy

Everything runs in the browser (HTML, CSS and plain JavaScript). Progress and results are saved only on the person's own device (browser storage) so they come back after a reload; "Retake Assessment" clears them. Results use a middle path: the main pillar, second strength and score bars show right away; the full Blueprint (burden, lanes, stress shadow, maturity shift, 30-day path, Pocket Card, sharing, PDF and next steps) unlocks when the person gives an email, either at the start or on the results page, and a copy is emailed to them. Completions, and any email the person chooses to give, go to Dr. Sharma's Google Sheet through the tracker script. Results are shared only when the person chooses to (image card, WhatsApp, Viber or SMS).

## What's in this repository

| File | What it is |
|---|---|
| `index.html` | The Kingdom Fit app (single page) |
| `docs/concept-strategy-guardrails.md` | Vision, platform plan, guardrails and ministry funnel |
| `docs/four-pillars-30-day-path.md` | Full profiles of the four pillars and the 30-Day Path |
| `survey/pastor-survey.md` | Pastor input and needs survey (English / Nepali / Hindi) |
| `survey/create-pastor-survey.gs` | Google Apps Script that builds the survey as a Google Form |
| `tracker/kingdom-fit-tracker.gs` | Google Apps Script bound to the "Kingdom Fit - Completed Assessments" sheet: logs completions, emails results, sends the 30-day follow-ups |

## Turning on the live site (GitHub Pages)

1. In this repository, go to **Settings → Pages**.
2. Under **Source**, choose **Deploy from a branch**, branch **main**, folder **/ (root)**, and save.
3. The site will show at `https://santoshsarah09-hub.github.io/kingdom-fit/`.
4. To serve it at eternalwordministry.com/kingdom-fit, link or forward to that address from the GoDaddy site.

## Contact

- Website: [eternalwordministry.com](https://eternalwordministry.com)
- YouTube: [@psSantoshSharma](https://www.youtube.com/@psSantoshSharma)
- Facebook: [SsharmainChrist](https://www.facebook.com/SsharmainChrist)

© Eternal Word Ministry. All rights reserved.
