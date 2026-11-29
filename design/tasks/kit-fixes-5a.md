# Task card: shared component fixes requested by the dashboard build

_For the Design System Engineer. Written 2026-11-29 by the main session (Tech Lead)._

The Feature Engineer built the shell and dashboard (Phase 5a) and hit four places where a shared component could not do what the screen needs. It worked around each one in feature code. This card fixes them in the components, so the workarounds can be removed. Short card.

## Read first

`CLAUDE.md`, `.claude/agents/design-system-engineer.md`, `docs/decisions.md` (especially 21, 22, 28, 38, 44, 69), and the components named below with their stories and tests. Figma file `yIa9KTivOAEPgLjszSBXwc`, read-only, compact queries.

## Fixes

1. **Table: the scrolling frame must contain its children.** `src/components/ui/table.tsx`. Text hidden for screen readers (the visually hidden "Action" heading, `sr-only` uses absolute positioning) escaped the table's scrolling container and made the page scroll sideways at 1024 with the sidebar open. Add `relative` to the scrolling container so absolutely positioned descendants are contained. Add a test that the container is a positioning context, and a story with a visually hidden heading inside a narrow container.
2. **Select: two more trigger looks.** `src/components/ui/select.tsx`. The page header's project control on `01.1 · Dashboard` (`28044:23129`, "Project: llm-research") looks like the outline Button, not a form field: read its exact size, radius (10px), padding (16px sides), weight (medium), fill, outline and chevron from Figma. The table pagination's rows-per-page control is 32px high. Add props named for meaning, for example `appearance?: "field" | "button"` (default `"field"`, today's look) and `size?: "default" | "sm"`, matching the outline Button's look for `"button"`. Remember decision 22 (1px less padding on bordered components where Figma draws the stroke inside) and register nothing new in `src/lib` without telling me. Stories and tests for each combination.
3. **Agent Status: precise visible text, calm announcements.** `src/components/guardian/agent-status/`. Today the visible label is also the live region, so "Checked 40 s ago" changing every 10 seconds would be read aloud each time (decision 44). Add an optional `announcement` prop: when given, screen readers hear only that text through the live region (for example "Guardian is watching", changing only when the state changes), and the visible label is not announced. Without it, behavior is unchanged. Test both.
4. **Logo mark: the real Embercore mark as a component.** The sidebar brand on `01.1` draws the Embercore logo mark next to the word "Embercore". Today the shell uses a hand-drawn stand-in. Read the mark's vector from Figma (its paths, size, colors bound to `brand/ember` and any others) and build `src/components/ui/logo-mark.tsx` as an inline SVG with token colors, `aria-hidden` by default (the word beside it names the brand), sized by a class, with a story and a test. If the mark uses a gradient or effect, build it from tokens; report anything that cannot be matched.

## Definition of done

- Each fix matches Figma where Figma draws it; say how you checked, with numbers.
- `npm run check` passes.
- No package added.

## Do not

- Do not commit, push or deploy.
- Do not edit `src/app/`, `src/features/`, `src/api/`, `src/lib/`, `tests/`, `e2e/`, `.storybook/`, `vitest.setup.ts`, `docs/`, `plan/`. The Feature Engineer removes its workarounds in the next card.
- Do not start or stop the dev servers. Do not change Figma.

## Report back

Short, plain English: what changed per fix, the exact props added, how you checked against Figma, the final `npm run check`, and anything you could not match.
