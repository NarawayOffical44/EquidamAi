# Finno8

Backend for the Finno8 Android app. It runs inside this site's server at `/finno8/api`.

- `finno8/`: all backend code, tests and database setup
- `app/finno8/`: public pages, and the route that passes `/finno8/api/*` to this folder (Next.js needs routes under `app/`)
- `public/finno8/`: images and company logos

IPO data is one JSON file, `ipos.json`, in `FINNO8_DATA_DIR` (starts from `finno8/ipos.json`). Change it with the admin key:
`PUT /finno8/api/v1/admin/ipos` with `{ "ipos": [...] }` adds or updates, `DELETE /finno8/api/v1/admin/ipos/:id` deletes.
Run one server instance only, because each instance keeps its own copy.

Everything under `/v1` needs a signed-in user, except the admin routes, which need the admin key.

Accounts and posts use Postgres. Their tables live in a separate Postgres schema called `finno8`. It sets no cookies and shares no code with the rest of the site.

Pictures in posts are kept in the `IPO_Social_Network` folder of a Cloudinary account.

Set `FINNO8_DATABASE_URL`, `FINNO8_AUTH_SECRET`, `FINNO8_ADMIN_KEY`, `FINNO8_CLOUDINARY_CLOUD_NAME`, `FINNO8_CLOUDINARY_API_KEY` and `FINNO8_CLOUDINARY_API_SECRET`, then run `npm run finno8:db` once.
The live server reads them from `env.sealed.json`, encrypted with a key made from its `SUPABASE_SERVICE_ROLE_KEY`. After changing a setting, or that key, run `npm run finno8:seal` and commit the file. Tests: `npm run finno8:test`.
