# Task card: Phase 5e, Guardrails, Activity, and the last loose ends

_For the Feature Engineer. Written 2026-11-29 by the main session (Tech Lead)._

5a to 5d are committed (`7364ca5`). This is the last screen card: the Guardrails settings page, the Activity log, the notifications popover, and the data items decided in review.

## Read first

1. Your earlier work, and `design/tasks/screens-5a.md` (rules, pixel-perfect check, tests and "Do not" list apply unchanged).
2. `plan/data-contract.md`: Budget, sections 6, 6a (activity and its summary), 7 (autonomy), 8 and 8a (Guardian settings and status), 9 (lifecycle, including "Who is told" and the budget rules), and the **new** `stoppedOutside` field.
3. `docs/decisions.md`, especially 27 and 30 (Setting Row owns label, help and the red error), 50 (Setting Row draws its control), 54 (Activity Item), 57 (toast), 66 to 69, 72 (lists), **75** (new).
4. `plan/edge-cases.md` rows A15, A17, C1, C7, C9, C11, D4, D5; `plan/agent-behavior.md` (autonomy levels and what Automatic may and may not do).
5. Shared components: Guardian `SettingRow`, `ThresholdTrack`, `ActivityList`/`ActivityItem`, `Card`, `Metric`, `StatCard`, `StateMessage`, `PageBanner`, `ConfirmDialog`, `showToast`; kit `Input`, `Select`, `Switch`, `ToggleGroup`, `Checkbox`, `Dialog`, `Popover`, `Tabs`, `Button`.
6. Figma (file `yIa9KTivOAEPgLjszSBXwc`, read-only, compact queries; follow every Dev Mode annotation): `04.1 · Guardrails` (`28084:30961`), `04.2 · Unsaved, with an error` (`28103:37455`), `04.3 · Saved` (`28103:37685`), `05.1 · Activity` (`28086:31163`), `05.2 · Activity · No results` (`28103:38042`), board `06.1` (`28096:33673`) for "Protect a resource", "Turning on hard stop" (Confirm Dialog) and Notifications. 05.1 was corrected in Figma to match the data's log (decision 68).

## Part 1: data and review items

1. **`stoppedOutside`** on the insight in `raced-teammate` (`{ by: "priya@acme.ai", at, via: "instances-page", withSnapshot: true }`), and 02.15's note built from it: "Stopped from the Instances page at 08:07, with a snapshot." (the time follows when the user approves). Schema, drift guard, tests.
2. **A no-checkpoint scenario at Monday's spend** (`budget-rule-no-checkpoint`: Monday morning, but finetune-llama-70b has no known checkpoint), so 03.2 reads as drawn, with "Nothing happens until spend reaches $9,500". Keep `budget-day-no-checkpoint` too.
3. **"Notifies" row in the budget panel** (decision 75): "Priya (priya@acme.ai), when the job is paused", "Notified … when the job was paused" after it ran, as added to 03.1 to 03.4 in Figma.
4. **Compact drivers table.** The Design System Engineer is adding a compact size to the kit `Table` at the same time. Leave the drivers table until last; if `src/components/ui/table.tsx` then has the size, switch to it and delete your sizing classes. If not, leave yours and say so.

## Part 2: Guardrails, `/guardrails`

- **04.1** (`monday-morning`): the budget card (Spent, Limit, Used, the Threshold Track, the forecast callout, and the Setting Rows: monthly limit, warn me, propose a pause, hard stop), the idle rule card (the three selects from section 8a), the autonomy card (the three-way choice per action type, with "Delete idle storage" allowing only Suggest), and protected resources (rows with Remove, and "Protect a resource").
- **Editing and saving** (04.2, 04.3): the page keeps a draft; changing anything shows the unsaved banner with Save and Discard (follow 04.2); fields are validated with Zod (warn below pause, pause below 100, limit above zero, whole dollars), and an invalid field shows its red message under the control (decisions 27, 30) with Save disabled and the reason given. Save calls the API (`updateBudget`, `updateGuardianSettings`, `updateAutonomy`), then shows 04.3's saved state and toast; Discard restores. Leaving the page with unsaved changes asks first (a Confirm Dialog, not the browser's prompt), if the annotations ask for it.
- **Hard stop**: switching it on opens "Turning on hard stop" (board 06.1, Confirm Dialog with Stops, Kept, Never; focus on Cancel).
- **Protected resources**: Remove calls `setProtected(id, false)`; "Protect a resource" opens 06.1's dialog (search input, checkboxes, the already-protected row checked and disabled) and calls `setProtected` for the chosen ones.
- After saving, the dashboard, the panels and the findings reflect the new rules without a reload (for example a raised limit moves the forecast; a protected resource leaves "Needs you").
- Pause and resume Guardian from this page if the frame offers it (decision 44: the header status follows).

## Part 3: Activity, `/activity`

- **05.1** (`monday-morning` after approving the hero, and as seeded before it): the day-grouped timeline from `getActivity`, each row from the event's actor, time, message, `detail` and `amount` (formatted here, not in the data), and the "This month" card from `getActivitySummary()` (Saved with the weekly bars, Actions taken, Undone, Stopped, Paused, Muted). The filter tabs (All, Guardian, People, System) and the period select filter through the API or on the client as the contract allows; each filter is in the URL so it can be linked.
- **"Load older"** pages back through the log. **Export**: build it only if the frame's annotation defines what it produces (a CSV of the visible rows, generated in the browser, would be acceptable); otherwise leave it visibly disabled with its reason, and say which.
- **05.2** (no results): the filtered-empty state with "Clear filters".
- Rows that refer to a finding or action link to it (`/cost-guardian?finding=…`). "View in activity" links elsewhere in the app now land here.

## Part 4: the notifications popover

The bell in the sidebar opens 06.1's Notifications popover (Activity Items, "Mark all read" or as drawn, a link to Activity). Which events count as notifications and what "unread" means: follow the frame's annotations; if they do not say, use the last day's Guardian and People events, unread until the popover is opened, and report the rule. No new data store beyond the mock.

## Definition of done

As in 5a: every state matches its frame at 1440 (measured; differences over 1px explained, with screenshots), and Guardrails at 1024 has no sideways scroll; every figure from the data; keyboard and screen-reader checks (form labels, errors announced, dialogs' focus, tabs and filters); a clean console in a fresh tab; unit and component tests for the forms' validation, saving and discarding, and the activity filters; `npm run check` and `npm run build` pass. No new package.

## Do not

As in 5d. You may edit `src/api/` for Part 1 and anything Guardrails or Activity needs from the data (report each change). Do not edit `src/components/`, `plan/`, `docs/`, `design/`. Do not start or stop the dev servers. Do not commit.

## Report back

As in 5d, leading with anything that needs a decision.
