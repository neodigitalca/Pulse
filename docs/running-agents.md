# Running Agents

Product chrome for team **AgentRun** jobs. API contract: [Agent runs overview](api/agent-runs/overview.md). Recipes: [agent-runs/recipes](api/agent-runs/recipes.md).

The live sidebar is **shared with Pulse Assist**. Do not wire `AgentRunsSidebarShell` (`src/components/agent-runs/AgentRunsSidebarShell.tsx`). That shell is unused. Manager mounts `PulseAssistRoot layout="docked"` inside `AgentRunsShell`.

## Open it

Two black launchers sit on the right edge (`fai-sidebar-root--right`):

| Launcher | Label | Opens |
| --- | --- | --- |
| Bot icon | Agents | Panel `agents` (`RUNNING_AGENTS_LABEL` = "Running Agents") |
| Assist brand | Assist | Panel `assist` |

When the panel is open, title-band pills switch **Assist** / **Agents**. Escape, the backdrop, and the chevron tab close it. Desktop width is resizable (320-960px, default 440). Width is stored in `localStorage` key `neo_pulse_assist_sidebar_width`. Open state and panel live in `sessionStorage` (`neo_pulse_pulse_assist_open`, `neo_pulse_sidebar_panel`). Legacy `neo_pulse_agent_runs_open=1` still counts as open.

Assist cards with `navigate.kind === "agentRuns"` label **Open Running Agents** and call `openSidebar(runId)`.

## Dispatch (creates a run)

All three call `POST /api/agent-runs` via `startRun` / `startRunFromTask`. Typed `AgentRunSource`: `pulse_assist` | `task_manager` | `workflow`.

| Source | `source` | Trigger |
| --- | --- | --- |
| Pulse Assist Build | `pulse_assist` | Card `type: automation_dispatch` + **Run automation** |
| Task Manager | `task_manager` | **Execute with agent** (`startRunFromTask`). Needs a client site id. |
| Pulse Forge workflow | `workflow` | `action_agent` nodes in `src/lib/workflow/workflow-runner.ts` |

Starting a run opens the Agents panel and selects that run unless `openSidebar: false`.

## List contents

`AgentRunsPanel` does **not** show only `queued` / `running`. Visible rows are:

1. Active (`!isAgentRunTerminal`)
2. Interrupted (`failed` or `cancelled` that are resumable, have `checkpoint.totalCount`, or have `errorMessage`)
3. Other `failed`
4. `done` updated in the last **30 minutes**

Empty copy: "No automations running. Start one from Pulse Assist Build or execute a task with an agent."

Folders: **client** (WordPress site name, or **Unassigned**) then **bucket**. Auto-expand the client/bucket that holds an active or selected run.

| Bucket label | When |
| --- | --- |
| Pages / Posts / SAP / All | `plan.clientRunContract.targetBucket` (or inferred endpoint/subtype / `sitemapSource`) |
| Reporting | recipe `gsc_reporting` |
| Research | recipe `local_dominator_export` |
| Editorial | recipe `post_creator` |
| Meta | recipe `overview_pages_meta_batch` |
| Other | fallback |

`content_optimizer_bulk` uses the sitemap/target bucket, not a dedicated recipe folder.

## Card and details

`AgentRunCard` expands into `AgentRunsDetailsDrawer` (progress log, hosted files, cancel, resume). Resume shows when `isAgentRunResumable` (failed/cancelled with remaining checkpoint work). Cancel shows while status is not terminal.

Server-mode post creator runs skip the browser tab lease. Worker: `neo_pulse_app_agent_run_worker`. See the [API overview](api/agent-runs/overview.md#server-execution-post-creator).

## Clear all

Agents title band **Clear all** (hidden when `runs.length === 0`):

1. `POST /api/agent-runs/{id}/cancel` for every non-terminal run
2. `POST /api/agent-runs/clear` (terminal statuses only; after cancel, the former active runs qualify)
3. Local list emptied

That is broader than the API helper alone, which only deletes already-terminal rows.

## Source map

| Piece | Path |
| --- | --- |
| Shell / harness bootstrap | `src/components/agent-runs/AgentRunsShell.tsx` |
| Live sidebar | `src/components/pulse-assist/PulseAssistRoot.tsx`, `PulseAssistSidebarShell.tsx` |
| List / folders | `AgentRunsPanel.tsx`, `src/lib/agent-runs/agent-run-grouping.ts` |
| Context | `src/contexts/agent-runs-context.tsx` |
| Types / recipe map | `src/lib/agent-runs-types.ts` (`taskExecutionKindToRecipe`) |
