---
title: Pulse Forge overview
slug: pulse-forge/overview
section: Pulse Forge
order: 0
---

<!-- manual -->

**Pulse Forge** (manager nav label **Task Builder**) is the automation surface for recipe install, WHEN/THEN planning, scheduled task execution, and workflow graphs.

Open `#pulse-forge` (normalized to `#pulse-forge/forge`). Requires an active team.

## UI map

| Hash | Sidebar | Surface |
| --- | --- | --- |
| `#pulse-forge` / `#pulse-forge/forge` | My Forge | Dashboard (`PulseForgeDashboard`) |
| `#pulse-forge/recipes` | Agents | Recipe library |
| `#pulse-forge/recipes/{keyword}` | Agents | Planner (`TaskBuilderView`) |
| `#pulse-forge/workflows` | Workflows | Workflow list |
| `#pulse-forge/workflows/new` | Workflows | New graph |
| `#pulse-forge/workflows/{id}` | Workflows | Edit graph |

Legacy `#pulse-forge/automations/*` is rewritten to `#pulse-forge/workflows/*`.

Shell: `src/components/manager/pulse-forge/PulseForgeShell.tsx`. Hash helpers: `src/lib/pulse-forge/pulse-forge-hash.ts`.

## Two install paths

1. **Task project (planner Install):** `POST /api/teams/{teamId}/tasks/projects` with `isAutomation: true`, `sourceTemplateKeyword`, `wordpressSiteId`, and compiled `defaultTasks`. Execute later with `POST /api/teams/{teamId}/tasks/tasks/{taskId}/execute`.
2. **Workflow graph:** recipe install in the Agents library calls `createWorkflow(automationPlanToWorkflowGraph(...))` then opens the editor.

Recipe catalog and block lists: [Automation recipes overview](../automation-recipes/overview).

## Planner model

`AutomationPlan` (`src/lib/automation-planner-types.ts`):

- `keyword`, `name`, optional `category` / `prerequisites`
- `trigger`: calendar (`frequency`, `startDate`, `time`), GSC, or poll (`pollHours`)
- `action` plus optional `actions[]`

Compile: `recipeToPlan` / `planToTaskDefs` / `validateAutomationPlan` in `src/lib/automation-planner-compile.ts`.

Validation failures (exact strings): `Keyword is required.`, `Name is required.`, `Action execution kind is required.`, plus schedule/GSC/poll checks.

## Execution kinds

PHP registry runners (unknown kind → `Unknown execution kind.`):

| `executionKind` | Agent `recipeKey` | Where it runs |
| --- | --- | --- |
| `content_optimizer` | `content_optimizer_bulk` | Browser harness after `awaiting_client` |
| `content_optimizer_meta` | `overview_pages_meta_batch` | Often completes server-side in preflight |
| `gsc_reporting` | `gsc_reporting` | Browser harness |
| `post_creator` | `post_creator` | Server worker by default (see [Agent runs](../agent-runs/overview)) |
| `local_dominator_export` | `local_dominator_export` | Browser harness → export API |

`POST .../tasks/{taskId}/execute` constraints from PHP:

- Task must be assigned to Pulse AI
- `executionKind` required
- `wordpressSiteId` required
- Optimizer kinds need `executionPayload.targetBucket`
- `post_creator`: `executionPayload.postCount` must be at least 1
- `local_dominator_export`: `businessName` and `keyword` required
- `gsc_reporting`: `comparePreset` must be `mom` or `yoy`

## Scheduling

- Calendar tasks: `scheduleMode: "calendar"` + `recurrenceRule`
- GSC tasks: `scheduleMode: "trigger"` + `triggerConfig`
- WP cron `neo_pulse_app_task_trigger_evaluate` (hourly) evaluates task triggers
- WP cron `neo_pulse_app_workflow_trigger_evaluate` (hourly) evaluates workflow triggers
- Browser also polls `GET /api/teams/{teamId}/workflows/trigger-pending` every 15s (`use-workflow-trigger-runner.ts`)

## Source

| Area | Path |
| --- | --- |
| Shell / dashboard | `src/components/manager/pulse-forge/` |
| Recipes JSON | `wordpress-plugins/neo-pulse-app/recipes/` |
| Task routes | `wordpress-plugins/neo-pulse-app/includes/tasks/class-tasks-route-handlers.php` |
| Execution coordinator | `wordpress-plugins/neo-pulse-app/includes/task-execution/` |

## Related

- [Workflows API](workflows)
- [Local Dominator export](../local-dominator/overview)
- [Agent run recipes](../agent-runs/recipes)
- [Running Agents UI](../../running-agents.md)
- [Pulse Assist action tools](../pulse-assist/action-tools)
