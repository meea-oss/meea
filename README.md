# meea

Meea Membership System (`https://meea.top`), powered by **Cloudflare Pages + Pages Functions** and **Meea Pigeon**.

## Features

- **Member Registration (`POST /api/members`)**: Register with email and license plate number (no email verification yet) to receive a unique 8-character Base-36 (`0-9`, `A-Z`) time-based member code.
- **Member Lookup (`GET /api/members?q=...` / `GET /api/members/:code`)**: Query member details by member code, email, or license plate number.
- **Member Cancellation (`DELETE /api/members/:code`)**: Permanently deregister a member from Meea Pigeon storage.
- **Member Code Typography**: Displayed in `JetBrains Mono`.

## Architecture

- `public/` — Frontend (`index.html`, `styles.css`, `script.js`, `favicon.svg`)
- `functions/_lib/memberCode.js` — Time-based 8-char Base-36 uppercase ID generator
- `functions/_lib/pigeon.js` — Meea Pigeon PSP v1 storage client
- `functions/api/members/` — Registration, lookup, and cancellation endpoints
- `functions/api/health.js` — Storage health check endpoint

## Environment Variables (Cloudflare Encrypted Secrets)

- `PIGEON_API_URL`
- `PIGEON_APP_KEY`
- `PIGEON_APP_SECRET`
