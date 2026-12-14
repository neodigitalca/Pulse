# SMM Posts (content calendar)

Manager nav **Social → SMM Posts** is tab value `content-calendar`, hash `#content-calendar`. Label used to be Calendar.

Legacy hash `#content-creator` is remapped to the `content-calendar` tab in `src/pages/Index.tsx`. Do not confuse this with **Social → Creator** (`#social-creator`).

## What it is

An AI content-calendar sheet: keyword → brief → Facebook/Instagram copy → LinkedIn copy, plus CSV import/export.

| Piece | Path |
| --- | --- |
| Workspace | `ContentCreatorCampaignWorkspace` |
| Hook | `src/hooks/social/use-content-creator-workspace.ts` |
| CSV | `src/lib/social/content-calendar-csv.ts` (`content-calendar-template.csv`) |
| Agents | `src/lib/social/content-creator-agents/` |

Row count sync: `src/lib/social/sync-content-calendar-rows.ts`.

## Nav facts

| Tab value | Label | Hash |
| --- | --- | --- |
| `gbp-post` | GBP | `#gbp-post` |
| `content-calendar` | SMM Posts | `#content-calendar` |
| `social-creator` | Creator | `#social-creator` |

Pulse Assist playbooks and `src/lib/pulse-assist/app-module-catalog.json` may still say **Social → Calendar**. The chrome label is **SMM Posts**.

## Tests

`src/lib/social/__tests__/social-creator-nav.test.ts` asserts the three Social tabs and the SMM Posts label.
