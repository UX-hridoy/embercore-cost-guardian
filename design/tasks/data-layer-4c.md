# Task card: Phase 4c, finishing the data layer

_For the Feature Engineer. Written 2026-11-29 by the main session (Tech Lead)._

4b was reviewed and is good. The Tech Lead answered its open points in `plan/data-contract.md`. This card implements those answers, which completes Phase 4. It is a short card.

## Read first

1. Your 4a and 4b work in `src/api/` and its README.
2. `plan/data-contract.md`. **Changed after your 4b report** (search for "New"):
   - Action: `undoSteps`, `trigger`, `attempt`; `undoing` follows `undoSteps` (about 1 min 40 s, as 02.6 says), not 30 s
   - Budget: the **No budget** rule (nullable `limit` and threshold fields; `getBudget` always answers; spend still filled)
   - Instance: `nextJobAt`
   - Section **8a, Guardian status**: `getGuardianStatus()` with `state`, `dataUpdatedAt`, `lastCheckAt`; and the Guardian settings fields as you built them, with the select options now decided
   - Section 9: **Retry** (`retryAction`), **A budget rule** (approve now, run at the trigger), Cancel, and re-proposing after an undo
3. `plan/edge-cases.md` rows A4, A12, B4, B8, B9, B10, C1, C3, C4, D4.
4. Screens: 02.5, 02.6, 02.19 (undo steps and their copy), 03.1 and 03.2 (the pause rule: step 1 "Wait for $9,500"), 01.5 (stale), 01.8 ("Check again at 09:00"), 01.10 (no budget), 04.1 (settings). Figma file `yIa9KTivOAEPgLjszSBXwc`, read-only, compact queries.

## What to build

1. **Undo steps.** The three steps from 02.5, 02.6 and 02.19, word for word, timed to add up to the "took 1 min 40 s" of 02.6. `undoing` follows them; a failed undo fails at the step the screen shows. The undo log rows follow the steps.
2. **Retry.** `retryAction(id)` on a failed action: `attempt` goes up, the steps start again at the re-check, and after a failed stop the snapshot step is skipped because the snapshot exists. In `snapshot-failure` and `stop-failed`, the first attempt fails and the retry succeeds, so "Retry" can be shown working. Keep undo retry as you built it.
3. **The budget rule on Monday.** Monday's open budget finding `ins_20a` proposes the graceful stop of the most expensive unprotected job with `trigger: { atSpend: 9500 }`, as 03.1 draws. Approving it sets `approved` and step 1 "Wait for $9,500" is active; when the clock brings spend to $9,500 (around Wednesday 00:30) it runs as in `budget-day`. It can be withdrawn with `cancelAction` until then. In `budget-day` and `over-budget`, where spend is already past the trigger, approval runs at once as you built it.
4. **Done findings.** Because of item 3, the Done row "Pause rule set at 95%" contradicts Monday's open proposal. Replace it with another outcome in the same voice so Done stays at 14, and list the new headline in your report. (The owner is being asked whether screen 01.9 changes to match.)
5. **No budget.** `no-budget` returns a Budget with `limit: null` and the spend fields filled as on 01.10; no pace, forecast or budget findings. `updateBudget` with a limit creates the budget and the forecast appears.
6. **Guardian status.** `getGuardianStatus()`: `live` normally, `stale` in `stale-data` with `dataUpdatedAt` 12 minutes before now, `paused` in `paused`, and `offline` in `load-error` (or that scenario's reads fail as now; say which and why). Store `dataUpdatedAt` in the scenario state; do not work it out from the 40-minute readings.
7. **Settings options.** The select values decided in section 8a: idle for 1, 2, 4 or 8 hours; mute 1, 3, 7, 14 or 30 days; ignore data older than 5, 10, 15 or 30 minutes. `muteDays` and `staleAfterMinutes` must change the agent's behavior (a dismissal mutes for the set days; data counts as stale after the set minutes); `idleForHours` changes when a finding becomes sure.
8. **Queued job.** `nextJobAt` on the queued machine in `blocked-findings`, so its row can say "Check again at 09:00".
9. **Re-proposal after undo.** After `undone`, the finding is `watching` blocked by `just-started` for 30 minutes; if the resource stays idle for `idleForHours` after that, the agent proposes again with a new action. Test it with the fake clock.

Tests for each item, in the same style as 4b.

## Definition of done

- Every item above is built and tested; schemas and the drift guard cover the new fields.
- `npm run check` passes.
- `src/api/README.md` updated.
- No package added.

## Do not

- Do not commit, push or deploy.
- Do not edit anything outside `src/api/` and `src/features/`. Not `plan/`, `docs/`, `design/`, `src/components/`, `src/styles/`, `src/lib/`, `src/app/`.
- Do not build screens. Do not start or stop the dev servers.
- Do not invent agent behavior; report anything the contract and screens still do not answer.

## Report back

Short, plain English, leading with anything that needs a decision: what you built per item, decisions and why, disagreements found, new wording, the final `npm run check`, and what you did not do.
