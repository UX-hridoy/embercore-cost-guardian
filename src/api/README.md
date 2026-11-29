# src/api: the data layer

Every piece of data enters the app here and is validated with Zod. Owner: Feature Engineer.

## How the layers fit

```
screen ──> api (client.ts) ──> Transport (the door) ──> mock backend (today) / real server (later)
             │ validates every response with its Zod schema
             └ throws ApiError { kind, message, detail } on any failure
```

| File                | What it does                                                                                                       |
| ------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `index.ts`          | The only import path for screens: `api`, `ApiError`, the derived figures, the scenario controls, the types         |
| `clock.ts`          | `currentTime()`: the one "now" for screens (the mock's demo clock, or the real time with a real backend)           |
| `client.ts`         | The contract's functions. Checks request bodies, sends them, parses every response                                 |
| `errors.ts`         | `ApiError` and its kinds: network, invalid-response, invalid-request, not-found, conflict, blocked-by-rule, server |
| `transport.ts`      | The `Transport` interface and the mock/http switch                                                                 |
| `http-transport.ts` | The real `fetch` transport. Cookies only (`credentials: "include"`), no tokens or keys                             |
| `derive.ts`         | Figures the contract says are worked out, not stored: forecast days, pace, share used. `hasBudgetLimit` first      |
| `scenarios.ts`      | `listScenarios()`, `selectScenario(id)`: demo controls, mock mode only                                             |
| `schemas/`          | One Zod schema per contract item, with its TypeScript type                                                         |
| `mock/`             | The mock backend that lives in the browser (below)                                                                 |

The mock backend, in `mock/`:

| File                        | What it does                                                                                  |
| --------------------------- | --------------------------------------------------------------------------------------------- |
| `server.ts`                 | Routes requests to handlers over the in-memory state                                          |
| `actions.ts`, `settings.ts` | The mutations, with the agent's rules enforced (stale data, protected, re-check, undo window) |
| `guardian-settings.ts`      | Guardian settings and status: pause and resume, the idle rule, live / stale / paused          |
| `agent.ts`                  | The simulated agent: confidence, blockers, step wording, how an action and an undo unfold     |
| `world.ts`                  | Writes lasting effects (log rows, stopped or resumed billing) once due; starts budget rules   |
| `reproposal.ts`             | After an undo: Watching for 30 minutes, then a new proposal once idle for `idleForHours`      |
| `log-rows.ts`, `log.ts`     | The words of every activity row (screen 05.1), and adding a row                               |
| `summary.ts`                | The Activity page's "This month" card, worked out from findings and actions                   |
| `views.ts`                  | Turns the state into contract data at a moment: instances, actions and their steps, findings  |
| `budget-view.ts`            | The budget at a moment: spend, spend per resource, money saved, burn rate, forecast           |
| `words.ts`                  | The plain-English bits the mock writes into its data: first names, "4 minutes", "$9,500"      |
| `readings.ts`               | Deterministic readings (no `Math.random`), with `random.ts`                                   |
| `billing.ts`                | Money in whole cents, so sums are exact                                                       |
| `clock.ts`                  | The one clock: Monday 24 Nov 2025 08:04 UTC plus real elapsed time; a fake clock for tests    |
| `mock-transport.ts`         | The Transport over the mock: one per tab, a reload restarts the scenario, ~300 ms latency     |
| `testing.ts`                | `createTestApi(scenarioId)`: an API over a fresh scenario and a fake clock                    |
| `scenarios/`                | One file per scenario, plus `index.ts` that lists them                                        |

Stop without snapshot (edge case B5, screen 02.17): `approveAction(id, { withoutSnapshot: true })`
runs a Snapshot & stop with no snapshot step (three steps: re-check, stop, confirm). The action then
has `withoutSnapshot: true`, no storage cost and the full saving ($215.28 a day for the hero), and the
log says "Sam approved: stop without snapshot". `retryAction(id, { withoutSnapshot: true })` does the
same after a failed snapshot. Refused for anything but a Snapshot & stop, once a snapshot exists, and
by every rule an approval obeys (stale data, protected and the rest). Guardian never chooses it.

An action's status runs: `proposed` → `running` → `completed` (or `failed`, or `cancelled` when the
re-check finds a reason not to act). `retryAction` runs a failed action again from the re-check, with
`attempt` one higher; after a failed stop the snapshot step is skipped (done in no time), because the
snapshot exists. A planned failure hits attempt 1 only, so Retry can be shown working.

A budget rule has a `trigger` (`{ atSpend: 9500 }`). Approved before spend reaches it, it waits as
`approved` with step 1 running; when the clock brings spend there it runs as usual. `cancelAction`
withdraws a proposal, or turns off a rule still waiting. Turning a waiting rule off keeps the finding
open and proposes a fresh rule at once (a new action id). `updateBudget` moves the trigger of a
waiting rule (and of a proposal) to the pause point of the new limit, and closes an open budget
finding as `budget-raised` (with `limitBefore`) when the forecast no longer reaches the limit
(`mock/budget-rules.ts`, contract section 9).

Machines also say until when reserved capacity is held (`reservedUntil`), and each reading says what
the last activity was and who it came from (`lastActivityKind`, `lastActivityBy`; null when unknown).
When a teammate's request wins the race before a re-check (`raced`, `raced-teammate`), it becomes
the machine's last activity, so the panel can say who started the new job or stopped the machines.

After a completed stop, `undoAction` gives `undoing` while the three `undoSteps` run (1 min 40 s;
the machines run and bill again when step 2 ends), then `undone`, or `failed` at the step that
failed; a failed restart is retried with `undoAction` while the undo window is open. After `undone`
the finding is Watching, blocked by `just-started` for 30 minutes; once idle for `idleForHours`
more, Guardian proposes again with a new action (`act_601`, …).

Nothing in the mock runs on a timer. An action's progress is worked out from the time it was approved
and the clock, so polling `getAction(id)` shows the steps advancing, and a test can jump to any moment.

## Using it in a screen

```ts
import { api, isApiError, formatSomething } from "@/api";

try {
  const { insight, action } = await api.getInsight("ins_19c");
} catch (error) {
  if (isApiError(error, "blocked-by-rule")) showReason(error.message); // already plain English
}
```

Sparklines: `api.getResourceReadings("clu_02", { hours: 48, points: 18 })` returns 18 averaged readings
(one per 160 minutes) of GPU, CPU, GPU memory share, network and cost; the default `{ hours: 48 }`
returns the Idle Timeline's 72.

Guardrails: `api.getGuardianSettings()` returns `paused`, `pausedBy`, `pausedAt`, `idleRule`
(`idleForHours` 1/2/4/8, `muteDays` 1/3/7/14/30, `staleAfterMinutes` 5/10/15/30), `autonomy` (04.1's
four rows, in order) and `protectedResourceIds`. `api.updateGuardianSettings({ paused: true })`
pauses Guardian. The idle rule changes the agent: a dismissal mutes for `muteDays`, data older than
`staleAfterMinutes` is stale (no approvals, no proposals, status `stale`), and a proposal after an
undo waits `idleForHours`.

Header: `api.getGuardianStatus()` returns `state` (`live`, `stale`, `paused`), `dataUpdatedAt`,
`lastCheckAt`, and `switchedOnAt`, `switchedOnBy` and `firstCheckAt` (switch-on plus `idleForHours`):
before `firstCheckAt` Guardian has too few measurements to call anything idle (first use, 01.2). When the backend cannot be reached (`load-error`) it fails with a `network` error like
every read; the screen shows the `offline` tone for that.

Budget: with no budget set, `getBudget` answers with `limit`, the thresholds and the forecast `null`,
and spend filled. Check `hasBudgetLimit(budget)` before `percentUsed`, `paceMultiple` and the rest;
`updateBudget(scope, { limit })` creates the budget with the drawn thresholds (80% and 95%).

Time: `currentTime()` is "now" on the data layer's clock. Screens never call `Date.now()`.

Done findings: every resolved, dismissed or muted finding has `closedAt`, when it left "open" or
"watching" (null otherwise; the Done tab sorts by it, newest first). It is stamped when a stop
completes, a re-check closes the finding, or someone dismisses or mutes it, and cleared when an undo
puts the finding back to Watching. A budget finding closed by raising the budget has `limitBefore` ("$8,000 limit").
A budget action names the job it would pause in `targetResourceId` ("· pause target"); other
actions have null. The activity summary has `savedPreviousPeriod` (October, "+18% vs October"),
null when there was no previous period.

Activity: each row has `message`, a second line `detail` and an `amount` (`{ usd, per, effect }`,
formatted by the screen). `api.getActivitySummary()` gives the "This month" card of 05.1.
`getActivity` also filters by who acted (`actor`: `guardian`, `people` for any email, `system`) and
pages back with `before` (the id of the last row shown): `{ limit: 21, before: "evt_312" }` gives
the next page of 05.1's "Load older" (20 shown, the 21st says there is more). An unknown `before`
is `not-found`.

Guardrails (5e): an instance says who protected it (`protectedBy`, "protected by Sam"; null when not
protected or unknown); `setProtected` records the current user or clears it. `updateAutonomy`
refuses anything but `suggest-only` for `delete-storage` (agent-behavior.md, section 3: Suggest only,
always). A finding closed because a teammate stopped its machines first (`raced-teammate`) says how
in `stoppedOutside` (`{ by, at, via, withSnapshot }`; 02.15's "Stopped from the Instances page at
08:07, with a snapshot."); null on every other finding.

Money and time are formatted in `src/features/shared/format.ts`, never here.

## The scenarios

Every scenario starts on Monday 24 Nov 2025 at 08:04. Choose one with `selectScenario(id)`;
`listScenarios()` lists them. Most are Monday morning with one fact changed.

| Id                          | What it shows                                                                     | Screen       |
| --------------------------- | --------------------------------------------------------------------------------- | ------------ |
| `monday-morning`            | The hero: 3 idle H100s, budget at 82% with a pause rule proposed, Done 14         | 01.1, 01.9   |
| `all-clear`                 | Nothing wasted, $17,800 of $25,000, on track                                      | 01.4         |
| `loading-slow`              | Monday with a 3 second wait on every request                                      | 01.3         |
| `load-error`                | Every read fails, `getGuardianStatus` too (the header shows offline)              | 01.7         |
| `stale-data`                | Data arrived at 07:52 and ages; status `stale`, approving is refused              | 01.5         |
| `paused`                    | Guardian paused by Sam at 07:14; no new findings                                  | 01.6         |
| `blocked-findings`          | Watching 5: protected, serving, queued job (next at 09:00), part of a job, active | 01.8         |
| `busy-gpu`                  | No idle cluster; only the low-confidence eval-runner                              | 02.10        |
| `medium-confidence`         | The hero at Medium: network still 4.2 MB/s                                        | 02.9         |
| `limited-signals`           | The hero without the helper program: capped at Medium, last activity unavailable  | 02.11        |
| `scratch-disk`              | 340 GB on the hero's scratch disk would be erased                                 | 02.12        |
| `reserved-and-spot`         | 3 unused reserved H100s (no saving, no proposal) and 2 idle spot H100s (proposal) | 02.13        |
| `snapshot-failure`          | Approve: the snapshot fails, nothing stopped; `retryAction` works                 | 02.16        |
| `stop-failed`               | Approve: the stop times out; still billed; retry skips the snapshot and works     | 02.18        |
| `raced`                     | Approve: a new job started 40 seconds before the re-check; cancelled              | 02.14        |
| `raced-teammate`            | Approve: Priya stopped it (Instances page, snapshot) 4 min before; cancelled      | 02.15        |
| `undo-failed`               | Approve, then undo: the restart fails at step 2, snapshot kept; retry works       | 02.19        |
| `automatic-overnight`       | Automatic mode stopped the hero at 03:12; undo closed at 03:25                    | 02.8         |
| `budget-day`                | Spend at 95.8%, past the trigger: approving the rule runs it at once              | 03.1 (steps) |
| `budget-day-no-checkpoint`  | The same without a known checkpoint                                               | 03.2 (steps) |
| `budget-rule-no-checkpoint` | Monday at 82%, finetune-llama-70b with no known checkpoint; the rule waits        | 03.2         |
| `over-budget`               | $10,012.40 of $10,000, hard stop off, nothing stopped                             | 01.10        |
| `on-track`                  | Budget raised to $14,000: 59%, no forecast to reach it                            | 01.10, 04.3  |
| `no-budget`                 | No limit: spend filled, no pace or forecast; `updateBudget` with a limit sets one | 01.10        |
| `first-use`                 | Switched on at 07:34: no findings until 09:34, no budget, nothing saved yet       | 01.2         |
| `stress-test`               | 50-character names, $150,000 budget, 8 clusters per list, 1,217 findings          | 01.11        |

The action screens (02.2 to 02.7) are reached from `monday-morning` by approving `act_55` and
waiting: about 3 minutes to Done, then `undoAction` within 10 minutes for 02.5 and 02.6 (1 min 40 s
to Undone). The pause rule (03.1, 03.3) is `act_57` on `ins_20a`: approve it and it waits; it runs
when spend reaches $9,500, around Wednesday 00:27, which a test reaches with the fake clock.

## Adding a scenario

1. Write `mock/scenarios/<id>.ts` with a `build<Name>()` function returning a `MockState`. For a
   variant of Monday, call `buildMondayMorning(options)`: `hero` changes the idle cluster (its plan,
   facts, idle behavior), `finetune`, `budget` and `budgetFinding` change the money side, and
   `extra` adds machines, findings, actions, log rows or settings. Add machines' spend with
   `spendOf(machines)` so the budget stays consistent. Make findings with `idleFinding`
   (`findings.ts`), so the agent's rules decide whether a proposal is allowed.
2. List it in `mock/scenarios/index.ts` with a kebab-case id, a name and a one-line description.
3. The drift guard in `schemas/schemas.test.ts` checks it against the contract automatically. Add a
   test for the state it is meant to show.

## Switching to a real backend

Set two environment variables, for example in `.env.local`:

```
NEXT_PUBLIC_API_MODE=http
NEXT_PUBLIC_API_BASE_URL=https://api.embercore.example
```

The client then talks to that server through `http-transport.ts`. The server must speak the same
paths (see `client.ts`) and send the contract's shapes; anything else is stopped at the door as
`invalid-response`. Failures should be `{ "error": { "kind": "…", "message": "…" } }` with the status
codes in `errors.ts` (404, 409, 422 for a rule). The scenario controls do nothing in this mode.
