---
title: Super Import
slug: wordpress/super-migrate
section: WordPress
order: 6
---

<!-- manual -->

**Super Import** (code: Super Migrate) copies third-party plugin data into NEO Pulse WP on the **client WordPress site**. It is not a Pulse `/api/wordpress/*` route.

UI: WP Admin → **NEO Pulse WP → Super Import** (`admin.php?page=neo-pulse-wp-super-migrate`). REST: `/wp-json/neo-pulse/v1/super-migrate/*`. Capability: `manage_options`.

## Intent

1. **Crawl** detected sources into a Flo Sheet (`option` `neo_pulse_wp_flo_sheet`, version `1`).
2. **Apply** that sheet into NEO Pulse modules (Fields, Redirects, Script Manager, Speed, Global CSS).
3. Optionally **deactivate** the source plugins so markup and fields are not duplicated.
4. **Restore** reactivates those plugins and **deactivates NEO Pulse WP**.

The admin **Initiate Sync** button always posts `{ phases: ["crawl", "apply"], dry_run: false }` then steps with `{ parallel: true }`.

## Architecture

Adapters implement `Neo_Pulse_Wp_Migrate_Adapter`. The registry builds a **macro** group (Fields / SEO / Performance / General) and a **micro** step list.

Step order is adapter registration order. For `phases: ["crawl", "apply"]` each adapter runs its crawl steps, then its apply steps, then the next adapter (not all crawls then all applies).

| Adapter id | Label | Macro | Detection (summary) | Batches |
| --- | --- | --- | --- | --- |
| `acf` | Advanced Custom Fields | fields | ACF class / local JSON | posts `50` |
| `rank_math` | Rank Math SEO | seo | Rank Math present | redirects `25`, meta `50` |
| `hfcm` | Header Footer Code Manager / WPCode | performance | HFCM table, `wpcode` CPT, or Insert Headers and Footers | scripts `10` |
| `autoptimize` | Autoptimize | performance | `AUTOPTIMIZE_PLUGIN_VERSION` or `autoptimizeMain` | 1 |
| `elementor` | Elementor | fields | Elementor present | documents `50` |
| `neo-pulse_native` | NEO Pulse WP modules | general | Always available | 1 |

Native crawl snapshots Speed / Script Manager / Sitemap / Overseer / Search when those classes exist. Native apply flushes Elementor and site caches (`Neo_Pulse_Wp_Super_Migrate_Cache`). Native is excluded from plugin deactivation.

Plan construction: `Neo_Pulse_Wp_Super_Migrate_Registry::build_plan()`. Job orchestrator: `Neo_Pulse_Wp_Super_Migrate`.

## REST (`neo-pulse/v1`)

All routes require a logged-in user with `manage_options` and a `wp_rest` nonce (`X-WP-Nonce` from `admin-super-migrate.js`).

| Method | Path | Body | Result |
| --- | --- | --- | --- |
| GET | `/super-migrate/plan` | | `{ ok, sources, crawl, apply, sheet }` |
| POST | `/super-migrate/start` | `phases?` (`crawl` / `apply`), `dry_run?` | `{ ok, job_id, job }` or 400 |
| POST | `/super-migrate/step` | `job_id` (required), `parallel?` | One micro step, or up to **32** when `parallel` is true |
| GET | `/super-migrate/status/{job_id}` | | `{ ok, job }` or 404 |
| GET | `/super-migrate/flo-sheet` | | Current sheet + JSON + counts |
| POST | `/super-migrate/flo-sheet/import` | `json` or `sheet`, `dry_run?` | Saves JSON then `start_job` with `phases: ["apply"]` |
| POST | `/super-migrate/deactivate-conflicts` | `job_id`, `plugin_files[]` | Deactivate mapped plugins after a **done**, non-dry-run job |
| POST | `/super-migrate/restore-plugins` | | Reactivate snapshot; deactivate NEO Pulse WP |

Example: start then step.

```bash
curl -sS -X POST "https://example.com/wp-json/neo-pulse/v1/super-migrate/start" \
  -H "Content-Type: application/json" \
  -H "X-WP-Nonce: <nonce>" \
  --cookie "wordpress_logged_in_...=..." \
  -d '{"phases":["crawl","apply"],"dry_run":false}'
```

```bash
curl -sS -X POST "https://example.com/wp-json/neo-pulse/v1/super-migrate/step" \
  -H "Content-Type: application/json" \
  -H "X-WP-Nonce: <nonce>" \
  --cookie "wordpress_logged_in_...=..." \
  -d '{"job_id":"sm_abc123","parallel":true}'
```

Default phases when omitted: `["crawl","apply"]`. Invalid phase keys are dropped. Empty phases after filter → `No valid phases selected.` Empty micro plan → `Nothing to import — no active third-party sources detected.` (`neo-pulse_native` is always available, so that error is rare.)

## Job state

- Stored in a transient `neo_pulse_wp_super_migrate_{job_id}` for **3600** seconds.
- `job_id` is `sm_` plus 12 password characters, then `sanitize_key`.
- Status: `running` | `done` | `error`. A failed adapter step sets job status to `error` and stops.
- `start_job` **replaces** `neo_pulse_wp_flo_sheet` with an empty workbook, then crawl fills it. Apply reads that option.
- `POST .../flo-sheet/import` and the admin JSON upload save the file, then call `start_job(apply)`, which also resets the option. Treat crawl+apply on the same site as the supported path.

Admin UI polls `GET .../status/{id}` every 800ms and resumes from transient `neo_pulse_wp_sm_resume_job`.

## Flo Sheet

Option `neo_pulse_wp_flo_sheet`. Version must be `1` or import returns `Unsupported Flo Sheet version.` Export JSON is secret-redacted (`Neo_Pulse_Wp_Neo_Pulse_Sheet::to_json`).

Workbook keys under `sheets`: `fields`, `field_values`, `redirects`, `scripts`, `speed`, `sitemap`, `seo_meta`, `neo-pulse_native`, `seo_blocks`, `elementor`.

## Conflict plugins

After a successful non-dry-run job, `conflict_plugins` lists **active** bootstrap files for adapters whose micro steps all completed. Map (`Neo_Pulse_Wp_Super_Import_Plugins`):

| Adapter | Files considered |
| --- | --- |
| `acf` | `advanced-custom-fields/acf.php`, `advanced-custom-fields-pro/acf.php` |
| `rank_math` | `seo-by-rank-math/rank-math.php`, `seo-by-rank-math-pro/rank-math-pro.php` (Pro deactivated first) |
| `hfcm` | HFCM free/pro, WPCode / Insert Headers and Footers, WP Headers and Footers |
| `autoptimize` | `autoptimize/autoptimize.php` |

**Elementor is not in this map.** It stays active after import. Dynamic tags are rewritten in Elementor documents; global styles go to NEO Pulse Global CSS.

Deactivate requires `plugin_files` that match those active conflicts. Snapshot option: `neo_pulse_wp_super_import_deactivated_plugins`.

**Restore plugins** (`activate_plugins` capability): reactivates the snapshot, then deactivates NEO Pulse WP, then deletes the snapshot option.

## Constraints and pitfalls

- REST is on the **WordPress site**, not `https://neodigital.ca/api`.
- Jobs expire after one hour. A mid-run refresh only resumes if `neo_pulse_wp_sm_resume_job` is still set.
- Dry-run jobs cannot deactivate plugins (`Dry-run imports cannot deactivate plugins.`).
- Deactivate before the job is `done` → `Import must finish before plugins can be deactivated.`
- Restore turns **NEO Pulse WP off**. Re-enable it under Plugins if you still need Pulse on that site.
- `parallel: true` runs up to 32 micro iterations per POST, but stops when a step is still `running` (partial batch).

## Source

| Area | Path |
| --- | --- |
| REST | `wordpress-plugins/neo-pulse-wp/includes/class-neo-pulse-wp-super-migrate-rest.php` |
| Orchestrator | `wordpress-plugins/neo-pulse-wp/includes/class-neo-pulse-wp-super-migrate.php` |
| Registry / adapters | `wordpress-plugins/neo-pulse-wp/includes/super-migrate/` |
| Admin UI | `assets/admin/admin-super-migrate.js`, `trait-admin-render-super-migrate.php` |
| Tests | `wordpress-plugins/neo-pulse-wp/tests/test-super-migrate-*.php` |
