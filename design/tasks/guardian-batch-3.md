# Task card: Guardian batch 3 (composed components)

_For the Design System Engineer. Written 2026-11-29 by the main session (Tech Lead)._

These are assembled from the kit and from Guardian batches 1 and 2. The main risk in this batch is rebuilding something that already exists; the main skill is composition.

## Goal

Seven components in `src/components/guardian/`, one folder each with the component, its stories and its test.

| # | Component | Figma node (file `yIa9KTivOAEPgLjszSBXwc`) | Built from |
| --- | --- | --- | --- |
| — | Card | not a Figma component: the card surface recipe (`card` fill, soft radial glow, `border`, radius `xl`, `elevation/card`). Read it from the cards on `01.1` | — |
| 14 | Stat Card | `28038:23380` | Card, Tick Meter |
| 15 | Resource Row | `28091:33270` | GPU Bars, Tick Meter |
| 16 | Evidence Row | `28091:33300` | Signal Sparkline |
| 17 | Setting Row | `28081:30899` | kit Switch, Select, Input, Toggle Group, Button. Controls: Switch, Select, Input, None, Choice, Button |
| 18 | Threshold Track | `28081:30905` | Tick Meter |
| 19 | Activity Item | `28081:30955` | Status Badge or icon tile, as drawn |

Read each component's **description** in Figma, and each in use: `01.1 · Dashboard` (`28044:23129`), `02.1 · Review panel` (`28050:23555`), `04.1 · Guardrails` (`28084:30961`), `04.2 · Guardrails · Unsaved, with an error` (`28103:37455`), `05.1 · Activity` (`28086:31163`), and board `06.2` (`28105:37892`) for hover and focus on rows. Follow the screens where they disagree with the component, and report every disagreement.

## Read first

1. `CLAUDE.md`, `AGENTS.md`, `.claude/agents/design-system-engineer.md`
2. `docs/decisions.md`, all of it. Especially 27 and 30 (form controls are bare; the row places the label, help and red error message), 36 (one column definition for a header and its rows), 37 (a row is not a button), 40 to 48 (Guardian house rules; 45: small data pictures are hidden when the text beside them says the same).
3. `design/tasks/guardian-batch-1.md` and `guardian-batch-2.md`: their build steps and rules apply unchanged.
4. `design/handoff-design-system.md` section 5.
5. `plan/agent-behavior.md`, `plan/user-flows.md`, `plan/data-contract.md` for what the rows mean.
6. Every component in `src/components/guardian/` and the kit parts named above, with their prop comments.
7. `src/styles/` (all four files) and `src/lib/utils.ts`.

## Rules specific to this batch

- **Compose, do not copy.** Use `TickMeter`, `GpuBars`, `SignalSparkline`, `StatusBadge`, `MetaChip`, `Metric`, and the kit `Switch`, `Select`, `Input`, `ToggleGroup`, `Button`, `Label`, `Tooltip` as they are. If one cannot do what a design needs, **stop on that point and report it** with the exact need; do not edit it and do not restyle a private copy.
- **Card** is the surface only: fill, glow, outline, radius, shadow, and whatever padding the cards share. It takes `children` and, if the screens need it, `asChild` or an element prop (`section`, `article`). The glow comes from tokens (see `overlay-surface-glow` in `utilities.css`; add a card glow utility if the values differ, with its Figma source). Register nothing new in `src/lib`; report names instead.
- **Setting Row** is the form row for Guardrails. It owns what decision 27 left to it:
  - the title is the control's label (`Label` with `htmlFor`, or `aria-labelledby` for Switch and Toggle Group);
  - the help line is tied with `aria-describedby`;
  - an `error` prop shows the message in `text-destructive` under the control, sets `aria-invalid` on it, and is included in `aria-describedby` (decision 30). The row grows to fit, as on `04.2` (73px to 97px);
  - ids are generated with `useId`, so two rows never clash.
  - Choose the API that keeps this wiring impossible to forget. Either the row renders the control from props (`control="switch"` and so on), or it takes the control as a child and injects the ids (a render prop or `Slot`). Pick one, say why, and show every control type in stories: Switch, Select, Input, Input with error, Choice (the three-way toggle, including the disabled-and-unselected option from the Guardrails screen), Button, None.
  - It stays presentational: values and change handlers come from props. No form library, no validation logic.
- **Resource Row and Evidence Row** are list rows. Header and rows share one column definition (decision 36): export the column template (a class or constant) from the component so the list header on the screen uses the same one, and show a header plus rows in a story. The small pictures inside them are decoration when the row's text says the same thing (decision 45): pass no `label` unless the picture carries something the text does not. A row is not a button (decision 37): if a row opens something, the control is a real button or link inside it; hover and focus looks come from board `06.2`.
- **Threshold Track** shows where spending stands against the warn and pause lines. Positions come from numbers (spent, budget, thresholds), are clamped, and survive edge cases: thresholds equal, a threshold at 0 or 100, spent over budget, a missing threshold (hard stop off). Labels must not overlap when two thresholds are close; say what you do in that case and flag it if the design does not answer it. It needs a text alternative that states the facts in words (the caller passes it, per decision 43).
- **Stat Card**: figures arrive as finished strings. If it has a trend or delta, direction is never color alone.
- **Activity Item**: a log entry. Use a `time` element with a machine-readable `dateTime` for the timestamp; the visible text is passed in already formatted. A list of items is a real list (`ol` or `ul` plus `li`, with a small wrapper as `Steps` does), newest first as the screen has it.
- Long content: every row shows what happens with a long name or amount (truncate with the Tooltip, or wrap), matching the 06.2 rule for cut-off text.
- Borders stay as soft as designed. Icons through `Icon`. Motion follows decision 32 and is off under `prefers-reduced-motion`.
- **Storybook note:** if new utility classes look unstyled, re-save `src/styles/utilities.css` unchanged. Do not restart the server.

## Definition of done

- Each component matches Figma on size, padding, gap, radius, type, fills, strokes and effects, in every variant and state. Say how you checked, with numbers, and compare at least one variant of each with a Figma screenshot by eye.
- `npm run check` passes.
- No package added.
- Props documented.

## Do not

- Do not commit, push or deploy.
- Do not edit `src/app/`, `src/features/`, `src/api/`, `src/lib/`, `src/components/ui/`, components from Guardian batches 1 and 2, `tests/`, `e2e/`, `.storybook/`, `vitest.setup.ts`.
- Do not start or stop the dev servers (Storybook on 6006, the app on 3000).
- Do not change anything in the Figma file.
- Do not build components from later batches (no Page Banner, State Message, Toast, Confirm Dialog, charts or Metric Strip).

## Report back

In plain English, for an owner who is a product designer learning frontend. Lead with anything that needs a decision.

1. What you built, per component, with the files and the props.
2. Each decision you made and why.
3. Every place the component and the screens disagreed, and which you followed.
4. Anything that looks tight or awkward with real content, with measurements.
5. Accessibility or contrast problems the tests found.
6. Tokens or utilities added, and any name I must register in `src/lib/utils.ts`.
7. Anything an existing component could not do, that you had to work around or left undone.
8. The final output of `npm run check`.
9. What you did not do or could not verify.
