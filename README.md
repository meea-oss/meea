# meea

Official website for **Meea** (`https://meea.top`), built for Cloudflare Pages with automatic deployment via GitHub.

## Structure

- `public/` — Static site output (`index.html`, `styles.css`, `script.js`, `favicon.svg`)
- `wrangler.jsonc` — Cloudflare Pages configuration (`pages_build_output_dir: "./public"`)
- `.github/workflows/deploy.yml` — Optional GitHub Actions workflow for automated deployment on push to `main`

## Deployment

### Option 1: Cloudflare Pages Git Integration (Recommended)
1. In Cloudflare Dashboard → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**.
2. Select the `meea` repository (`main` branch).
3. Set **Build command** to empty and **Build output directory** to `public`.
4. Add custom domain `meea.top` under **Custom domains**.

### Option 2: GitHub Actions
Add `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` in GitHub repository **Settings → Secrets and variables → Actions**. Every push to `main` will deploy automatically.
