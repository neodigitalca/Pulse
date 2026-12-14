# PPC workspaces (Google and Meta)

Both workspaces live under manager **PPC**. They generate ads in the **browser** with OpenRouter (same `apiKey` / `model` pattern as Overview). A connected WordPress site is required (`PpcShell` empty state).

| Tab | Hash | Pulse Assist |
| --- | --- | --- |
| Google | `#ppc-google` | `pulse:nav/ppc-google` |
| Meta | `#ppc-meta` | `pulse:nav/ppc-meta` |

`src/components/ppc/ppc-sections.ts` only stores platform `"google"` in `sessionStorage` key `neo-pulse-ppc-platform`. Meta is a separate manager tab, not that stub.

## Google (`ppc-google`)

Nav: "Search campaigns from WordPress pages and GSC queries."

| Piece | Path |
| --- | --- |
| Hook | `src/hooks/ppc/use-ppc-google-workspace.ts` |
| Generate | `src/lib/ppc/run-ppc-google-campaign-generate.ts` |
| WP pages | `loadPpcGoogleWpContext` → Overview inventory `pages` (`includeScheduled: true`) |
| Master rules | `loadPpcGoogleMasterRules` (empty payload is valid and never throws) |

Pipeline steps: `read-master-rules` → `load-wp` → `campaign-plan` → `load-gsc` → per ad group keywords + RSA copy.

### Field limits

From `src/lib/ppc/google-ads-field-limits.ts`:

| Field | Max |
| --- | --- |
| Campaign name | 255. Format `Search - {focusKeyword}` |
| RSA headline | 30 (3 to 5 headlines) |
| RSA description | 90 (exactly 4) |
| path1 / path2 | 15, lowercase hyphenated slugs |
| Keyword | 80 |
| Final URL | 2048 |

### Storage

| Key | Data |
| --- | --- |
| `neo-pulse-ppc-google-campaigns-v1:{siteId}` | Campaign rows (sessionStorage) |
| `neo-pulse-ppc-generate-config-v2:{siteId}` | `campaignCount`, `adGroupCount`, `landingPageUrls`, `adsPerAdGroup` |

Rows with `status === "generating"` reload as `idle`. Session write failures (quota / private mode) are swallowed.

If the campaign plan picks a landing URL not in the page bucket, generate throws: `Campaign plan picked a landing page not in the page bucket: {url}`.

Export: `export-google-ads-campaign-csv.ts`.

## Meta (`ppc-meta`)

Nav: "Feed ads from WordPress page copy and Neo Digital creative."

| Piece | Path |
| --- | --- |
| Hook | `src/hooks/ppc/use-ppc-meta-workspace.ts` |
| Generate | `src/lib/ppc/run-ppc-meta-ad-generate.ts` |
| Agents | `src/lib/ppc/meta-ad-agents/` |
| Creative files | `public/marketing/instagram-ads/` (`NEO_PULSE_MARKETING_AD_FILES`) |
| Program brief | `src/lib/ppc/neo-pulse-meta-program-brief.md` |

Pipeline: `read-master-rules` → SEO/landing/GSC context → `instagram-goal` → `creative-brief` → copy agents → `visual-reference-plan` → image checklist / reference / generate. Reuses `loadPpcGoogleMasterRules`. Image model from `getImageModel` / `getResearchModel`.

### Copy limits

From `src/lib/ppc/meta-ads-field-limits.ts`:

| Field | Max |
| --- | --- |
| primaryText | 125 |
| headline | 40 |
| description | 30 |
| cta | `Learn More`, `Sign Up`, `Contact Us`, `Get Quote`, `Book Now` |

### Storage

| Key | Data |
| --- | --- |
| `neo-pulse-ppc-meta-ads-v3:{siteId}` | Ad rows (sessionStorage; generating → idle on reload) |
| `neo-pulse-ppc-meta-generate-config:{siteId}` | Visual + count config |

Export: CSV (`export-meta-ads-csv.ts`) and creative ZIP (`export-meta-ads-creative-zip.ts`).
