# Finno8

Backend for the Finno8 Android app. It runs inside this site's server at `/finno8/api`.

- `finno8/`: all backend code, tests and database setup
- `app/finno8/`: public pages, and the route that passes `/finno8/api/*` to this folder (Next.js needs routes under `app/`)
- `public/finno8/`: images and company logos

IPO data is one JSON file, `ipos.json`, in `FINNO8_DATA_DIR` (starts from `finno8/ipos.json`). Change it with the admin key:
`PUT /finno8/api/v1/admin/ipos` with `{ "ipos": [...] }` adds or updates, `DELETE /finno8/api/v1/admin/ipos/:id` deletes.
Run one server instance only, because each instance keeps its own copy.

Accounts and posts use Postgres. Their tables live in a separate Postgres schema called `finno8`. It sets no cookies and shares no code with the rest of the site.

Set `FINNO8_DATABASE_URL`, `FINNO8_AUTH_SECRET` and `FINNO8_ADMIN_KEY`, then run `npm run finno8:db` once. Tests: `npm run finno8:test`.
