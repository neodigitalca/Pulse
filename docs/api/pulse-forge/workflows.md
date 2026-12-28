---
title: Pulse Forge workflows
slug: pulse-forge/workflows
section: Pulse Forge
order: 10
---

<!-- manual -->

Workflows are stored graphs (nodes + edges) under `/api/teams/{teamId}/workflows`. The SPA client is `src/lib/workflow/workflow-api.ts`. UI: `#pulse-forge/workflows`.

A 404 from these routes surfaces as: `Workflow API not found. Use npm run dev for local WP or deploy neo-pulse-app for production.`

## Graph shape

`WorkflowDefinition` (`src/lib/workflow/workflow-types.ts`): `nodes[]`, `edges[]`, `ragVariables[]`, `status` `draft` | `published`.

**Node kinds:** `workflow_client`, `trigger_calendar`, `trigger_gsc`, `trigger_document`, `trigger_manual`, `trigger_agent_done`, `action_agent`, `path_rules`, `rag_archive`.

Recipe planner → graph: `automationPlanToWorkflowGraph` (`src/lib/workflow/workflow-migrate-from-planner.ts`). Calendar maps to `trigger_calendar`, GSC to `trigger_gsc`, otherwise `trigger_manual`. Actions become chained `action_agent` nodes with `executionKind` / `executionPayload`.

## Routes

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/api/teams/{teamId}/workflows` | List |
| POST | `/api/teams/{teamId}/workflows` | Create. Fail: `Could not create workflow` (400) |
| GET | `/api/teams/{teamId}/workflows/{workflowId}` | `Not found` (404) |
| PATCH | `/api/teams/{teamId}/workflows/{workflowId}` | Optional `clearRuns` |
| DELETE | `/api/teams/{teamId}/workflows/{workflowId}` | |
| POST | `/api/teams/{teamId}/workflows/{workflowId}/publish` | |
| GET | `/api/teams/{teamId}/workflows/{workflowId}/runs` | |
| POST | `/api/teams/{teamId}/workflows/{workflowId}/runs` | Body: `simulated`, `triggerPayload`. Fail: `Could not start run` (500) |
| GET | `/api/teams/{teamId}/workflows/{workflowId}/runs/{runId}` | |
| PATCH | `/api/teams/{teamId}/workflows/{workflowId}/runs/{runId}` | `delete: true` |
| GET/POST | `/api/teams/{teamId}/workflows/{workflowId}/runs/{runId}/outputs` | POST fail: `Could not save output` (400) |
| GET | `/api/teams/{teamId}/workflows/library` | |
| POST | `/api/teams/{teamId}/workflows/library/{key}` | Body: `runId`, `outputId`, `label`. `Output not found` (404) |
| GET | `/api/teams/{teamId}/workflows/trigger-pending` | Polled by the SPA |
| POST | `/api/teams/{teamId}/workflows/trigger-pending/{workflowId}/ack` | |

Auth failures: `Unauthorized` (401), `Forbidden` (403).

## Run loop

1. Manual or simulated `POST .../runs` enqueues a pending run (`trigger_manual`).
2. SPA polls `GET .../trigger-pending` every 15s.
3. `executeWorkflowRun` (`src/lib/workflow/workflow-runner.ts`) walks the graph.
4. Each `action_agent` maps `executionKind` via `taskExecutionKindToRecipe` and `startRun` with `source: "workflow"`.

Runner error strings include `Workflow has no trigger`, `Invalid action node`, `Compiled task missing`, `Agent run failed`.

Hourly WP cron: `neo_pulse_app_workflow_trigger_evaluate` (`class-workflow-trigger-cron.php`).

## Source

| Area | Path |
| --- | --- |
| Types / client / runner | `src/lib/workflow/` |
| PHP store and routes | `wordpress-plugins/neo-pulse-app/includes/workflows/` |

Agent runs created from `action_agent` nodes appear in [Running Agents](../../running-agents.md) with `source: workflow`.
