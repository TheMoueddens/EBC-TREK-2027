# EBC Trek 2027

Planning hub for Larbi, Adam and Norah's Everest Base Camp trek (May 2027).
Live at https://ebc-trek-2027.vercel.app (family password required).

## How it's built

A static site with no build step: plain HTML, CSS and JavaScript.

| File | What it holds |
|---|---|
| `index.html` | Page shell, loads everything below |
| `css/app.css` | All styling (dark theme) |
| `js/config.js` | Supabase URL and publishable key (public by design) |
| `js/content.js` | The 18 itinerary days and every place on the route, with photo links |
| `js/guides.js` | Text of the guide pages (flights, operator, training, packing, medical…) |
| `js/seed.js` | Starter lists loaded into the database on the very first sign-in only |
| `js/app.js` | The app: sign-in, sync, routing, editable lists, itinerary pages |
| `supabase/ebc-setup.sql` | Database tables and functions (already applied to the live database) |
| `supabase/ebc-training-upgrade.sql` | One-off migration that loads the training regimen, phases and milestones into the live database |
| `supabase/ebc-training-links.sql` | One-off migration that attaches the form-video links to the exercises |

## The Training page

Three tabs, all of them editable in the browser:

- **Log** — the current phase, each person's card, the shared trail chart, and the session log.
  Each card carries a **personal goal** (a distance and a climb) with a percentage and a
  two-part bar — distance on top, climb beneath — and a gold tick marking Base Camp.
  Left alone, the goal *is* Base Camp: 76.5 km and 4,650 m. Below the cards, one shared
  **trail chart** plots distance along the bottom against metres climbed up the side: a line
  per person in their own colour, built from the cardio sessions, drawn over the real trek's
  profile with a point for every overnight stop. A dashed ring marks each goal and a dotted
  line shows what is left to it. The view reaches as far as Base Camp, the whole round trip,
  or Everest's summit for scale. Every point explains itself on hover.
  Logging a session shows the whole regimen as a checklist; tick what you did, fill in the
  sets, reps and minutes, and the session totals add themselves up.
- **Program** — a timeline. Every item in the phases list is drawn as a bar, every milestone
  as a pin, with a marker for today. Both are added and edited from the same page.
- **Regimen** — the master exercise library in three cards: Hiking, Strength, and Mobility,
  which is one card split into *dynamic · before* and *static · after*. Strength work is
  prescribed as light weight at 20–100 reps. Most exercises carry a form video.

Every paragraph the app writes on this page is editable: hover one and click the pencil.
The starting text lives in `g.trainingCopy` in `js/guides.js`; an edit is stored as one row
in section `training-copy` and can be reset back to the original from the same dialog.
Those paragraphs take light markdown — a blank line starts a paragraph, `## ` is a heading,
`- ` a bullet, `**bold**` is bold, and bare URLs become links.

Data shapes, all in the `ebc_items` table:

| Section | Kind | Key fields |
|---|---|---|
| `training-regimen` | `exercise` | `data.group`, `data.metric` (`reps` \| `hold` \| `session`), `data.sets/lo/hi`, `data.startWk/endWk/unit`, `data.load`, `data.perSide` |
| `training` | `phase` | `due` = start, `data.end`, `data.cardio/hike/strength/pack`, `data.color` |
| `training` | `milestone` | `due`, `done` |
| `training-log` | `log` | `data.minutes/km/gain/pack`, `data.ex[]` (one entry per exercise ticked) |
| `training-copy` | `text` | `data.slot` names the paragraph; `body` is the replacement text |
| `training-goal` | `goal` | one per person: `owner`, `data.km`, `data.gain`, optional `due`. Absent means Base Camp |

The route profile is derived from `js/content.js`: each trekking day's `km` plus a `gain`
estimate (the day's altitude change plus the climbs it makes and gives back). The round
trip comes to 127.5 km and 6,600 m, inside the 6,300–7,300 m operators publish. Base Camp
to the summit is taken as 20 km and 3,485 m on the South Col route.

Family data (tasks, lists, notes, messages, photos) lives in Supabase tables named `ebc_*`.
The browser never reads those tables directly; it calls the `ebc_*` database functions, which
check a session token issued after the shared password.

## Making changes

- **Guide text or itinerary content:** edit `js/content.js` or `js/guides.js`. Training-page
  paragraphs are better changed in the app itself; `js/guides.js` only holds their defaults.
- **Try it locally without touching real data:** run `python -m http.server 8765` in this folder
  and open http://127.0.0.1:8765/?demo (password `demo`; data stays in your browser).
- **Publish:** commit and push to `main`. Vercel (connected to this repo) redeploys the live site in about a minute; check the green tick next to the commit on GitHub.
- After changing a JS or CSS file, bump its `?v=` number in `index.html` so browsers fetch the new copy.

Never commit the family password. It is only set in the database (change it from the site's Settings page).
