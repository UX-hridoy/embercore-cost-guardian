# Accessibility review (Phase 6)

_Quality Gate, 2026-11-29, against commit `5178f5b`. Chromium only._

## What I ran

| Spec file                         | What it checks                                                                                                                                    | Tests | Result                         |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- | ----- | ------------------------------ |
| `tests/a11y/axe.spec.ts`          | axe-core scan of 60 states: every dashboard state, the findings tabs, 30 panel states, every menu and dialog, Guardrails, Activity, notifications | 60    | 14 pass, **46 fail** (5 rules) |
| `tests/a11y/contrast.spec.ts`     | Measured text contrast on gradients, banners, callouts, stat cards, gradient buttons, toasts, and anything axe could not judge                    | 60    | 60 pass                        |
| `tests/a11y/keyboard.spec.ts`     | Keyboard-only runs of the main flows                                                                                                              | 12    | 10 pass, **2 fail**            |
| `tests/a11y/live-regions.spec.ts` | Screen reader announcements                                                                                                                       | 6     | 6 pass                         |

The states visited are listed in `tests/a11y/states.ts`. axe results per state (with the exact
elements) are written to `tests/output/a11y/*.json`; measured contrast to
`tests/output/contrast/*.json`.

**Rules excluded from axe: none.** axe has no rule for the contrast of borders and other
shapes, so the owner's soft-border decision needed no exclusion. I did include axe's
"best-practice" rules as well as WCAG A and AA; one of the findings below (A3) is best-practice
only, and I say so.

## Findings

### A1. The review panel's middle cannot be scrolled with the keyboard — **blocks release**

- **What.** At 1440 × 900 the review panel's body is 1,188 px tall in a 553 px window. Nothing
  inside it can take focus, and the body itself is not a Tab stop, so a keyboard user cannot
  scroll it: Page Down, arrow keys and End do nothing. "What will change" and "How Guardian will
  do it" — the honesty information shown before approving — are out of reach.
- **Why it matters.** WCAG 2.1.1 (keyboard). It hits the hero screen (02.1) and 18 other panel
  states, including the budget panels. In Figma terms: the frame clips its content and there is
  no way to scroll the frame without a mouse.
- **Where.** `src/features/review/review-content.tsx:125`, `src/features/review/budget/budget-panel.tsx:103`
  and `src/features/review/parts/panel-states.tsx:59` render `<SheetBody>` without `tabIndex` or
  a label. The kit already documents the fix in `src/components/ui/sheet.tsx` (comment above
  `SheetBody`): "give it `tabIndex={0}` and an `aria-label`".
- **Reproduce.** `npx playwright test tests/a11y/keyboard.spec.ts -g "panel body"`; axe rule
  `scrollable-region-focusable` (serious) on `div[data-slot="sheet-body"]` in 19 states.
- **Evidence.** Measured: `scrollHeight 1188, clientHeight 553`; `scrollTop` stays 0 after
  PageDown, ArrowDown and End with focus on Close or on Snapshot & stop.
- **Fix (Feature Engineer).** Pass `tabIndex={0}` and `aria-label` (for example "Finding
  details") to those `SheetBody`s, as the kit says. Then rerun both tests.

### A2. After Save on Guardrails, keyboard focus is lost to the page — **should fix**

- **What.** Press Save with the keyboard. Save turns disabled, and focus falls to the page body.
  The next Tab starts again from the top of the page (the sidebar).
- **Why it matters.** WCAG 2.4.3 (focus order). A keyboard user loses their place right after the
  main action of the page. The review panel already solves this (`use-keep-focus.ts`).
- **Where.** `src/features/guardrails/guardrails-view.tsx:70`: the Save button becomes disabled
  while focused, and nothing moves focus.
- **Reproduce.** `npx playwright test tests/a11y/keyboard.spec.ts -g "Guardrails edit and save"`.
- **Suggested fix.** After a save, move focus to the page heading or the toast's Undo, or keep
  Save focusable with `aria-disabled` instead of `disabled`.

### A3. Sidebar header and footer are outside any landmark — **minor** (best-practice, not WCAG)

- **What.** The Embercore name, "Review findings", the bell and the account block (Sam Morgan)
  sit outside the `navigation` and `main` landmarks. Screen reader users who jump by landmark
  skip them.
- **Where.** `div[data-slot="sidebar-header"]` and `div[data-slot="sidebar-footer"]` in
  `src/components/ui/sidebar.tsx`. axe rule `region` (moderate), 27 states.
- **Suggested fix.** Wrap the whole sidebar in an `aside` (or put header and footer inside the
  `nav`).

### A4. While loading, the findings tabs point at panels that do not exist — **should fix**

- **What.** In the loading skeleton, each tab's `aria-controls` names a tab panel that is not on
  the page. axe rates this "critical" because a screen reader may try to jump there. It lasts
  only while data loads (3 seconds in `loading-slow`).
- **Where.** `src/features/dashboard/dashboard-skeleton.tsx:77-89`: `TabsTrigger`s with no
  `TabsContent` (decision 25 says every trigger needs one).
- **Reproduce.** axe state "dashboard loading-slow", rule `aria-valid-attr-value` on
  `#radix-…-trigger-all`.
- **Suggested fix.** Add an empty `TabsContent value="all"` around the skeleton table, or draw
  the skeleton tabs as plain, non-interactive shapes.

### A5. The Snooze menu on the dashboard hides the page but leaves it focusable — **minor**

- **What.** When the Idle Watchdog card's Snooze menu is open, the menu library marks the rest of
  the page `aria-hidden` while its links and buttons stay focusable. axe reports
  `aria-hidden-focus` (serious) and, as a side effect, "no level-one heading".
- **Why minor.** Focus is held inside the open menu, so a keyboard user cannot actually reach
  the hidden controls. It does not happen for menus inside the panel.
- **Where.** `src/features/review/menus/snooze-menu.tsx` (the kit `DropdownMenu`, modal by
  default). Same family as decision 28.
- **Suggested fix.** Use `modal={false}` for menus on the page (focus still returns to the
  trigger), or accept and record it as a library behaviour.

## What passed

- **Text contrast: all AA.** 2,263 text elements measured across the 60 states, including text on
  the gradient callouts, banners, stat cards with the dot texture, gradient buttons and toasts.
  The lowest is 4.61:1 ("Protect a resource" and "Approve pause rule" on the gradient buttons),
  just above the 4.5:1 line, so these have little margin if the gradient changes. Borders were
  not measured (owner decision).
- **Focus moves in and back.** The panel opens with focus on Close (a reflex Enter never
  approves), Tab stays inside the panel, Escape closes it and focus returns to the button that
  opened it. When that button is gone (after an undo, or a rule turned on) focus lands on the
  section heading ("Idle Watchdog", "Spend Guardrails"). A panel opened from a link puts focus on
  the page, not the body, once its content has loaded.
- **Destructive confirmations start on Cancel:** Stop without snapshot, hard stop, leaving with
  unsaved changes ("Keep editing"). A reflex Enter cancels.
- **Visible focus:** every Tab stop on the dashboard (44 stops) and Guardrails shows a focus
  indicator.
- **Tab order** on the dashboard follows the page: sidebar → header → Overview → Idle Watchdog →
  Spend Guardrails → findings. Charts are single Tab stops (decision 61).
- **Menus, tabs and radio groups** move with arrow keys; tab changes land in the address.
- **Raise the budget:** focus starts in the field, the error is an alert, Escape returns focus.
- **Live announcements (decision 44, 47, 57):** the header status said nothing during 3 minutes
  without a state change, while its visible "Checked … ago" ticked (that text is not in a live
  region); "Guardian is watching" was announced when pausing ended. The steps list is a polite
  region that changed at most once in 40 seconds inside one step, and announced the next step. A
  toast's spoken text is one fixed sentence ("Undo available for about 10 minutes.") while its
  countdown is hidden from screen readers. Failure errors are alerts.

## What I did not check

- Real screen readers (VoiceOver, NVDA). The checks read the page's roles, names and live regions,
  which is what screen readers use, but no one listened to them.
- Zoom to 200%, text spacing overrides, Windows High Contrast, reduced motion and touch targets.
- Keyboard runs on the findings page table menus, Activity "Load older", the notifications
  popover beyond focus return, and the 1024 layout's "Toggle sidebar".
- Contrast of text hidden behind an open dialog or under a toast (it is not visible), and of icons
  and chart marks (not text).

## Re-check, 2026-11-29

Re-run against the engineers' uncommitted fixes, twice. All 138 accessibility tests passed in
both runs: axe 60 of 60 (no violations in any state), contrast 60 of 60, keyboard 12 of 12, live
regions 6 of 6.

Changes to my own tests since the first report, none of which relaxes a check:

- `keyboard.spec.ts`: focus is now read with a retrying `expect.poll`. Dialogs and menus give
  focus back on a 0 ms timer that the fake clock can delay, so a single read could run before
  focus moved (one in 12 repeats failed). The assertions are the same.
- `states.ts`, state "toast 02.4": axe now runs after the review panel's dim layer and content
  have been removed. Before, axe sometimes measured the Idle Watchdog chips through the fading
  layer (2.82:1). After waiting it passes in both runs, so it was a timing artefact, not an app
  bug.

| Finding                                          | Status    | How I verified                                                                                                                                                                               |
| ------------------------------------------------ | --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A1. Review panel body not scrollable by keyboard | **Fixed** | "the panel body can be scrolled from the keyboard" passes; axe `scrollable-region-focusable` gone from all 19 panel states (the body is now the named region "Finding details", decision 78) |
| A2. Focus lost after Save on Guardrails          | **Fixed** | "Guardrails edit and save by keyboard" passes: focus is not on the page body after saving                                                                                                    |
| A3. Sidebar header and footer outside landmarks  | **Fixed** | axe `region` gone from all 27 states (the sidebar is now a labelled aside)                                                                                                                   |
| A4. Loading tabs point at missing panels         | **Fixed** | axe `aria-valid-attr-value` gone from "dashboard loading-slow"                                                                                                                               |
| A5. Snooze menu leaves the hidden page focusable | **Fixed** | axe `aria-hidden-focus` and `page-has-heading-one` gone from "menu Snooze" (menus are now portalled into `main`)                                                                             |

Contrast: 2,347 text elements measured; all AA. The lowest is still 4.61:1 on the gradient
buttons ("Protect a resource"), so they still have little margin.
