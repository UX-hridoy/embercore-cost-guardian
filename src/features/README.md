# src/features: the screens

Screen-level composition and behavior, one folder per feature, built only from the shared
components in `src/components/`. Owner: Feature Engineer. Routes in `src/app/` stay thin: each
page renders one feature component.

## Folders

| Folder       | What it holds                                                                                      |
| ------------ | -------------------------------------------------------------------------------------------------- |
| `shared/`    | Used by every feature: `format.ts` (all money and time text), the data hooks, the clock, providers |
| `shell/`     | The frame every page shares: sidebar, page header, Agent Status, project select, scenario switcher |
| `dashboard/` | The Cost Guardian dashboard (Figma 01.1 to 01.7, 01.10 to 01.12) and the one findings table        |
| `findings/`  | The findings page, `/cost-guardian/findings` (01.8, 01.9): the dashboard's table, tab in the URL   |
| `review/`    | The review panel (02.1 to 02.19, 03.1 to 03.4), its menus and dialogs (06.1), the action watch     |
| `budget/`    | "Raise the budget" (06.1): the dialog and its model, used by the budget panel and the dashboard    |

Inside a feature, read top to bottom:

- `dashboard.tsx` is the entry: a `<Suspense>` with the loading skeleton around the content.
- `dashboard-content.tsx` picks loading, error or the figures from `use-dashboard-data.ts`.
- `model/` holds plain functions that turn API data into the words and numbers a component takes
  (`stat-figures.ts`, `idle-figures.ts`, `idle-states.ts` for first use and all clear,
  `spend-figures.ts`, `no-budget.ts`, `idle-fix.ts` for edge case C12, `page-state.ts` for the stale
  and paused banners, `finding-rows.ts`). They are tested with real scenario data in
  `model/model.test.ts` and `model/states.test.ts`. Components never format; they show what the
  model gives them.
- One small component per zone: `overview/`, `zones/`, `findings/`. `findings/findings-panel.tsx` is
  the one findings table (tabs, columns per tab, pages); the dashboard keeps its tab in memory, the
  findings page in the address (`?tab=watching`).

## The review panel (`review/`)

Read top to bottom:

- `review-panel-slot.tsx` is what a page mounts (the dashboard and the findings page do). It sits
  apart from the page's content, so the panel stays open while the page behind it reloads.
- `review-panel.tsx` is the kit `Sheet`, open while the address has `?finding=<id>`
  (`use-review-param.ts`). Escape, the close button, the dimmed page and the back button remove it;
  focus starts on the close button and returns to whatever opened the panel.
- `panel-content.tsx` chooses the panel: the budget review (`budget/`) for a budget forecast, the
  idle review (`review-content.tsx`) for everything else.
- `review-content.tsx` picks loading, not found, an error, or the finding, and wires the buttons to
  the mutations in `shared/queries/use-action-mutations.ts` and `use-insight-mutations.ts`,
  including Retry after a failed step (02.16 to 02.19).
- `budget/` is the budget review (03.1 to 03.4): `budget-input.ts` (its phases: proposal, rule on,
  running, paused, closed), one model file per part (header and strip, the drivers table and the
  rule, steps and footer), `budget-panel.tsx` and `drivers-section.tsx`. It reuses the dashboard's
  reads (`use-dashboard-data.ts`), so the page behind and the panel never disagree.
- `focus-home.ts` and `use-keep-focus.ts` keep focus somewhere useful: on the heading of the
  opener's section when the opener has left the page, and on a working footer button when the
  panel's state replaces the focused one.
- `use-review-data.ts` reads the finding, its action (polled every second while it runs, then not at
  all), the machines, the sparklines' 18 readings and Guardian's status.
- `model/` turns that into every word and figure: `review-phase.ts` (which state: proposal, running,
  done, undoing, undone, watching, commitment…), then one file per part of the panel (header and
  strip, evidence, the facts lists, steps, footer). `review-model.test.ts` checks them against real
  scenarios at known moments.
- `parts/` draws each part from the shared components; `menus/` holds Snooze, More, "Dismiss with a
  reason" and "Stop without snapshot" (also used by the dashboard's Idle Watchdog card).
- `action-watch.tsx` (mounted once in the app shell) follows the actions a person started in this tab:
  when one ends it refreshes every page's data, and when a stop completes with its panel closed (or
  the panel is closed on a finished stop) it shows the undo toast. It also remembers which action
  belongs to which finding, because after an undo the finding no longer points at it.

## How data reaches a screen

```
component ──> hook (shared/queries/use-….ts) ──> TanStack Query cache ──> api (src/api) ──> mock or server
```

- **One hook per API function**, in `shared/queries/`: `useInstances()`, `useBudget(scope)`,
  `useInsights(filter)`, `useInsight(id)`, `useResourceReadings(id)`, `useActivity(filter)`,
  `useActivitySummary()`, `useGuardianSettings()`, `useGuardianStatus()`.
- **Query keys** live in `shared/queries/query-keys.ts`. After a change, refresh exactly what it touched:
  `queryClient.invalidateQueries({ queryKey: queryKeys.insights.all })`.
- **Refresh**: dashboard reads refetch every 60 seconds through the library's `refetchInterval`. A
  failed read is retried once, only for a network error (`query-client.ts`).
- **One query client per browser tab**, created in `shared/providers.tsx`, mounted once in the root
  layout with the toast region and the tooltip timing.
- **Time**: screens never call `Date.now()`. `useNow()` gives the data layer's "now", ticking once a
  second; format it with `format.ts`.
- **Browser only**: the mock backend lives in the tab, so data parts render inside `BrowserOnly` under
  a `<Suspense>` whose fallback is the skeleton. The page's first HTML is the loading state.
- **Tests** render with `shared/test-utils.tsx`: `renderWithData(ui, "load-error")` and
  `renderDataHook(() => useBudget(scope))` run the real hooks over a fresh scenario with a hand-moved
  clock.

## Opening a state with `?scenario=`

Add `?scenario=<id>` to any address; the ids are listed in `src/api/README.md`.

| State                                 | Address                                                                                     |
| ------------------------------------- | ------------------------------------------------------------------------------------------- |
| Dashboard (01.1), idle fix line (C12) | `http://localhost:3000/cost-guardian?scenario=monday-morning`                               |
| First use (01.2)                      | `http://localhost:3000/cost-guardian?scenario=first-use`                                    |
| Loading (01.3)                        | `http://localhost:3000/cost-guardian?scenario=loading-slow`                                 |
| All clear (01.4)                      | `http://localhost:3000/cost-guardian?scenario=all-clear`                                    |
| Stale data (01.5)                     | `http://localhost:3000/cost-guardian?scenario=stale-data`                                   |
| Paused (01.6)                         | `http://localhost:3000/cost-guardian?scenario=paused`                                       |
| Load error (01.7)                     | `http://localhost:3000/cost-guardian?scenario=load-error`                                   |
| Spend card: no budget (01.10)         | `http://localhost:3000/cost-guardian?scenario=no-budget`                                    |
| Spend card: over budget (01.10)       | `http://localhost:3000/cost-guardian?scenario=over-budget`                                  |
| Spend card: on track (01.10)          | `http://localhost:3000/cost-guardian?scenario=on-track`                                     |
| Stress test (01.11)                   | `http://localhost:3000/cost-guardian?scenario=stress-test`                                  |
| 1024 wide (01.12)                     | any of the above in a window 1024 px wide                                                   |
| Findings · Watching (01.8)            | `http://localhost:3000/cost-guardian/findings?scenario=blocked-findings&tab=watching`       |
| Findings · Done (01.9)                | `http://localhost:3000/cost-guardian/findings?scenario=monday-morning&tab=done`             |
| Review panel (02.1)                   | `http://localhost:3000/cost-guardian?scenario=monday-morning&finding=ins_19c`               |
| In progress, done, toast (02.2–02.4)  | 02.1, then Snapshot & stop: steps for about 3 min, then Done; close the panel for the toast |
| Undo in progress, undone (02.5, 02.6) | from Done, Undo (panel or toast); about 1 min 40 s to "running again"                       |
| Undo expired (02.7)                   | from Done, wait 10 minutes                                                                  |
| Done · Automatic (02.8)               | `http://localhost:3000/cost-guardian?scenario=automatic-overnight&finding=ins_19c`          |
| Medium confidence (02.9)              | `http://localhost:3000/cost-guardian?scenario=medium-confidence&finding=ins_19c`            |
| Low confidence (02.10)                | `http://localhost:3000/cost-guardian?scenario=busy-gpu&finding=ins_31e`                     |
| Limited signals (02.11)               | `http://localhost:3000/cost-guardian?scenario=limited-signals&finding=ins_19c`              |
| Scratch disk (02.12)                  | `http://localhost:3000/cost-guardian?scenario=scratch-disk&finding=ins_19c`                 |
| Unused commitment (02.13)             | `http://localhost:3000/cost-guardian?scenario=reserved-and-spot&finding=ins_51r`            |
| Spot caution (B14)                    | `http://localhost:3000/cost-guardian?scenario=reserved-and-spot&finding=ins_52s`            |
| Stop without snapshot (02.17)         | 02.1, then More → Stop without snapshot…                                                    |
| Stale data blocks the stop (A12)      | `http://localhost:3000/cost-guardian?scenario=stale-data&finding=ins_19c`                   |
| Snooze, More, Dismiss (06.1)          | the Idle Watchdog card's Snooze and More, or the panel's More                               |
| Re-check failed (02.14)               | `?scenario=raced&finding=ins_19c`, then Snapshot & stop: cancelled in about 4 s             |
| Already stopped (02.15)               | `?scenario=raced-teammate&finding=ins_19c`, then Snapshot & stop                            |
| Snapshot failed, Retry (02.16)        | `?scenario=snapshot-failure&finding=ins_19c`, Snapshot & stop: fails after 44 s; Retry      |
| Stop failed, Retry (02.18)            | `?scenario=stop-failed&finding=ins_19c`, Snapshot & stop: fails after about 4 min; Retry    |
| Undo failed, Retry (02.19)            | `?scenario=undo-failed&finding=ins_19c`, stop (about 3 min), Undo: fails after 20 s; Retry  |
| Budget review (03.1)                  | `http://localhost:3000/cost-guardian?scenario=monday-morning&finding=ins_20a`               |
| No checkpoint (03.2)                  | `http://localhost:3000/cost-guardian?scenario=budget-day-no-checkpoint&finding=ins_20a`     |
| Pause rule on (03.3)                  | 03.1, then Approve pause rule; Turn off rule proposes a fresh rule                          |
| Job paused by rule (03.4)             | `?scenario=budget-day&finding=ins_20a`, Approve pause rule: paused after 4 min 10 s         |
| Over budget panel (C6)                | `?scenario=over-budget`, then the Spend card's Review & pause                               |
| Raise the budget (06.1)               | the panel's or the Spend card's Raise budget; $14,000 closes Monday's finding (C11)         |
| Unknown finding                       | `http://localhost:3000/cost-guardian?finding=ins_nope`                                      |

`/` redirects to `/cost-guardian` in `next.config.ts`, keeping the query: `/?scenario=budget-day` works. While developing, the flask button (bottom
left, beside the account) opens the scenario switcher: choosing one restarts the mock, empties the
query cache and writes `?scenario=` into the address. In a production build it shows only with
`NEXT_PUBLIC_DEMO_TOOLS=true`.
