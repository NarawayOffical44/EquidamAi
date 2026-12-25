# Finno8

Backend for the Finno8 Android app. It runs inside this site's server at `/finno8/api`.

- `finno8/`: all backend code, tests and database setup
- `app/finno8/`: public pages, and the route that passes `/finno8/api/*` to this folder (Next.js needs routes under `app/`)
- `public/finno8/`: images and company logos

IPO data is in the `ipos` table (an empty table starts from `finno8/ipos.json`). Every two hours the live server fetches the current IPOs from InvestorGain and Chittorgarh (`ipo-update.ts`). A missed run happens when the server is next used; a failed one is tried again after an hour. Change an IPO by hand with the admin key:
`PUT /finno8/api/v1/admin/ipos` with `{ "ipos": [...] }` adds or updates, `DELETE /finno8/api/v1/admin/ipos/:id` deletes.
Run one server instance only, because each instance keeps its own copy in memory.

Everything under `/v1` needs a signed-in user, except the admin routes, which need the admin key.

Accounts and posts use Postgres. Their tables live in a separate Postgres schema called `finno8`. It sets no cookies and shares no code with the rest of the site.

Pictures in posts and profile photos are kept in the `IPO_Social_Network` folder of a Cloudinary account.
IPOs are kept for one year after listing. A daily clean-up (`window.ts`) then deletes the IPO with its posts, comments, votes, reports and photos.
Sign-up and password codes are emailed with the site's own Brevo account; without its settings accounts work without codes.

Set `FINNO8_DATABASE_URL`, `FINNO8_AUTH_SECRET`, `FINNO8_ADMIN_KEY`, `FINNO8_CLOUDINARY_CLOUD_NAME`, `FINNO8_CLOUDINARY_API_KEY` and `FINNO8_CLOUDINARY_API_SECRET`, then run `npm run finno8:db` once.
The live server reads them from `env.sealed.json`, encrypted with a key made from its `SUPABASE_SERVICE_ROLE_KEY`. After changing a setting, or that key, run `npm run finno8:seal` and commit the file. Tests: `npm run finno8:test`.
