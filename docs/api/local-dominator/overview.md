---
title: Local Dominator export
slug: local-dominator/overview
section: Local Dominator
order: 0
---

<!-- manual -->

Local Dominator grid export is a Pulse Forge **Research** action (`executionKind: local_dominator_export`, recipe `research-local-dominator-grid-export.json`). It is not a general Maps scraper.

## Request

```http
POST /api/local-dominator/export-grid
Content-Type: application/json

{ "businessName": "Advance Blinds & Drapery", "keyword": "blinds near me" }
```

Client: `src/lib/local-dominator-export-api.ts`. Task execute requires both fields or PHP returns `executionPayload.businessName and keyword are required.`

## What each environment does

| Environment | Handler | Result |
| --- | --- | --- |
| Production / any WP `neo-pulse-app` | `Neo_Pulse_App_Local_Dominator_Export::export_grid` | Always `{ ok: false, error: "Local Dominator export worker is not configured.", code: "LD_EXPORT_WORKER_NOT_CONFIGURED" }` |
| Host CLI | `scripts/research/local-dominator/export-grid.mjs` | Puppeteer login + CSV; `--json` for machine output |
| Vite (intended) | `scripts/vite-local-dominator-export-plugin.mjs` | Spawn the CLI on the **dev host** so Docker PHP does not need Node |

`generate-local-app-secrets.mjs` writes `NEO_PULSE_APP_NODE_BINARY`, `NEO_PULSE_APP_LOCAL_DOMINATOR_EXPORT_SCRIPT`, and `NEO_PULSE_APP_LOCAL_DOMINATOR_ENV_FILE`. The PHP stub does **not** read those constants.

## Vite intercept vs local WP proxy

`vite.config.ts` enables both plugins only when the API target is local WP:

1. `localWpApiProxyPlugin` (`enforce: "pre"`) proxies **every** `/api` path to WordPress and never calls `next()`.
2. `localDominatorDevExportPlugin` (default order) would handle `POST /api/local-dominator/export-grid` on the host.

Because the proxy is `pre` and does not skip this path, the host interceptor does not see the request. Local WP therefore hits the PHP stub (`LD_EXPORT_WORKER_NOT_CONFIGURED`), not host Puppeteer.

Workaround: run the CLI on the host:

```powershell
npm run setup:local-dominator
# edit .env.localdominator (LOCAL_DOMINATOR_EMAIL, LOCAL_DOMINATOR_PASSWORD)
npm run localdominator:export:json
```

Optional env on the CLI: `LOCAL_DOMINATOR_LOGIN_URL`, `LOCAL_DOMINATOR_BUSINESS`, `LOCAL_DOMINATOR_KEYWORD`.

## Forge execute path

1. Install the Research recipe (or a workflow with `action_agent` / `local_dominator_export`).
2. `POST /api/teams/{teamId}/tasks/tasks/{taskId}/execute` → coordinator returns `awaiting_client` + `clientRunContract`.
3. Harness `run-local-dominator-export-client-harness.ts` posts to `/api/local-dominator/export-grid`.

Dev plugin error codes (if the interceptor ever receives the request): `400` missing `businessName`/`keyword`, `500` `LD_EXPORT_EXEC_BLOCKED` (missing script or spawn failure).

## Related

- [Pulse Forge overview](../pulse-forge/overview)
- [Local WP staging](../../local-wp-staging-dev.md)
- [`scripts/setup-local-dominator.mjs`](../../../scripts/setup-local-dominator.mjs)
