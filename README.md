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

Family data (tasks, lists, notes, messages, photos) lives in Supabase tables named `ebc_*`.
The browser never reads those tables directly; it calls the `ebc_*` database functions, which
check a session token issued after the shared password.

## Making changes

- **Guide text or itinerary content:** edit `js/content.js` or `js/guides.js`.
- **Try it locally without touching real data:** run `python -m http.server 8765` in this folder
  and open http://127.0.0.1:8765/?demo (password `demo`; data stays in your browser).
- **Publish:** commit and push to `main`. Vercel redeploys the live site in about a minute.
- After changing a JS or CSS file, bump its `?v=` number in `index.html` so browsers fetch the new copy.

Never commit the family password. It is only set in the database (change it from the site's Settings page).
