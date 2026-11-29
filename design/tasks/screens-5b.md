# Task card: Phase 5b, dashboard states and the findings page

_For the Feature Engineer. Written 2026-11-29 by the main session (Tech Lead)._

5a (the shell and the dashboard's normal, loading, error and 1024 states) was reviewed and is good. This card applies the review's outcomes, adopts four shared-component fixes, and builds the dashboard's remaining states and the findings page.

## Read first

1. Your 5a work in `src/app/` and `src/features/`, and `design/tasks/screens-5a.md` (its rules, pixel-perfect check, tests and "Do not" list apply here unchanged).
2. `docs/decisions.md` 69 and **70** (new): the time-range control is removed from the dashboard; the Saved card has no meter; "busy" means 75% GPU use or more.
3. `plan/data-contract.md`, search for "New": `currentTime()`, `savedPreviousPeriod`, `targetResourceId`, `limitBefore`.
4. The shared components changed after 5a (stories in Storybook, Kit and Guardian groups): `SelectTrigger` now has `appearance="field" | "button"` and `size="default" | "sm"`; `AgentStatus` has an `announcement` prop; `Table`'s scrolling frame now contains hidden text; a new `LogoMark` in `src/components/ui/logo-mark.tsx`.
5. Figma (file `yIa9KTivOAEPgLjszSBXwc`, read-only, compact queries; follow the Dev Mode annotations): `01.2 · First use` (`28109:38566`), `01.4 · All clear` (`28068:26508`), `01.5 · Stale data` (`28076:29817`), `01.6 · Paused` (`28076:30527`), `01.8 · Findings · Watching` (`28066:26315`), `01.9 · Findings · Done` (`28103:37114`), `01.10 · Spend card states` (`28075:29632`), `01.11 · Stress test` (`28108:38056`). **01.1 changed in Figma since 5a**: the time-range toggles are hidden, the Saved card's meter is hidden, finetune reads 94%, eval-runner 6%, "5 actions".

## Part 1: review outcomes from 5a

1. **Data layer additions** (you own `src/api/`; this card lets you edit it):
   - export `currentTime()` from `src/api` as the contract describes, and make `src/features/shared/api-clock.ts` use it so no feature file imports from `@/api/mock/...`
   - `savedPreviousPeriod` on the activity summary (October $1,050.85, so the note reads "+18% vs October"; null when there is no previous period)
   - `targetResourceId` on budget actions (finetune-llama-70b's resource on Monday), so the spend list can say "· pause target"
   - `limitBefore` on the "Budget raised to $10,000" Done finding (8000), so its row reads "$8,000 limit"
   - schemas, the drift guard and tests for each; `src/api/README.md` updated
2. **Dashboard**: remove the time-range control (keep "View report"); remove the Saved card's meter; show "+18% vs October" from the data; "Started Thursday · pause target" from `targetResourceId`.
3. **Adopt the component fixes and remove your workarounds**: the header project control uses `SelectTrigger appearance="button"`, pagination uses `size="sm"`, with no style overrides left; the header status passes `announcement` so screen readers hear only state changes (and the visible label may keep its 10-second steps); remove the `relative` you put on every table head and cell; replace `src/features/shell/logo-mark.tsx` with `@/components/ui/logo-mark` and delete the copy.
4. **Fix the console error** Next.js reported on `/not-in-prototype/[page]` ("`params` … accessed outside of `<Suspense>`", see `https://nextjs.org/docs/messages/instant-shell-url-data` and the bundled docs): handle it the way the docs recommend, and confirm the console is clean on every route.

## Part 2: the remaining dashboard states

Each is reached by a scenario and compared with its frame at 1440 (and checked at 1024 for anything 01.12's rules affect):

| Frame | Scenario | Notes |
| --- | --- | --- |
| 01.2 First use | none yet | A brand-new project with no history: decide with the data layer whether this needs a `first-use` scenario (it likely does); add it if so, following the frame's copy, and report |
| 01.4 All clear | `all-clear` | |
| 01.5 Stale data | `stale-data` | The banner, the disabled primary action with its reason, the header status `stale` |
| 01.6 Paused | `paused` | The header status and the banner with Resume. Resume calls `updateGuardianSettings({ paused: false })` and the page updates |
| 01.10 Spend card states | `no-budget`, `on-track`, `over-budget`, and the "idle fix would help" state | Each state of the Spend Guardrails card as drawn; build the "idle fix would help" line (edge case C12) from the data, and say which scenario shows it |
| 01.11 Stress test | add a scenario if none fits | Long names, large amounts, many findings: nothing overflows, wraps badly or overlaps; long text is cut with `TruncatedText` |

Buttons whose flows belong to later cards (Review & fix, Snooze, More, row menus, Raise budget, Review pause rule) stay as in 5a. Banners use `PageBanner`; empty and first-use states use `StateMessage`.

## Part 3: the findings page

`/cost-guardian/findings` (01.8, 01.9), with the tab in the URL (`?tab=needs-you|watching|done`, default `all`) so each tab can be linked and the back button works. The same table component as the dashboard's (do not build a second one): tabs, columns per tab as drawn (Watching shows "Why" and "Guardian will"; Done shows "Outcome" and "Result"), sorting by money at stake, pagination with 10 rows, the empty tab, and the row actions as links where their flows come later. The Watching rows show their block reason ("Check again at 09:00" from `nextJobAt`). Scenarios: `monday-morning` for Done, `blocked-findings` for Watching · 5. Link the dashboard's "Guardian findings" section to this page in whatever way the frame shows.

## Definition of done

As in 5a: every state matches its frame (measured, differences over 1px explained), every figure from the data layer, keyboard and screen-reader checks, a clean console, unit and component tests, `npm run check` and `npm run build` pass. No new package.

## Do not

As in 5a, except that this card lets you edit `src/api/` for Part 1 item 1 and for a `first-use` or stress scenario. Still do not edit `src/components/`, `src/styles/`, `src/lib/`, `plan/`, `docs/`, `design/`, `tests/`, `e2e/`. Do not build the review panel, Guardrails or Activity. Do not start or stop the dev servers. Do not commit.

## Report back

As in 5a, leading with anything that needs a decision: what you built and how to see each state (URL with `?scenario=`), decisions, the Figma comparison with numbers and screenshot paths, component change requests, data layer changes, annotations followed or in conflict, new wording, `npm run check` and `npm run build` output, and what you did not do.
