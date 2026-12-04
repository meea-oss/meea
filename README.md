# meea

Full-stack edge web application for **Meea** (`https://meea.top`), running on **Cloudflare Pages + Pages Functions** (free tier) with **Meea Pigeon** as persistent storage.

## Architecture

- `public/` — Static frontend (`index.html`, `styles.css`, `script.js`, `favicon.svg`)
- `functions/` — Cloudflare Pages Functions (serverless backend):
  - `functions/_lib/pigeon.js` — Server-side Meea Pigeon PSP v1 client
  - `functions/api/health.js` — `GET /api/health`
  - `functions/api/notes/` — `GET / POST /api/notes`, `GET / PUT / DELETE /api/notes/:id`
  - `functions/api/tasks/` — `GET / POST /api/tasks`, `GET / PUT / DELETE /api/tasks/:id`
- `wrangler.jsonc` — Cloudflare Pages configuration
- `.github/workflows/deploy.yml` — Automated deployment on push to `main`

## Environment Variables (Cloudflare Encrypted Secrets)

Never commit credentials to this public repository. Configure the following in Cloudflare Pages **Settings → Environment variables**:

- `PIGEON_API_URL` — Pigeon PSP v1 bucket endpoint
- `PIGEON_APP_KEY` (Secret) — Pigeon App Key
- `PIGEON_APP_SECRET` (Secret) — Pigeon App Secret

## Local Development

```bash
cp .dev.vars.example .dev.vars
# Fill in your local credentials in .dev.vars (gitignored)
npx wrangler pages dev public
```
