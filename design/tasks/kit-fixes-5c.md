# Task card: two shared-component improvements requested by the review panel build

_For the Design System Engineer. Written 2026-11-29 by the main session (Tech Lead)._

Short card. The Feature Engineer built the review panel (Phase 5c, committed in `be63945`) and worked around two gaps. Fix them in the components; the Feature Engineer removes its workarounds afterwards.

## Read first

`CLAUDE.md`, `.claude/agents/design-system-engineer.md`, `docs/decisions.md` (especially 33, 55, 56, 57, 64), and the components below with their stories and tests.

## Fixes

1. **Sheet: choose where focus starts.** `src/components/ui/sheet.tsx`. Screen 02.1's annotation says focus starts on the panel's close button, never on the primary action. Today the feature finds the close button by its `aria-label`. Add an option on `SheetContent`, for example `initialFocus?: "first" | "close"` (default `"first"`, today's behavior), that focuses the built-in close button on open. It must keep working with a caller's own `onOpenAutoFocus` and with `useReturnFocus` (decision 55). Story and tests.
2. **Toast: follow a given clock.** `src/components/guardian/toast/`. The undo countdown reads the browser's clock, while the data layer runs on its own demo clock (decision 64), so the feature shifts the undo window by the difference (`src/features/review/action-watch.tsx`). Let `showToast` (and the countdown hook) accept an optional `now?: () => number`, defaulting to the browser's clock, so the countdown can follow the data layer's time with no shift. Keep the rule of decision 57: the countdown always reflects the real time left to the deadline. Tests with a fake clock.

## Definition of done

`npm run check` passes. No package added. Props documented.

## Do not

Do not commit. Do not edit `src/app/`, `src/features/`, `src/api/`, `src/lib/`, `tests/`, `e2e/`, `.storybook/`, `vitest.setup.ts`, `docs/`, `plan/`, `design/`. The Feature Engineer is working in `src/features/` and `src/api/` at the same time; do not touch those. Do not start or stop the dev servers.

## Report back

Short, plain English: what changed, the exact props, tests added, and the final `npm run check`.
