---
title: Agent run recipes
slug: agent-runs/recipes
section: Agent runs
order: 10
---

<!-- manual -->

Recipes map to existing client harnesses. Registration happens in the SPA (`registerAgentRunHarness`).

| `recipeKey` | `executionKind` | Harness |
| --- | --- | --- |
| `overview_pages_meta_batch` | `content_optimizer_meta` | Overview AI all-meta harness (pages sitemap) |
| `content_optimizer_bulk` | `content_optimizer` | Content Optimizer bulk or task `clientRunContract` |
| `gsc_reporting` | `gsc_reporting` | `run-gsc-reporting-client-harness.ts` |
| `post_creator` | `post_creator` | Server worker by default; see [overview](overview) |
| `local_dominator_export` | `local_dominator_export` | `run-local-dominator-export-client-harness.ts` |

Mapping: `taskExecutionKindToRecipe` in `src/lib/agent-runs-types.ts`. Dispatch `source` may be `pulse_assist`, `task_manager`, or `workflow`.

Task executions with `executionKind: content_optimizer` dispatch `content_optimizer_bulk` with `plan.clientRunContract` from `POST /api/teams/{id}/tasks/tasks/{taskId}/execute`.

Meta-only task runs (`content_optimizer_meta`) may complete on the server during preflight; the agent run is marked done without a client harness.

Local Dominator: [export overview](../local-dominator/overview). Pulse Forge: [overview](../pulse-forge/overview). Product chrome: [Running Agents](../../running-agents.md).
