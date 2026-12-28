---
title: Task Manager execute
slug: agent-runs/task-manager-execute
section: Agent runs
order: 20
---

<!-- manual -->

## Execute with agent

`AutomationTaskExecuteButton` → `startRunFromTask`. Gate: `taskCanExecuteWithAgent` in `src/lib/agent-runs-types.ts`.

Required:

- A mapped `executionKind` (see table)
- Kind-specific payload (below). `targetUrl` is **legacy**; new optimizer tasks are **bucket-only** (`taskExecutionTargetIsConfigured`).
- A WordPress client (`task.wordpressSiteId` or the active site)
- When team members are loaded: task assigned to the Pulse bot (`isBot`, display name `NEO Pulse` / `FLO`, or `pulse@neodigital.ca`)

| `executionKind` | `recipeKey` | Configured when |
| --- | --- | --- |
| `content_optimizer` | `content_optimizer_bulk` | `targetBucket` (`pages` / `posts` / `sap` / `all`) or `targetUrls[]` |
| `content_optimizer_meta` | `overview_pages_meta_batch` | same as optimizer |
| `gsc_reporting` | `gsc_reporting` | `comparePreset` `mom` or `yoy` |
| `post_creator` | `post_creator` | `postCount` 1–31 |
| `local_dominator_export` | `local_dominator_export` | `businessName` and `keyword` |

If `automationExecuteUsesTriggerRun` is true, the button calls `executeAutomationTaskTrigger` instead of `startRunFromTask`. That is true unless the resolved kind is `post_creator` or `gsc_reporting`, or `scheduleMode` is `calendar` (`CALENDAR_AUTOMATION_KINDS` in `src/lib/task-automation-ui.ts`).

Otherwise **Execute with agent**:

1. `POST /api/teams/{teamId}/tasks/tasks/{taskId}/execute`
2. Creates an AgentRun with `source: task_manager` and `taskId`
3. Opens the **Agents** panel (shared Pulse Assist right sidebar)
4. Client harnesses use `plan.clientRunContract` when returned. Post creator uses server mode by default.

Pulse execution updates the linked task to `in_progress` during preflight. It does **not** auto-mark the task `done` when the agent run finishes; mark the task complete in Task Manager.

Product chrome: [Running Agents](../../running-agents.md).

## Payload fields (optimizer)

```json
{
  "executionKind": "content_optimizer",
  "executionPayload": {
    "targetBucket": "posts",
    "updateMode": "update",
    "optimizationOptions": {
      "optimizeContent": true,
      "optimizeMeta": true,
      "useAcfKeyword": true
    }
  }
}
```

Legacy single-URL tasks may still send `executionPayload.targetUrl`. `taskExecutionHasSingleTargetUrl` is deprecated.
