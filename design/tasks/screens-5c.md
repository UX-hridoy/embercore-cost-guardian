# Task card: Phase 5c, the review panel and the stop and undo flow

_For the Feature Engineer. Written 2026-11-29 by the main session (Tech Lead)._

5a and 5b (the shell, the dashboard in every state, the findings page) were reviewed and are good. This card builds the heart of the product: the review panel that opens from a finding, approving a stop, watching its steps, the undo toast and the undo itself, and the panel's variants for each kind of evidence. The failure screens (02.14 to 02.19) and the budget panel (03.x) are card 5d.

## Read first

1. Your 5a and 5b work, and `design/tasks/screens-5a.md` (its rules, pixel-perfect check, tests and "Do not" list apply unchanged).
2. `plan/user-flows.md` (the review → approve → steps → done → undo flow), `plan/agent-behavior.md`, `plan/agent-how-it-works.md`, `plan/edge-cases.md` rows A2, A3, A7, A11, B5, B6, B7, B9, B11, B13, B14, B15, D5.
3. `plan/data-contract.md`: Action (`steps`, `undoSteps`, `undoExpiresAt`, `attempt`), Insight, sections 8a and 9; and the new fields `switchedOnAt`, `switchedOnBy`, `firstCheckAt` (already built by you; now in the contract) and **`closedAt`** (new; see Part 1).
4. `docs/decisions.md`, especially 28 and 55 (dialog and sheet focus: focus moves in, returns to the opener), 33 (Sheet shell), 37 (rows are not buttons), 45 to 47 (data pictures, steps as a list), 56 (Confirm Dialog: focus on Cancel; no dismiss while loading), 57 (toast: `showToast`, the undo countdown follows the real clock), 61 (charts readable by keyboard), 69 (the panel is `?finding=` in the URL), **71 and 72** (new).
5. Shared components you will use, with their stories: kit `Sheet`, `Dialog`, `DropdownMenu`, `RadioGroup`, `Checkbox`, `Button`, `Tooltip`; Guardian `StatusBadge`, `MetaChip`, `MetricStrip`, `Metric`, `Confidence`, `IdleTimelineChart`, `EvidenceList`/`EvidenceRow`, `KeyValueList`/`KeyValueRow`, `Callout`, `Steps`/`StepRow`, `ConfirmDialog`, the toast helper `showToast` in `src/components/guardian/toast/`, `ResourceList`, `TruncatedText`.
6. Figma (file `yIa9KTivOAEPgLjszSBXwc`, read-only, compact queries; follow the Dev Mode annotations on each screen and the panel's components): `02.1 · Review panel` (`28050:23555`, panel `28050:23817`), `02.2 · Action in progress` (`28051:24022`), `02.3 · Action done` (`28051:24840`), `02.4 · Undo toast` (`28051:26477`), `02.5 · Undo in progress` (`28072:27538`), `02.6 · Undo done` (`28097:33873`), `02.7 · Done · Undo expired` (`28097:34601`), `02.8 · Done · Automatic` (`28097:35302`), `02.9 · Review · Medium confidence` (`28065:25841`), `02.10 · Low confidence` (`28088:31375`), `02.11 · Limited signals` (`28088:31777`), `02.12 · Scratch disk` (`28088:32147`), `02.13 · Unused commitment` (`28088:32544`), `02.17 · Stop without snapshot` (`28072:27903`), and board `06.1 · Menus and dialogs` (`28096:33673`) for the Snooze menu, the More menu, the row menu and "Dismiss with a reason".

## Part 1: small items from the 5b review

1. **Focus after Resume.** After pressing Resume on the paused banner, focus lands on `<body>`. Move it somewhere meaningful (the main heading, or the element that replaced the banner) and test it.
2. **`closedAt`** on Insight (you own `src/api/`): set it for every resolved, dismissed or muted finding in every scenario (the done findings, the data's own closures, and closures that happen while the clock runs). The Done tab sorts by it, newest first (decision 72); Needs you and Watching keep money first. Schema, drift guard, tests.

## Part 2: the review panel (`?finding=<id>`)

- Opening: every Review button, row menu "Review" and the dashboard's "Review & fix" set `?finding=` on the current page (dashboard or findings page). The panel is the kit `Sheet` over the page, with the dimmed page behind it, exactly as 02.1 draws. Closing (Escape, the close button, a click on the dim, or the browser's back button) removes the parameter and returns focus to whatever opened it (decision 55). A link with `?finding=` opens straight into the panel. An unknown id shows the panel with a `StateMessage` ("not found"), not a crash.
- Content for an idle finding, as 02.1 draws: the header (Status Badge, headline, meta chips), the Metric Strip, the Idle Timeline Chart from `getResourceReadings`, the evidence list with sparklines from the same call (`points: 18`), "What will change" (Key Value rows: stops, keeps, not kept, saves, untouched; the owner is notified, B15), the steps it will take, and the footer with the primary action, Snooze and More. Wording follows the plan's honesty rules ("Restartable", "up to", "around"); never invent figures.
- The variants, each from its scenario and compared with its frame: medium confidence with the disagreeing signal called out (02.9, `medium-confidence`); low confidence with no action and the reason (02.10, `busy-gpu`); limited signals (02.11, `limited-signals`); scratch disk with the amber row (02.12, `scratch-disk`); unused commitment with no dollar saving and no stop (02.13, `reserved-and-spot`); spot capacity's price caution (B14, same scenario). If the data cannot produce what a frame draws, report it rather than hard-coding.

## Part 3: approve, steps, done, undo

- **Approve.** The primary button calls `approveAction`. The panel switches to the in-progress state (02.2): the `Steps` list advancing as the data reports (poll `getAction` or `getInsight` with the query library's interval while the action runs; stop polling when it ends), the current step marked as current, and the panel can be closed while it runs: progress continues and the toast carries it (B6).
- **Done** (02.3): the result, what was kept and saved, and the undo window. **The undo toast** (02.4): `showToast` with the countdown from `undoExpiresAt`; "Undo" calls `undoAction`. **Undo in progress and done** (02.5, 02.6): the `undoSteps` list, then "Running again" with "Programs were not restored". **Undo expired** (02.7): the restart-from-snapshot wording (B11). **Automatic** (02.8, `automatic-overnight`): the done state with no approver and the automatic wording (D5).
- **Stop without snapshot** (02.17): the More menu item opens the `ConfirmDialog` with its rows; focus starts on Cancel; the confirm runs the action without the snapshot step. Check the data layer supports this path (an action type or option); if not, add it in `src/api/` with tests and report.
- **Snooze and Dismiss** from 06.1: the Snooze menu (each option shows its exact end time) calls `snoozeInsight`; "Dismiss with a reason" (Radio Group dialog) calls `dismissInsight` with the reason, and "Actually busy" mutes for the setting's days. Both close the panel and the finding moves to its new place in the table. Mark as protected, if the More menu offers it, calls `setProtected`.
- After every change, the dashboard and findings page update without a reload (invalidate the right query keys).
- Errors from a mutation (for example `blocked-by-rule` with stale data) show their plain-English message in the panel, never a crash.

## Definition of done

As in 5a: every state matches its frame at 1440 (measured; differences over 1px explained, with screenshots), every figure from the data, keyboard and screen-reader checks (focus into the panel and back, Escape, the steps list announced politely, the confirm dialog's focus), a clean console, unit and component tests for the panel's states and the mutations, `npm run check` and `npm run build` pass. No new package.

## Do not

As in 5b. You may edit `src/api/` for Part 1 item 2 and the stop-without-snapshot path. Do not build the failure screens 02.14–02.19 beyond not crashing, the budget panel, Guardrails or Activity. Do not start or stop the dev servers. Do not commit.

## Report back

As in 5b, leading with anything that needs a decision.
