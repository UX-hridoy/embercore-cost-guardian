# Cost Guardian: Data Contract

_The exact shape of every piece of data. The mock data follows it, the screens read it through `src/api/`, and a real backend would send the same shape. In code, each item becomes a Zod schema (the "security checkpoint"). Money is in US dollars; times are ISO dates in UTC._

_Updated 2026-11-29 for Phase 4 (marked **New** below; the last five lifecycle rules in section 9 are decided but built with the screens in Phase 5): the demo clock, daily spend, `idleSince`, combined cluster readings, one savings figure, and the answers to the Feature Engineer's Phase 4a questions._

## 0. The demo clock (New)

`currentTime()` (New), exported from `src/api`, is the one "now" for screens: the mock clock's time in mock mode, the real time with a real backend. Screens never read the time any other way.

The mock data is a fixed moment: **Monday 24 November 2025, 08:04 UTC.** November 2025 is used because its weekdays match every screen ("Mon 24 Nov", "Wednesday afternoon" on the 26th, "Muted until 3 Dec"); 24 November 2026 is a Tuesday. All mock times are written relative to this moment, the API layer takes its time from one injectable clock (so tests and the simulated agent agree), and the screens show times in UTC to match Figma. The year is never shown.

## 1. Instance (a rented GPU machine)
| Field | Example | Notes |
|---|---|---|
| id | `inst_7f3a` | |
| name | `training-cluster-2` | |
| project | `llm-research` | |
| owner | `maya@acme.ai` | |
| gpuType | `H100` | One of: B200, H200, H100, A100-80GB, L40S, RTX4090 |
| gpuCount | `3` | 1–8 |
| capacityType | `on-demand` | on-demand / spot / reserved. Reserved is never proposed for a stop |
| workloadType | `training` | training / notebook / serving / batch-job / unknown. Serving is never proposed for a stop |
| clusterId | `clu_02` | null for a single machine. Idle is judged per cluster |
| guestAgent | `true` | false = login, notebook and process signals are unavailable; confidence capped at medium |
| scratchDiskUsedGb | `0` | Data on the temporary disk, erased on stop |
| jobState | `none` | none / queued / running / finished. From Embercore's job system |
| checkpointPath / lastCheckpointAt | null / null | Only known if the user set where checkpoints are saved |
| region | `us-east` | |
| status | `running` | provisioning / running / stopping / stopped / snapshotting / restarting / error |
| reservedUntil | null | **New.** For reserved capacity: when the reservation ends ("reserved until Mar 2027" on 02.13). null otherwise |
| nextJobAt | null | **New.** When a queued job is due to start, so a blocked finding can say "Check again at 09:00" (01.8). null when nothing is queued |
| pricePerGpuHour | `2.99` | Within the real ranges from research |
| startedAt | `2025-11-21T18:04:00Z` | |
| protected | `false` | true = the agent must never touch it |
| protectedBy | `sam@acme.ai` or null | **New.** Who protected it ("protected by Sam" on Guardrails) |
| tags | `["fine-tune"]` | |

## 2. Metrics (one reading per instance, over time)
| Field | Example | Notes |
|---|---|---|
| instanceId | `inst_7f3a` | |
| timestamp | `2025-11-24T08:00:00Z` | |
| gpuUtilization | `4` | % (0–100) |
| vramUsedGb / vramTotalGb | `12` / `80` | |
| cpuUtilization | `2` | % |
| networkMBps | `0.1` | **Renamed.** Megabytes per second, as the screens show ("4.2 MB/s"). Was `networkMbps` |
| powerWatts | `68` | Supporting evidence |
| gpuProcesses | `[{ name: "jupyter", vramGb: 12 }]` | Supporting evidence. null without the guest agent |
| lastActivityAt | `2025-11-23T23:10:00Z` | Last login, notebook run or API call. Login and notebook need the guest agent |
| lastActivityKind, lastActivityBy | `api-call`, `maya@acme.ai` | **New.** What the last activity was (login / notebook / api-call) and who, so the evidence can say "The last API call came from maya@acme.ai". null when unknown |

## 2a. Resource readings, combined per cluster (New)
Idle is judged per cluster, but metrics arrive per instance. The API layer combines them into one series per resource (a cluster, or a single machine) for the Idle Timeline and the evidence sparklines.

| Field | Example | Notes |
|---|---|---|
| resourceId | `clu_02` | A cluster id, or an instance id for a single machine |
| stepMinutes | `40` | The time between readings. 72 readings cover 48 hours |
| readings | list | Each: `{ timestamp, gpuUtilization, cpuUtilization, vramUsedPercent, networkMBps, costUsd }`. Utilizations are averages over the cluster's machines; `networkMBps` is the average per machine, because the idle rule (under 1 MB/s) applies per machine. Any value is `null` for a missing reading (drawn as a gap). `costUsd` is `pricePerGpuHour × gpuCount × stepMinutes / 60`. One call gives every evidence sparkline for a cluster |

`getResourceReadings(resourceId, { hours, points? })`: with `points`, readings are averaged into that many equal buckets (18 for a sparkline).

## 3. Budget
| Field | Example | Notes |
|---|---|---|
| id | `bud_01` | |
| scope | `project:llm-research` | |
| limit | `10000` | $ |
| period | `monthly` | daily / weekly / monthly |
| spentToDate | `8240` | $ |
| burnRatePerHour | `31.20` | $ per hour for everything running |
| forecastLimitReachedAt | `2025-11-26T16:30:00Z` | null if it won't be reached this period |
| warnAtPercent | `80` | |
| proposePauseAtPercent | `95` | |
| hardStopEnabled | `false` | |

**No budget (New).** `getBudget` always answers. With no budget set, `limit`, `warnAtPercent`, `proposePauseAtPercent` and `forecastLimitReachedAt` are `null`, and there is no pace, forecast or budget finding; spend fields are still filled, as screen 01.10 shows. "Set a budget" calls `updateBudget` with a limit.
| spendByResource | list | **New.** `[{ resourceId: "clu_02", amount: 3049.17 }, …]`: this period's spend per cluster or single machine, largest first. Adds up to `spentToDate`. The "Driving spend" list reads it |
| savedThisPeriod | `1240.00` | **New.** $ saved this period by Guardian's completed actions. The "Saved this month" card reads it |
| periodStart | `2025-11-01T00:00:00Z` | **New.** First moment of the current period |
| periodDays | `30` | **New.** Length of the period in days |
| dailySpend | list of days | **New.** One entry per day so far: `{ date: "2025-11-24", amount: 251.68, complete: false }`. Today is the last entry, with `complete: false`. The Spend Chart draws these |

**Forecast days (New).** The forecast is not stored. The API layer derives one amount per remaining day of the period: `burnRatePerHour × 24`, labelled "around" and drawn as a forecast, never as recorded spend. Today's remaining hours are not added to today's bar. If `burnRatePerHour` is 0 there is no forecast (edge case C10).

## 4. Insight (something the agent noticed)
| Field | Example | Notes |
|---|---|---|
| id | `ins_19c` | |
| type | `idle` | idle / unused-commitment / budget-forecast / idle-storage |
| status | `open` | open / watching / snoozed / muted / dismissed / resolved |
| resourceIds | `["inst_7f3a"]` | |
| headline | "3 H100s in training-cluster-2 look idle" | Plain English |
| confidence | `high` | high / medium / low. **`null` for a `budget-forecast` insight:** a forecast is arithmetic, not counted signals, and the table shows a "Forecast" chip instead. Its `confidenceReason` states the basis ("Based on 4 clusters at $31.20/hour") |
| confidenceReason | "All 5 signals agree for 24 hours" | |
| blockedBy | null | protected / serving / job-queued / recent-activity / partial-cluster / just-started / stale-data. When set, there is no proposed action |
| limitedSignals | `false` | true when the guest agent is missing |
| mutedUntil | null | Set by "dismiss: actually busy" (7 days) |
| resolvedReason | null | e.g. became-busy, stopped-by-other, budget-raised |
| evidence | list of signals | Each: signal name, value, threshold, time range, passes yes/no |
| costSoFar | `214.20` | $ |
| savingsPerDay | `214.88` | $, net of snapshot storage: 3 × $2.99 × 24 h = $215.28, less $0.40/day to store the snapshot. Always shown as "up to … if it stays idle". 0 for reserved capacity |
| idleSince | `2025-11-23T08:10:00Z` | **New.** When the resource actually went idle (the job ended). The Idle Timeline marks this. Differs from `detectedAt`, which is when the agent was sure (2 h later) |
| proposedActionId | `act_55` | null when the agent only mentions it (low confidence) |
| detectedAt | `2025-11-23T10:10:00Z` | When the agent became sure: `idleSince` + 2 hours of agreeing signals |
| snoozedUntil | null | |
| dismissReason | null | e.g. "actually-busy" |
| closedAt | null | **New.** When the finding left "open" or "watching" (resolved, dismissed, muted). The Done tab sorts by it, newest first, as screen 01.9's note says |
| stoppedOutside | null | **New.** When someone stopped the resource outside Guardian before its action ran (B2, screen 02.15): `{ by, at, via: "instances-page" \| "api" \| "console", withSnapshot }`, so the panel can say "Stopped from the Instances page at 08:07, with a snapshot." null otherwise |
| limitBefore | null | **New.** For a budget finding resolved by raising the budget: the limit before (8000), shown as "$8,000 limit". null otherwise |

## 5. Agent action (something the agent proposes or does)
| Field | Example | Notes |
|---|---|---|
| id | `act_55` | |
| insightId | `ins_19c` | |
| type | `snapshot-and-stop` | notify / snapshot-and-stop / graceful-stop-job / hard-stop / delete-storage |
| status | `proposed` | proposed / approved / running / completed / failed / **undoing** / undone / cancelled. `undoing` (New) is the "Restarting…" state of screens 02.5 and 02.6; it follows `undoSteps` (about 1 min 40 s, as 02.6 says), then `undone` |
| restartable | `true` | Files are kept; running programs are not restored |
| lostOnStop | `["Programs in memory"]` | Plain-English list; includes scratch disk data when present |
| notifies | `maya@acme.ai` | The owner, told when the action completes |
| impact | "Stops 3 GPUs · keeps an 80 GB snapshot · saves up to $214.88/day" | Plain English, plus the numbers below |
| savingsPerDay | `214.88` | Net of snapshot storage, same as the Insight |
| snapshotStoragePerDay | `0.40` | **New.** $ per day to keep the snapshot |
| undoSteps | list of steps | **New.** Same shape as `steps`. Empty until an undo starts. For a stop: "Check the GPUs are still held for you" (4 s), "Start the 3 instances from their disk" (90 s), "Confirm they are running and log the undo" (6 s), the 1 min 40 s of screen 02.6. Billing resumes when step 2 ends |
| trigger | `{ atSpend: 9500 }` or null | **New.** For a budget rule: the action waits in `approved` until spend reaches this amount, then runs (screen 03.1, step 1 "Tell you when spend reaches $9,500") |
| attempt | `1` | **New.** Goes up by one each time a failed action is retried |
| withoutSnapshot | `false` | **New.** true when a person chose "Stop without snapshot" (screen 02.17): there is no snapshot step and the saving is the full price. `approveAction(id, { withoutSnapshot? })` and `retryAction(id, { withoutSnapshot? })` take it as an optional body. Refused for budget actions, once a snapshot exists, and on stale data |
| targetResourceId | `clu_03` or null | **New.** For a budget action: the job it would pause ("finetune-llama-70b · pause target"). null for other actions, whose resources are on the insight |
| snapshotSizeGb | `80` | |
| steps | list of steps | Each: label, status, time. Re-check → Snapshot → Stop. Each has an estimated duration |
| approvedBy | `sam@acme.ai` | null if automatic |
| executedAt | null | |
| undoExpiresAt | null | executedAt + 10 minutes: how long Embercore holds the same GPUs |
| error | null | A plain-English message on failure |

## 6. Activity event (one row in the log)
| Field | Example | Notes |
|---|---|---|
| id | `evt_301` | |
| timestamp | `2025-11-24T08:14:00Z` | |
| actor | `guardian` | guardian / a user's email / system |
| kind | `action-approved` | insight-created / action-proposed / action-approved / action-completed / action-failed / **action-cancelled** / action-undone / insight-dismissed / insight-resolved / setting-changed. `action-cancelled` (New) is a re-check that found the resource busy, or a withdrawn proposal; `insight-resolved` (New) is a finding that closed itself. **`action-step`** (New) is a step of a running action: "Re-checked: still idle", "Snapshot of the 80 GB disk saved", "Stopped 3 H100s…"; "Billing stopped" stays `action-completed` |
| message | "Sam approved: snapshot & stop" | The first line, as screen 05.1 shows it |
| detail | "From the review panel" | **New.** The second line, or null |
| amount | `{ usd: 8.97, per: "hour", effect: "saves" }` | **New.** Or null. `per` is hour / day / null; `effect` is saves / costs / wasted. The screen formats it ("−$8.97/hr", "$17.94 wasted") |
| refs | insight, action and resource ids | Links to the related items |

## 6a. Activity summary (New)
The "This month" card of screen 05.1. Read with `getActivitySummary()`. Every count is worked out from the findings and actions, never stored.

| Field | Example |
|---|---|
| periodStart | `2025-11-01T00:00:00Z` |
| saved, savedByWeek | `1240.00`; `[{ weekStart, amount }]` ($180, $310, $290, $460) |
| savedPreviousPeriod | `1050.85` | **New.** Saved last period (October), for "+18% vs October". null if there was no previous period |
| actionsTaken, approved, automatic, undone | `6`, `4`, `2`, `0` once the hero is stopped (5, 3, 2, 0 before) |
| stoppedIdleClusters, pausedJobsAtBudget, mutedAsBusy | `6`, `0`, `3` |

## 7. Autonomy setting
| Field | Example |
|---|---|
| actionType | `snapshot-and-stop` |
| level | `ask-first` (suggest-only / ask-first / automatic) |
| conditions | high confidence only; never protected resources |
| approvalCount | `5` (drives the "automate it?" prompt) |

## 8. Guardian settings (New)
What the Guardrails page (04.1) reads and saves, apart from the budget. Read with `getGuardianSettings()`, saved with `updateGuardianSettings(...)`, `updateAutonomy(...)` and `setProtected(...)`.

| Field | Notes |
|---|---|
| paused | `true` when a person paused Guardian (edge case D4). It stops creating findings; nothing else changes |
| idleRule | The three choices under "When something counts as idle", with the values the 04.1 selects offer |
| autonomy | The list of Autonomy settings (section 7) |
| protectedResourceIds | The resources Guardian must never touch |

## 8a. Guardian status (New)
What the header's Agent Status shows. Read with `getGuardianStatus()`.

| Field | Notes |
|---|---|
| state | `live` / `stale` / `paused` / `offline`, the four tones of the Agent Status component |
| dataUpdatedAt | When the newest measurements arrived. Data older than `idleRule.staleAfterMinutes` makes the state `stale` and shows the "Data is 12 minutes old" banner (A12) |
| lastCheckAt | When the agent last evaluated everything |
| switchedOnAt, switchedOnBy | **New.** When and by whom Guardian was switched on for the project (screen 01.2, "Switched on by sam@acme.ai at 07:34") |
| firstCheckAt | **New.** `switchedOnAt` + `idleForHours`: when Guardian has enough measurements to call anything idle. 01.2's learning state shows until then |

**Guardian settings fields (section 8), as built.** `paused`; `pausedBy` and `pausedAt`, set only while paused; `idleRule: { idleForHours, muteDays, staleAfterMinutes }`; `autonomy` in the order of screen 04.1; `protectedResourceIds` (cluster ids, or instance ids for single machines). The selects offer: idle for 1, 2, 4 or 8 hours; mute 1, 3, 7, 14 or 30 days; ignore data older than 2, 5 or 10 minutes (**changed**: never looser than the agent's 10-minute rule). Defaults are the drawn values: 2 hours, 7 days, 10 minutes. While paused, new findings are held back and appear when Guardian resumes; existing findings can still be approved.

## 9. Lifecycle rules (New)
Answers to questions the first build raised.
- **Retry.** `retryAction(id)` re-runs a failed action, starting again from the re-check (the agent always re-checks before acting). After a failed stop the snapshot already exists, so the retry skips it (B8). A failed undo is retried by calling `undoAction` again while the 10-minute window is open (B10).
- **Every action re-checks before it acts.** A budget pause re-checks when its trigger fires, as a stop does before its snapshot: the job must not be protected or a serving workload, the data must be fresh, and spend must still be at or past the trigger. If any fails, the action is cancelled with the reason and nothing is touched. A budget finding whose rule was cancelled stays open with no proposal (`proposedActionId: null`): the forecast is still true, and no new rule is proposed for a protected job; it is proposed again only if the job is unprotected or the forecast changes. A stop whose cluster is protected during its snapshot is cancelled at that moment: "Protected during the snapshot. Nothing was stopped." Protecting a resource cancels every action on it that has not reached its acting step, whether proposed, approved and waiting, or still in its re-check or snapshot.
- **A budget rule.** Approving the budget finding's proposal (03.1) sets the action to `approved` with its `trigger`; it runs when spend reaches the trigger, and can be withdrawn until then with `cancelAction`.
- **Cancel.** `cancelAction` withdraws a proposal that has not been approved, or a budget rule still waiting for its trigger. Once approved, the action runs; the re-check step is what stops it safely if the resource became busy. If a screen draws a cancel button on a running action, that screen wins and this rule is revisited.
- **Who is told.** Every action that stops or pauses someone else's resource notifies its owner when it completes (B15), idle and budget alike; the panel shows a "Notifies" row before and "Notified" after.
- **After a stop.** The insight becomes `resolved` with `resolvedReason: "stopped"`, and the stopped machines stop counting toward the burn rate.
- **After an undo.** The action goes `undoing` then `undone`. The machines run again and count toward the burn rate. The insight goes to `watching`, blocked by `just-started` for 30 minutes; if the resource then stays idle for a full `idleForHours`, Guardian proposes again with a new action. A failed undo (B10) leaves the snapshot safe and the action `failed` with its message.
- **Turning a budget rule off.** The budget finding stays open and Guardian proposes a fresh rule at once, so it can be turned on again.
- **Raising the budget while a rule waits.** The trigger follows the percentage: it becomes `proposePauseAtPercent` of the new limit. A rule that is only proposed moves too, so its steps never show the old amount. If the forecast no longer reaches the new limit, the budget finding closes as `budget-raised`; a rule already approved stays on, at its moved trigger.
- **Setting a budget where there was none.** Guardian judges the budget at once; if the forecast reaches the new limit this period, a budget finding appears.
- **Changing the idle rule.** New values apply from the next check, including to existing findings.
- **Watching while it waits to be sure again** (after an undo, once the 30-minute block ends, before the new proposal): `blockedBy` stays null and the row says "Checking it stays idle".
- **Done findings.** Resolved, dismissed and muted insights are kept and listed under "Done". They may refer to machines that are now stopped; stopped machines appear in `getInstances()` with `status: "stopped"` and cost nothing now.

## API layer functions (what screens call; mocked for now)
`getInstances()` · `getInstanceMetrics(id)` · `getResourceReadings(resourceId, { hours, points? })` (New) · `getBudget(scope)` · `getInsights(filter)` · `getInsight(id)` · `approveAction(id)` · `undoAction(id)` · `cancelAction(id)` · `snoozeInsight(id, until)` · `dismissInsight(id, reason)` · `getActivity({ actor?: "guardian" | "people" | "system", since?, before? })` (New: `actor` filters by who; `before` pages back by event id, 20 at a time) · `updateBudget(...)` · `setProtected(id, bool)` · `updateAutonomy(...)` · `getAction(id)` (New) · `retryAction(id)` (New) · `getGuardianSettings()` (New) · `updateGuardianSettings(...)` (New) · `getGuardianStatus()` (New) · `getActivitySummary()` (New)

## Mock data scenarios (so every state can be demoed)
1. **Monday morning:** as screen 01.1 draws it: 12 running instances in 4 resources; the high-confidence idle cluster (the hero) and the budget warning in "Needs you"; eval-runner low-confidence in "Watching"; 14 findings in "Done"; the budget at 82% with the limit reached around Wednesday afternoon; the protected `prod-inference`. The medium-confidence case (02.9) is its own scenario
2. **All clear:** nothing wasted (the empty state)
3. **Snapshot failure:** the action fails safely (the error state)
4. **Busy GPU:** low GPU % but high network traffic (a low-confidence example, so no action is proposed)
