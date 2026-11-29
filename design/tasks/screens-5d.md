# Task card: Phase 5d, failure states and the budget review panel

_For the Feature Engineer. Written 2026-11-29 by the main session (Tech Lead)._

5a to 5c are committed (`be63945`): the shell, the dashboard in every state, the findings page, and the review panel with approve, steps, undo and its evidence variants. This card builds what can go wrong in that flow, and the second half of the feature: the budget review panel and its pause rule.

## Read first

1. Your 5a to 5c work, and `design/tasks/screens-5a.md` (its rules, pixel-perfect check, tests and "Do not" list apply unchanged). `design/tasks/screens-5c.md` for how the panel is built.
2. `plan/edge-cases.md` rows B1, B2, B4, B8, B10, C3, C4, C5, C6, C7, C8, C11; `plan/user-flows.md`; `plan/agent-behavior.md` (what the agent may do with a budget: never stop by itself unless hard stop is on; graceful stop from a checkpoint).
3. `plan/data-contract.md`: Action (`trigger`, `attempt`, `targetResourceId`, `withoutSnapshot`), section 9 (Retry, A budget rule, Cancel, and the five rules "built with the screens in Phase 5"), and the **new** fields `reservedUntil` and `lastActivityKind` / `lastActivityBy` (Part 1).
4. `docs/decisions.md` 55 and 56 (focus; Confirm Dialog), 57 (toast), 68 (Figma follows data), 72 to 74 (new: list order; table rows are samples; the Notifies row and Figma winning over the card on the panel footer).
5. Figma (file `yIa9KTivOAEPgLjszSBXwc`, read-only, compact queries; follow every Dev Mode annotation): `02.14 · Re-check failed` (`28072:26807`), `02.15 · Already stopped` (`28097:34961`), `02.16 · Snapshot failed` (`28051:25663`), `02.18 · Stop failed` (`28072:27167`), `02.19 · Undo failed` (`28097:34240`), `03.1 · Budget review panel` (`28074:28644`), `03.2 · Budget review · No checkpoint` (`28074:29067`), `03.3 · Pause rule on` (`28097:35667`), `03.4 · Job paused by rule` (`28097:36069`), and board `06.1` for the "Raise budget" dialog. **02.1 and the other panel frames changed in Figma since 5c**: the Notifies row was added (decision 74), 02.8's waste and time and 02.10's headline were corrected.

## Part 1: items from the 5c review

1. **Focus when the opener is gone.** After a stop completes, closing the panel tried to return focus to "Review & fix", which no longer exists (the idle zone turned "All clear"), so focus fell to the sidebar. When the opener has left the page, send focus to the heading of the section it was in (the Idle Watchdog zone, or the findings table's heading), and test it.
2. **Data additions** (you own `src/api/`): `reservedUntil` on reserved instances (the `reserved-and-spot` scenario: March 2027, so 02.13's chip can read "reserved until Mar 2027"); a queued `sweep-runner-2` in that scenario so 02.13's "sweep-runner-2 is queued" row comes from data (with `nextJobAt`); `lastActivityKind` and `lastActivityBy` on metrics (Monday's hero: an API call by maya@acme.ai on Sunday at 08:12), so the evidence line can say "The last API call came from maya@acme.ai on Sunday at 08:12" as 02.1 draws. Schemas, the drift guard, tests. Then use them in the panel.
3. **Move the `/` redirect** out of `src/app/page.tsx` into `next.config.ts` `redirects()` (read the bundled docs first). The dev server logs "Could not validate `instant` because an error prevented the target segment from rendering" for the page-level redirect. Keep `?scenario=` working when someone opens `/?scenario=…` if the config allows it; say what you did.

## Part 2: the failure states of the idle flow

Each from its scenario, compared with its frame, every message from the data's plain-English error:

| Frame | Scenario | What it must show |
| --- | --- | --- |
| 02.14 Re-check failed | `raced` | Step 1 failed: "It became busy 40 seconds ago. Nothing was changed." The finding closes or returns as the data says; nothing was touched |
| 02.15 Already stopped | `raced-teammate` | "Already stopped by Priya 4 minutes ago", stopped from the Instances page with a snapshot; total wasted |
| 02.16 Snapshot failed | `snapshot-failure` | Nothing stopped; still billing; Retry (`retryAction`) works and the second attempt succeeds |
| 02.18 Stop failed | `stop-failed` | Snapshot kept, still running and billing; Retry re-runs from the re-check and skips the snapshot |
| 02.19 Undo failed | `undo-failed` | "Couldn't restart. Your snapshot is safe."; Retry restart works while the window is open |

Retry keeps the panel in place, shows the new attempt's steps, and the dashboard updates when it ends. The toast and the panel never disagree about what happened.

## Part 3: the budget review panel (03.x)

- The budget finding opens in the same panel (`?finding=ins_20a`), replacing the placeholder from 5c.
- **03.1** (`monday-morning`): cost drivers (Driving spend with the pause target), the forecast, the proposed rule with its steps (step 1 "Tell you when spend reaches $9,500", from the action's `trigger`), what is kept and what is lost, the job's last checkpoint (C5's strong caution when unknown is 03.2), and the footer actions as drawn ("Approve pause rule" and the others).
- **03.2** (`budget-day-no-checkpoint`): the no-checkpoint caution, exactly as drawn.
- **03.3 Pause rule on**: after approving, the action waits in `approved` with its trigger; the panel and the dashboard say the rule is on; "Turn off rule" calls `cancelAction` and then, per contract section 9, the finding stays open with a fresh proposal (build that rule in the data layer if it is not yet: one of the five "built with the screens" rules).
- **03.4 Job paused by rule** (`budget-day`, where spend is past the trigger, so approval runs at once): the graceful stop's steps and result, the resume wording (resume needs a raised budget, 03.4's sentence).
- **Raise budget** (board 06.1): the dialog with its input and Key Value rows (where the warn and pause points move, that the new limit lasts the month). It calls `updateBudget`; per section 9, a waiting rule's trigger follows the new percentage, and an open budget finding closes as `budget-raised` when the forecast no longer reaches the limit. Build those two rules in the data layer if missing, with tests.
- Over budget (`over-budget`, C6): the dashboard's "Review & pause" opens this panel in its over-budget form; nothing is ever stopped automatically while hard stop is off.

## Definition of done

As in 5a: every state matches its frame at 1440 (measured; differences over 1px explained, with screenshots), every figure from the data, keyboard and screen-reader checks (retry buttons, the raise-budget dialog's focus and error state, the steps list announced), a clean console in a fresh tab, unit and component tests, `npm run check` and `npm run build` pass. No new package.

## Do not

As in 5c. You may edit `src/api/` for Part 1 item 2 and the budget rules above. Do not build Guardrails or Activity (card 5e). Do not start or stop the dev servers. Do not commit.

## Report back

As in 5c, leading with anything that needs a decision.
