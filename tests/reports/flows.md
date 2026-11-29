# Flows review (Phase 6)

_Quality Gate, 2026-11-29, against commit `5178f5b`. Chromium only._

## What I ran

End-to-end tests drive the real app in a browser, the way a person would: open an address, click,
type, wait, read what is on screen. They run against a production build that Playwright starts
on port 3100. Each test starts from a `?scenario=` address, and Playwright's **fake clock** moves
time forward, so a stop that takes 2 min 48 s finishes in about a second of test time.

| Spec file                | Area (Figma)                               | Tests  | Result                    |
| ------------------------ | ------------------------------------------ | ------ | ------------------------- |
| `e2e/dashboard.spec.ts`  | Dashboard states at 1440 and 1024 (01.x)   | 24     | 24 pass                   |
| `e2e/findings.spec.ts`   | Findings page (01.8, 01.9)                 | 5      | 5 pass                    |
| `e2e/review.spec.ts`     | Review, stop, undo, snooze, dismiss (02.x) | 14     | 14 pass                   |
| `e2e/failures.spec.ts`   | Failure states (02.14 to 02.19)            | 6      | 6 pass                    |
| `e2e/budget.spec.ts`     | Budget rule and Raise budget (03.x, 06.1)  | 5      | 5 pass                    |
| `e2e/guardrails.spec.ts` | Guardrails (04.x, 06.1)                    | 12     | 11 pass, **1 fails** (F1) |
| `e2e/activity.spec.ts`   | Activity and notifications (05.x, 06.1)    | 9      | 9 pass                    |
| **Total**                |                                            | **75** | **74 pass, 1 fails**      |

What is covered, briefly:

- **Dashboard:** monday-morning, loading-slow (skeleton, then data), load-error (no stale numbers,
  Try again), first-use, all-clear, stale-data (Review disabled with the reason), paused (Resume
  works and the header follows), no-budget, on-track, over-budget, stress-test (1,217 findings,
  122 pages). Each at 1440 and 1024 wide with no sideways scroll. Paging, and an unknown finding.
- **Findings page:** each tab writes `?tab=` into the address; Back walks back through tabs; Done
  is newest first; every Watching row has its reason and no Review button.
- **Review and stop:** open from "Review & fix" and from a link; Back closes the panel; Cancel and
  Escape act on nothing; approve → steps advance one by one → Done ("took 2 min 48 s"); Done →
  toast → Undo from the toast → undo steps → "running again"; Undo from the panel; after 10
  minutes Undo is gone; the activity log has the approval and every step. Stop without snapshot:
  second confirmation starts on Cancel, a reflex Enter cancels, confirming runs 3 steps with no
  snapshot. Snooze 1 hour (hidden, then back after the hour); Dismiss "actually busy" (muted until
  1 Dec, in Done) and "Not now"; Mark as protected (moves to Watching, listed in Guardrails).
- **Failures:** raced (busy again, nothing stopped, leaves Needs you), raced-teammate (already
  stopped by Priya), snapshot-failure (Retry works; Stop without snapshot asks first),
  stop-failed (Retry works and skips the snapshot), undo-failed (Retry restart works).
- **Budget:** approve the pause rule (survives closing; Spend card says "Pause rule on at $9,500";
  logged); Turn off rule proposes a fresh rule; budget-day pauses the job in 4 min 10 s, Resume is
  disabled with its reason, the dashboard's burn rate drops; Raise budget rejects $9,000 and text,
  $14,000 closes the finding (Needs you 2 → 1, Done 14 → 15, "On track").
- **Guardrails:** Save and Discard off until a change; the 04.2 error with "Show me" focusing the
  field; $0 and text rejected; Save → toast → dashboard follows without a reload; Undo in the
  toast restores; Discard; hard stop confirmation (Cancel first, Enter cancels, focus returns to
  the switch); Protect a resource (moves the finding to Watching); leaving with unsaved changes
  asks ("Keep editing" focused); pausing Guardian; Delete idle storage is Suggest only.
- **Activity:** who-tab and period in the address; the 05.2 empty state and Clear filters; Load
  older after 20 rows; rows open their finding (open and closed ones); Export off; notifications
  popover (three newest, Mark all read, focus back on the bell, a notification opens its finding,
  a new action shows as unread).
- **After every change** the tests check the dashboard and findings page agree: tab counts,
  "Wasted right now", burn rate, the Spend card heading.

## Findings

### F1. Clicking a link right after Save asks "Leave without saving? 0 unsaved changes will be lost." — **should fix**

- **What.** On Guardrails, change anything and press Save. While the save is still being sent
  (about half a second in the demo, longer on a real network), click any sidebar link. A
  confirmation appears saying **0** changes will be lost. The save does go through.
- **Why it matters.** It is a false alarm with a confusing number, at the moment the person has
  just done the right thing. On a slow connection it will happen often.
- **Where.** `src/features/guardrails/guardrails-view.tsx:37-38`: the leave guard is armed while
  `form.changes.length > 0`, which stays true until the save finishes and the data is read again.
- **Reproduce.** `npx playwright test e2e/guardrails.spec.ts -g "leaving right after Save"`.
- **Evidence.** `tests/output/playwright/e2e-guardrails-leaving-rig-*/test-failed-1.png` after a
  run shows the dialog with "0 unsaved changes".
- **Suggested fix.** Do not arm the guard while `form.saving` is true (the save already carries the
  changes), or let the click through once the save resolves.

### F2. A newly dismissed finding keeps its open headline in the list — **minor**

- **What.** Dismissing the hero as "actually busy" moves it to Done with status "Muted · Until
  1 Dec" (correct, edge case A15), but its Finding column still reads "3 H100s look idle". The
  dismissed findings in the mock data read "Dismissed as busy".
- **Where.** Data from `dismiss()` in `src/api/mock/settings.ts` keeps the headline; the seeded
  Done rows have their own headlines.
- **Reproduce.** `e2e/review.spec.ts`, "Dismiss with 'It is actually busy'", then look at the Done
  tab.
- **Suggestion.** Either update the headline on dismiss (as a stop does: "3 H100s stopped"), or
  accept that the status column carries it. Owner's call.

### F3. After an undo the dashboard says "Nothing is being wasted" while the restarted H100s idle — **minor, needs a decision**

- **What.** After Undo completes, the 3 restarted H100s run and bill again ($8.97/hr), but the
  Idle Watchdog card shows "All clear · Nothing is being wasted", "Wasted right now $0.00" and
  "12 of 12 GPUs working".
- **Why.** The finding is in Watching, blocked by "just started" for 30 minutes (decided in the
  data contract), so it is not counted. That is consistent with the rules, but the sentence
  "Nothing is being wasted" is a factual claim that is not true for those 30 minutes.
- **Suggestion.** Keep the rule; soften the copy in this case (for example "Guardian is watching
  training-cluster-2 again after the undo").

### F4. A unit test is flaky under load — **should fix**

- **What.** `src/features/review/review-panel-5d.test.tsx`, "02.16: Retry snapshot keeps the
  panel…", failed once in the first full `npm run check` (focus was on the page body instead of
  "Close panel"), then passed three times alone and in the final full run.
- **Why it matters.** A flaky test teaches people to ignore red. It may also hint at a real race
  in `use-keep-focus.ts` when the footer button is replaced.
- **Evidence.** First run log: `expect(element).toHaveFocus()` received `<body>`.

## Things that behave as designed (not findings)

- A full page reload restarts the scenario: the mock lives in the browser tab (decision 66).
  Tests navigate with in-app links to keep state.
- Mark as protected closes the panel instead of showing a protected state in it.

## What I did not check

- Browsers other than Chromium (no Firefox, Safari or mobile runs).
- The 01.10 spend card states and 01.11 stress test beyond "loads, no sideways scroll".
- The 02.10 to 02.13 panels and the spot caution beyond "opens, no stop offered where forbidden".
- Snooze "Tomorrow morning" and "In 1 week", the un-mute action, Customize columns, the Project
  select, the "not part of this prototype" pages beyond loading, and the scenario switcher.
- The Flow 3 trust prompt ("You've approved this 5 times…"): not built.
- Network slowness beyond the `loading-slow` scenario; the real `http` transport.

## Re-check, 2026-11-29

Re-run against the engineers' uncommitted fixes. The Playwright server is now built and started
with `NEXT_PUBLIC_DEMO_TOOLS=true`, because `?scenario=` works only with the demo switch
(decision 77); that changes the test setup, not what is tested. Full e2e suite run twice: all
75 flow tests passed in both runs.

| Finding                                                        | Status                             | How I verified                                                                                                                                              |
| -------------------------------------------------------------- | ---------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1. "Leave without saving? 0 unsaved changes" right after Save | **Fixed**                          | "leaving right after Save does not claim there are unsaved changes" passes in both runs                                                                     |
| F2. Dismissed finding keeps its open headline                  | **Fixed**                          | `dismiss()` now sets "Dismissed as busy" or "Dismissed for now" (read in `src/api/mock/settings.ts`); the Done-row test still passes                        |
| F3. "Nothing is being wasted" right after an undo              | **Still open (minor)**             | The sentence is unchanged in `src/features/dashboard/model/idle-states.ts:111`; it needs an owner decision on the wording, not a code fix                   |
| F4. Flaky unit test `review-panel-5d.test.tsx` 02.16           | **Fixed, as far as one run shows** | The test and `use-keep-focus.ts` were changed; it passed in the full `npm run check` (1,451 of 1,451). One clean run cannot prove a flake is gone; watch it |

### Correction, 2026-11-29

**F3 is fixed, not open.** The Tech Lead pointed out that `allClearDescription` in
`src/features/dashboard/model/idle-states.ts` has a separate branch for a resource that has just
restarted after an undo. It is covered by `src/features/dashboard/model/states.test.ts`, which
passed in the final `npm run check` (1,451 of 1,451). Line 111, which I cited, is the fallback
after that branch. I did not re-run the undo flow in the browser for this correction.

## Activity export, 2026-11-29

Checks the new CSV export on Activity (decision 79, `design/tasks/activity-export.md`; built in
`src/features/activity/export/`, uncommitted). New files: `e2e/activity-export.spec.ts` (5
tests) and `tests/agent-rules/activity-export.test.ts` (7 tests, Vitest). Also added: two
`/activity` export states to the axe and contrast runs (`tests/a11y/states.ts`) and two keyboard
tests (`tests/a11y/keyboard.spec.ts`).

I replaced the old test "Export stays off with its reason" in `e2e/activity.spec.ts` with
"Export is on when the view has rows". Decision 79 supersedes the "off" in decision 76, so this
follows the new spec; it does not weaken anything.

The download is caught with Playwright's download event and read as raw bytes.

| Check                                                                                                                                                                                                                               | Result                                         |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- |
| `monday-morning`, This month, All: file name `cost-guardian-activity-all-this-month.csv`                                                                                                                                            | Pass                                           |
| Starts with the UTF-8 byte-order mark (EF BB BF)                                                                                                                                                                                    | Pass                                           |
| CRLF line endings only (no bare LF or CR), file ends with CRLF                                                                                                                                                                      | Pass                                           |
| Header exactly `Date,Time,Actor,Event,Message,Detail,Amount,Link`; every row has 8 fields                                                                                                                                           | Pass                                           |
| Row count equals the rows the page lists after loading all older rows, and the toast "Exported N activity rows"                                                                                                                     | Pass                                           |
| A field with a comma is quoted (the forecast row's "$7,962 of $10,000")                                                                                                                                                             | Pass                                           |
| Every Link is an absolute `…/cost-guardian?finding=…` address; Date is YYYY-MM-DD, Time is HH:MM                                                                                                                                    | Pass                                           |
| People, This month: `cost-guardian-activity-people-this-month.csv`, every Actor is an email                                                                                                                                         | Pass                                           |
| System, This month (empty): Export is off, clicking downloads nothing, "Nothing to export for this view." shows on keyboard focus and on hover                                                                                      | Pass                                           |
| `load-error`: Export shows "Couldn’t export the activity" and downloads nothing                                                                                                                                                     | Pass                                           |
| Formula safety through the API layer: messages starting with `=`, `@`, `+` or ASCII `-`, and a detail starting with `=`, come out prefixed with `'`; the typographic minus "−" in amounts is left alone; ordinary text is unchanged | Pass (7 of 7)                                  |
| axe on the empty-view tooltip state and the export-done toast state                                                                                                                                                                 | Pass                                           |
| Export by keyboard: reachable with Tab after Period, visible focus, Enter downloads                                                                                                                                                 | Download works; **focus is lost** (finding X1) |

### X1. After exporting with the keyboard, focus falls to the page — **should fix**

- **What.** Press Enter on Export. While rows are gathered, the button shows its loading state,
  which disables it, so the browser drops focus to the page body. When the export finishes,
  focus does not come back. The next Tab starts again from the top of the page.
- **Why it matters.** WCAG 2.4.3, the same kind of problem as A2 (Save on Guardrails, now
  fixed). A keyboard user loses their place after the page's main action.
- **Where.** `src/components/ui/button.tsx:130` sets `disabled={disabled || loading}`, and
  `src/features/activity/parts/export-button.tsx` uses `loading` on the focused button.
- **Reproduce.** `npx playwright test e2e/activity-export.spec.ts -g "by keyboard"` and
  `npx playwright test tests/a11y/keyboard.spec.ts -g "Activity Export by keyboard"`. Both tests
  stay failing until it is fixed.
- **Suggested fix.** Either keep a loading button focusable (`aria-disabled` plus ignoring
  clicks, instead of `disabled`) in the kit, which fixes every loading button at once, or move
  focus back to Export when the export ends.

### Results

- Full `npm run test:e2e`: 257 tests, 255 passed, 2 failed (both are X1).
- `npm run check`: passes; 1,477 of 1,477 unit tests and 370 of 370 story tests.
