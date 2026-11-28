# Task card: Guardian batch 1 (small display pieces)

_For the Design System Engineer. Written 2026-11-29 by the main session (Tech Lead)._

Phase 3 begins: the 25 custom Cost Guardian components. They live in `src/components/guardian/`, one file per component, with its story and test beside it. This batch is the seven smallest, which later components are built from.

## Goal

| # | Component | Figma node (file `yIa9KTivOAEPgLjszSBXwc`) | Notes |
| --- | --- | --- | --- |
| 1 | Tick Meter | `28038:23322` | A row of ticks filled to a percentage. Figma has steps of 5; in code `value` is any number 0 to 100 |
| 2 | Metric | `28038:23337` | Label above a figure. Tones Neutral, Wasted, Danger |
| 3 | Skeleton | `28080:30946` | Loading placeholder shapes |
| 4 | Agent Status | `28080:30968` | The small "Guardian is watching / paused / …" indicator |
| 5 | Meta Chip | `28123:16508` | 26px chip for a small fact |
| 6 | Status Badge | `28123:16478` | Status pill with icon and label |
| 7 | Confidence | `28128:17496` | A counted level (for example 3 of 4 signals), not a percentage |

Every component in Figma has **engineering notes in its description**. Read them; they are part of the spec. Also read each component in use on `01.1 · Dashboard` (`28044:23129`) and `02.1 · Review panel` (`28050:23555`), and follow the screens if they disagree with the component (report every disagreement).

## Read first

1. `CLAUDE.md`, `AGENTS.md`, `.claude/agents/design-system-engineer.md`
2. `docs/decisions.md`, all of it. 31 (register new token names), 32 (motion), 35 to 39 are recent.
3. `design/handoff-design-system.md`, especially sections 4 and 5.
4. `plan/agent-behavior.md` for what Agent Status and Confidence mean, so names and states are the product's own.
5. Worked examples: `src/components/ui/badge.tsx`, `checkbox.tsx`, `table.tsx` with stories and tests.
6. `src/styles/tokens.css`, `theme.css`, `typography.css`, `utilities.css`

## How to build each one

1. Read the component from Figma: every variant, property, size, fill, stroke, effect, text style, and its description. Keep queries compact.
2. These are written by hand; there is no shadcn CLI step. Compose from kit parts in `src/components/ui/` where one fits (for example `Badge`, `Icon`, `Tooltip`). **Do not make a one-off styled copy of something the kit already has.** If a kit part needs a change to be reusable here, report it; do not edit it.
3. Props follow the Figma properties, named for meaning, not looks: `tone="wasted"`, not `color="orange"`. Variants are a closed union type. Document each prop with a short comment.
4. Tokens only. Tints through the existing `*-subtle` and `*-border` tokens or `color-mix` in a token. A new token goes in `tokens.css` and `theme.css` with its Figma variable name in a comment; a new text, shadow or radius name is reported to me for `src/lib/utils.ts` (decision 31).
5. Stories under `Guardian/<Name>`: a Playground plus one story per variant and state, with real content from the screens (the consistent scenario: budget $10,000, spent $8,240.00, 82%, wasted $214.20, and so on; take text from the screens, do not invent).
6. Tests: rendering, each variant, accessible name and role, and any value logic (clamping, rounding, counts).

## Rules specific to this batch

- **Never color alone.** Status Badge, Agent Status, Confidence and Metric tones each carry an icon and/or words. A screen reader must get the same information as the eye.
- **Tick Meter** and **Confidence** are data marks. Give them a text alternative: `role="meter"` with `aria-valuenow/min/max` and a readable `aria-valuetext` (for example "82% of budget used", "3 of 4 signals"), or `role="img"` with an `aria-label`, whichever fits; say which and why. The ticks themselves are hidden from screen readers. Clamp `value` to 0 to 100 and test the edges (0, 100, below, above, a non-multiple of 5). Data marks must stay AA against their surface (`data-primary`, `data-muted`, `data-track` are already set for that).
- **Confidence is a counted level**, never shown or announced as a percentage.
- **Money and numbers**: components receive already formatted strings or a number plus a formatter prop; they do not format currency themselves in an ad hoc way. Propose the approach in your report (the data layer in Phase 4 will own formatting). Figures use the `text-figure-*` and `text-metric-*` styles as Figma has them.
- **Skeleton**: the shimmer or pulse, if Figma's notes describe one, is switched off under `prefers-reduced-motion`. It is hidden from screen readers; the loading region's announcement belongs to whoever shows it (document that).
- **Agent Status**: if it has a live or pulsing dot, the same motion rule applies.
- No client-side state or `"use client"` unless a component needs it; these should mostly be plain server-renderable components.
- Borders stay as soft as designed.

## Definition of done

- Each component matches Figma on size, padding, gap, radius, type, fills, strokes and effects, in every variant. Say how you checked, with numbers, and compare at least one variant of each with a Figma screenshot by eye.
- `npm run check` passes.
- No package added.
- Props documented.

## Do not

- Do not commit, push or deploy.
- Do not edit `src/app/`, `src/features/`, `src/api/`, `src/lib/`, `src/components/ui/`, `tests/`, `e2e/`, `.storybook/`, `vitest.setup.ts`.
- Do not start or stop the dev servers (Storybook on 6006, the app on 3000).
- Do not change anything in the Figma file.
- Do not build components from later batches, even if one would be convenient.

## Report back

In plain English, for an owner who is a product designer learning frontend. Lead with anything that needs a decision.

1. What you built, per component, with the files and the props.
2. Each decision you made and why.
3. Every place the component and the screens disagreed, and which you followed.
4. Anything that looks tight or awkward with real content, with measurements.
5. Accessibility or contrast problems the tests found.
6. Tokens or utilities added, and any name I must register in `src/lib/utils.ts`.
7. The final output of `npm run check`.
8. What you did not do or could not verify.
