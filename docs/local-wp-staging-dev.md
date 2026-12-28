# Local WP Staging dev (neopulse.local)

**Full branching runbook (local → Git → neodigital.ca → clients):** [deploy-local-branching-pathway.md](deploy-local-branching-pathway.md)

Use WP Staging Desktop as an **offline demo stack** while editing NEO Pulse. When updates are ready, push to production with the existing neodigital deploy pipeline.

## Architecture

| Layer | Local UI (default) | Local WP (opt-in) | Production |
|-------|--------------------|-------------------|------------|
| React UI | Vite `http://localhost:8080` | Same | `https://neodigital.ca/app/` |
| API (`/api/*`) | Proxied to `https://neodigital.ca` | Proxied to `https://neopulse.local` | `https://neodigital.ca` |
| WordPress plugins | Not required | Junctioned from repo into WP Staging | SFTP via `deploy:neodigital-app` |

Repo edits under `wordpress-plugins/neo-pulse-wp` and `wordpress-plugins/neo-pulse-app` sync into the local site via directory junctions when the WP stack is running.

## Canonical start commands

These four npm scripts run the **same** entry (`scripts/start-pulse-local.cjs`):

| Script | Command |
|--------|---------|
| `npm run dev` | `node scripts/start-pulse-local.cjs` |
| `npm run dev:local` | same |
| `npm run pulse:local` | same |
| `npm start` | same |

`npm run dev:remote` still forces production (`scripts/dev-remote.cjs` sets `VITE_LOCAL_API_TARGET=https://neodigital.ca`).

`scripts/dev-local.cjs` exists but is **not** wired to any npm script.

### PowerShell wrappers (destructive)

| Script | What it does |
|--------|----------------|
| `scripts/start-pulse-local.ps1` | `git fetch origin main`, `git checkout main`, `git reset --hard origin/main`, then `node scripts/start-pulse-local.cjs` |
| `scripts/start-local-docker.ps1` | Starts the WP Staging PHP container, sets `PULSE_LOCAL_WP=1`, then calls `start-pulse-local.ps1` |

Do **not** use those `.ps1` files if you have uncommitted work. They hard-reset the checkout to `origin/main`.

## How Vite picks `/api`

Resolution lives in `scripts/resolve-dev-api-target.cjs` plus a live probe in `scripts/resolve-pulse-dev-api.cjs`.

1. If `VITE_LOCAL_API_TARGET` is already set, use it.
2. Else if `PULSE_LOCAL_WP` is `1` / `true` / `yes` **and** `scripts/local-wp-staging.config.json` exists, read `apiProxyTarget` or `siteUrl`.
3. Else use `https://neodigital.ca`.

When the candidate target looks local (`.local`, `localhost`, or `127.*`), `start-pulse-local.cjs` probes `GET /api/auth/me`:

| Probe result | Mode | Target |
|--------------|------|--------|
| Status other than 404 | `local-wp` | neopulse.local (or configured URL) |
| 404, timeout, or connection error | `production-fallback` | `https://neodigital.ca` |
| No local config / flag | `production` | `https://neodigital.ca` |

401 and 403 count as **alive** (API is up; you still need to sign in). 404 means the host is wrong or neo-pulse-app routes are missing.

`vite.config.ts` then:

- **Production target:** built-in Vite `server.proxy["/api"]` with `secure: true`.
- **Local WP target:** `localWpApiProxyPlugin` (cookie Domain rewritten to `localhost`, TLS `rejectUnauthorized: false`).

### Opt in to local WordPress

```powershell
$env:PULSE_LOCAL_WP = "1"
npm run dev
```

Requires `scripts/local-wp-staging.config.json` (copy from the example) and a live `neopulse.local` API. If the probe fails, the UI still starts but `/api` falls back to neodigital.ca. Sign in with your neodigital.ca account in that case.

## Prerequisites (local WP only)

1. **Docker Desktop** running
2. **WP Staging Desktop** site `neopulse.local` created and containers up
3. Repo root **`.env`** with API keys (OpenRouter, DataForSEO, Semrush, etc.)
4. **SFTP config** for production deploy only: `wordpress-plugins/flowbie-wpengine.config.json` (not needed for local dev)

## One-time setup

From repo root:

```powershell
npm run setup:local-wp
```

This will:

1. Fix Windows hosts (`127.3.2.1 neopulse.local`) via UAC prompt
2. Write `neo-pulse-wp/.env` and `neo-pulse-app-secrets.php` from repo `.env`
3. Junction repo plugins into WP Staging `www/wp-content/plugins/`

If paths differ on your machine, copy and edit:

```powershell
copy scripts\local-wp-staging.config.example.json scripts\local-wp-staging.config.json
```

Then activate plugins:

1. Open **https://neopulse.local/wp-admin/**
2. Plugins → activate **NEO Pulse WP** and **NEO Pulse App**

Bootstrap the API (first run only):

```powershell
curl.exe -k -X POST https://neopulse.local/api/auth/setup-admin `
  -H "Content-Type: application/json" `
  -d "{\"email\":\"admin@neopulse.local\",\"password\":\"your-local-password\",\"displayName\":\"Local Admin\",\"teamName\":\"Local Demo\"}"
```

## Daily dev loop

Default (production API, no Docker):

```powershell
npm run dev
```

Open **http://localhost:8080**. Sign in with your neodigital.ca account.

Local WordPress API:

```powershell
$env:PULSE_LOCAL_WP = "1"
npm run dev
```

Do **not** use WP Admin → **NEO Pulse App** for the UI (that iframe targets `/neo-pulse/` on local WP, which has no built SPA). The start script also requires the Polish menu in `src/lib/overview/overview-bulk-action-clusters.ts`; if it is missing, pull `origin/main`.

Edit React in `src/` or PHP in `wordpress-plugins/` and refresh. Plugin changes apply immediately when junctions reach the Docker webroot (see [deploy-local-branching-pathway.md](deploy-local-branching-pathway.md) if plugins are missing in the container).

To re-sync secrets or plugins after `.env` changes:

```powershell
npm run sync:local-wp
```

## Push to production

Follow the production section in [deploy-local-branching-pathway.md](deploy-local-branching-pathway.md) and [deploy-neo-pulse.md](deploy-neo-pulse.md):

```powershell
git add -A
git reset -- wordpress-plugins/.deploy/*.zip wordpress-plugins/*.zip
git commit -m "Deploy: short summary"
git push origin main

npm run deploy:neodigital-app
npm run smoke:neo-pulse
```

Client-site plugin deploy (`neo-pulse-wp` to WP Engine clients) stays separate:

```powershell
npm run deploy:wp-staging
npm run deploy:wp-clients
```

## npm scripts

| Script | Purpose |
|--------|---------|
| `dev` / `dev:local` / `pulse:local` / `start` | Canonical Vite UI; `/api` → neodigital.ca unless local WP probe succeeds |
| `dev:remote` | Force `/api` → `https://neodigital.ca` |
| `setup:local-wp` | One-time hosts + secrets + plugin sync |
| `sync:local-wp` | Re-sync plugins and regenerate secrets |
| `generate:local-app-secrets` | Regenerate app plugin secrets only |
| `setup:local-dominator` | Local Dominator env, secrets paths, recipe check |
| `setup:local-dominator:smoke` | Same plus Advance Blinds grid export smoke test |
| `deploy:neodigital-app` | Ship SPA + app plugin to neodigital.ca |

## Local Dominator grid export (Research automation)

See [Local Dominator overview](api/local-dominator/overview.md) for the full path.

Forge **Research** posts to `POST /api/local-dominator/export-grid`. Production PHP is a stub (`LD_EXPORT_WORKER_NOT_CONFIGURED`). Local CLI: `npm run setup:local-dominator`, then `npm run localdominator:export:json`.

The Vite host interceptor (`scripts/vite-local-dominator-export-plugin.mjs`) is registered only when the API target is local WP. It is listed **after** `localWpApiProxyPlugin` (`enforce: "pre"`), which proxies every `/api` path and does not skip `export-grid`. In current code, local WP proxying therefore sends export-grid to WordPress (the stub) instead of host Puppeteer.

## Troubleshooting

### HTTPS Endpoint red in WP Staging Desktop

Often a false alarm. Nginx rejects TLS without the correct hostname. Test in a browser: **https://neopulse.local/** should load.

### Connection refused on neopulse.local

Check hosts file has:

```
127.3.2.1 neopulse.local
127.3.2.1 adminer.neopulse.local
```

Re-run `npm run setup:local-wp` or `scripts/fix-wp-staging-hosts.ps1` as Administrator.

### Super Import (client plugin)

On a local WP site with **NEO Pulse WP** active: WP Admin → **NEO Pulse WP → Super Import**. That UI talks to `/wp-json/neo-pulse/v1/super-migrate/*` on neopulse.local, not Vite `/api`. See [Super Import](api/wordpress/super-migrate.md).

### Plugin folder exists but is not a junction

Remove the copied folder under `wp-content/plugins/neo-pulse-wp` (or `-app`), then:

```powershell
npm run sync:local-wp
```

Or force robocopy mirror:

```powershell
powershell -File scripts/sync-local-wp-plugins.ps1 -ForceRobocopy
```

### API 401 / session cookies

When `/api` targets local WP, Vite rewrites cookie Domain to `localhost`. Clear site cookies and log in again via the app. If login throws "Something went wrong", clear Local Storage key `neo-pulse_device_auth` for `localhost:8080`.

### Login uses wrong backend

Default `npm run dev` talks to **neodigital.ca**. For local WP, set `PULSE_LOCAL_WP=1`, keep `scripts/local-wp-staging.config.json`, and confirm the start log says `API: local WordPress`. If it says Docker/WP is offline and production is used, the `/api/auth/me` probe failed.

### Self-signed certificate warnings

Expected for `neopulse.local`. Accept once in the browser or use `-k` with curl.

### Start script exits: Polish menu missing

`start-pulse-local.cjs` checks that `overview-bulk-action-clusters.ts` contains `content-polish` and `Polish`. Pull `origin/main` (without using the hard-reset `.ps1` if you have local commits).

## Related files

- [deploy-local-branching-pathway.md](deploy-local-branching-pathway.md)
- [deploy-neo-pulse.md](deploy-neo-pulse.md)
- [Local Dominator overview](api/local-dominator/overview.md)
- [Super Import (neo-pulse-wp)](api/wordpress/super-migrate.md)
- [`scripts/start-pulse-local.cjs`](../scripts/start-pulse-local.cjs)
- [`scripts/resolve-dev-api-target.cjs`](../scripts/resolve-dev-api-target.cjs)
- [`scripts/resolve-pulse-dev-api.cjs`](../scripts/resolve-pulse-dev-api.cjs)
- [`scripts/local-wp-staging.config.example.json`](../scripts/local-wp-staging.config.example.json)
- [`scripts/sync-local-wp-plugins.ps1`](../scripts/sync-local-wp-plugins.ps1)
- [`scripts/setup-local-wp.ps1`](../scripts/setup-local-wp.ps1)
- [`scripts/generate-local-app-secrets.mjs`](../scripts/generate-local-app-secrets.mjs)
- [`vite.config.ts`](../vite.config.ts) (reads `VITE_LOCAL_API_TARGET`)
