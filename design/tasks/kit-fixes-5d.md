# Task card: a compact size for the kit Table

_For the Design System Engineer. Written 2026-11-29 by the main session (Tech Lead)._

Short card. The budget review panel (03.1, built in Phase 5d) draws its "What is driving it" table smaller than the findings table: 36px header, 44px rows, 16px gaps, header text in the main color. The Feature Engineer used sizing classes in `src/features/review/budget/drivers-section.tsx` to get there. Add the size to the kit so those classes can go.

## Read first

`CLAUDE.md`, `.claude/agents/design-system-engineer.md`, `docs/decisions.md` 36 and 37, `src/components/ui/table.tsx` with its stories and tests, and `drivers-section.tsx` to see what the feature needs. Figma file `yIa9KTivOAEPgLjszSBXwc`, read-only: the drivers table in `03.1 · Budget review panel` (`28074:28644`). Read its exact header height, row height, padding, gaps, header type and color, dividers and corner radius.

## Build

A `size?: "default" | "compact"` prop on `Table` (default unchanged), passed to the head, cells and rows (a React context is fine), matching 03.1 exactly. Decision 22 (1px less padding beside a border) where it applies. A story with the 03.1 drivers content and tests for both sizes.

## Definition of done

Matches 03.1, measured; `npm run check` passes; no package added; props documented.

## Do not

Do not commit. Touch only `src/components/ui/table*`. The Feature Engineer is working in `src/features/` and `src/api/` at the same time; do not touch those, `src/lib/`, `docs/`, `plan/` or `design/`. Do not start or stop the dev servers.

## Report back

Short: the prop, how you checked against Figma with numbers, tests added, the final `npm run check`.
