# Task card: Guardian batch 5 (charts)

_For the Design System Engineer. Written 2026-11-29 by the main session (Tech Lead)._

The last batch of Phase 3. In Figma the charts are sample drawings; in code they are drawn from data. Correct maths and honest presentation of the numbers matter as much as the look.

## Goal

Three components in `src/components/guardian/`, one folder each with the component, its stories and its tests.

| # | Component | Figma node (file `yIa9KTivOAEPgLjszSBXwc`) | Notes |
| --- | --- | --- | --- |
| 24 | Idle Timeline Chart | `28064:25856` | GPU use over time for one resource, with the point where it went idle |
| 25 | Spend Chart | `28064:25899` | Spend against the budget over the month, with the forecast and the threshold lines |
| — | Chart Tooltip | not a Figma component; drawn on board `06.2 · Interaction details` (`28105:37892`) | The **dark** tooltip for charts. This is deliberate: text tooltips use the kit's brand indigo `Tooltip`; chart tooltips are dark (owner decision). Do not use the indigo one here |

Read each component's **description** in Figma, and each in use: Idle Timeline on `02.1 · Review panel` (`28050:23555`) and the other screens of section `02`; Spend Chart on `01.1 · Dashboard` (`28044:23129`) and section `03`; chart hover, focus and tooltip on board `06.2`. Look for the chart states the screens draw (loading, no data yet, partial data, stale data, over budget) and build each one that is drawn. Follow the screens where they disagree with the component, and report every disagreement.

## Read first

1. `CLAUDE.md`, `AGENTS.md`, `.claude/agents/design-system-engineer.md`
2. `docs/decisions.md`, all of it. Especially 41 (Tick Meter grid), 43 (finished text), 45 and 46 (data pictures; sparkline maths in a pure function), 52 (Threshold Track placed from numbers, close labels), 53 (`TruncatedText`).
3. `design/tasks/guardian-batch-1.md` to `guardian-batch-4.md`: their build steps and rules apply unchanged.
4. `design/handoff-design-system.md` section 5.
5. `plan/agent-behavior.md`, `plan/data-contract.md`, `plan/edge-cases.md`: what the idle point means, how the forecast is described ("around", never a promise), the warn and pause thresholds, the pause trigger.
6. In `src/components/guardian/`: `signal-sparkline/` (the worked example for geometry in a pure function with its own tests), `threshold-track/`, `tick-meter/`, `card/`, `skeleton/`, `state-message/`.
7. `src/styles/` (all four files) and `src/lib/utils.ts`.

## How the charts are built

- **Inline SVG, no chart library, no new package.** These are two specific charts with a specific look; a library would fight the design and add weight. If you conclude a library is truly needed, stop and report why before installing anything.
- **Geometry in pure functions**, one file per chart (`idle-timeline-geometry.ts`, `spend-chart-geometry.ts`), with unit tests on plain numbers: scales, paths, tick positions, marker positions, the hit regions for hover. The component only renders what the function returns.
- **Responsive.** The chart fills its container's width. Use a `viewBox` in the design's units with `preserveAspectRatio` chosen so text and stroke widths do not stretch: strokes use `vector-effect: non-scaling-stroke`; axis and label text is rendered as HTML positioned over the SVG (or as SVG text at a fixed size) so it stays the designed size at any width. Say which you chose and why. If measuring the container is needed, a `ResizeObserver` in a small hook is fine (the unit-test stand-in exists); avoid layout shift on first paint.
- **Colors from tokens only**: `data-primary`, `data-secondary`, `data-muted`, `data-track`, the money and status tones. Gradient fills under a line are built from the token with `color-mix`, like the Callout fades. Grid lines and axes stay as soft as designed.
- **Data in, words in.** Props are typed arrays of points (time and value) plus the facts the chart marks (idle since, budget, thresholds, forecast). Axis labels and tooltip values arrive formatted, or through formatter props; the chart never formats money or dates in an ad hoc way (decision 43). Propose the exact prop shape so it lines up with `plan/data-contract.md`, and flag any place the contract lacks what the chart needs.
- **Edge cases, each with a story and a geometry test:** no points; one point; all values equal; values of 0; missing readings (a gap, not a line through zero); unevenly spaced times; a value above the scale; spend over budget; thresholds equal, at 0 or at 100, or absent; a forecast that ends before or after the month; very narrow and very wide containers. A division by zero or a `NaN` in a path is a bug.
- **The forecast is not a fact.** Draw it as Figma does (dashed or lighter) and keep it visually distinct from recorded spend. Never extend recorded data with invented points.

## Accessibility

- Each chart is one image to a screen reader, with a short `label` (what it is) and a longer `summary` in words that states what the chart shows ("GPU use fell from about 92% to 4% on Sunday at 08:10 and has stayed there for 24 hours"). The caller passes both; they are required. Use `role="img"` with `aria-label` and `aria-describedby`, or a `figure` with `figcaption`; say which and why.
- **The data is also available as a table.** Provide a visually hidden data table (or an optional visible "Show as table" if the screens have one) built from the same points, so the numbers are reachable without sight. If this is too heavy for the idle timeline's point count, propose a sensible reduction and flag it.
- **Hover and keyboard.** As board `06.2` draws: hovering shows the Chart Tooltip and a marker at the nearest point. The same must work from the keyboard: the chart is one Tab stop, the arrow keys move between points, Home and End jump to the ends, Escape hides the tooltip. The focused point's value is announced (a polite live region with one short sentence, not every pixel of movement).
- Never color alone: recorded versus forecast, and idle versus busy, differ by line style or a label as well as color.
- Data marks keep at least 3:1 against the card surface (`data-muted` was set for this).
- Motion: any draw-in or tooltip transition follows decision 32 and is off under `prefers-reduced-motion`.

## Chart Tooltip

- A small dark surface positioned near the point, never off the edge of the chart, with the value(s) and the time. Presentational: it takes its content and position; the chart decides where it goes. It is not the kit `Tooltip` and does not use its indigo style.
- Read its fill, outline, radius, shadow, padding and type from board `06.2`.

## Definition of done

- Each chart matches Figma for the sample data on size, padding, axis and label positions, type, strokes, fills and markers. Say how you checked, with numbers, and compare each with a Figma screenshot by eye. Because Figma's line is a sample drawing, match its **style** exactly and its **shape** as closely as the sample data allows; say which sample data you used.
- Every state the screens draw has a story. Every edge case above has a story and a test.
- `npm run check` passes.
- No package added.
- Props documented.

## Working tree note

Guardian batch 4 is reviewed but not committed yet, so `git status` shows its files and small changes to `dialog.tsx`, `sheet.tsx`, `card.tsx`, `metric.tsx`, `confirm-dialog`, `metric-strip` and `docs/decisions.md`. Those are finished work: leave them exactly as they are.

## Do not

- Do not commit, push or deploy.
- Do not edit `src/app/`, `src/features/`, `src/api/`, `src/lib/`, `src/components/ui/`, components from Guardian batches 1 to 4, `tests/`, `e2e/`, `.storybook/`, `vitest.setup.ts`, `docs/`.
- Do not start or stop the dev servers (Storybook on 6006, the app on 3000).
- Do not change anything in the Figma file.

## Report back

In plain English, for an owner who is a product designer learning frontend. Lead with anything that needs a decision.

1. What you built, per component, with the files and the props.
2. Each decision you made and why.
3. Every place the component and the screens disagreed, and which you followed.
4. Anything that looks tight or awkward with real data, with measurements.
5. Accessibility or contrast problems the tests found.
6. Tokens or utilities added, and any name I must register in `src/lib/utils.ts`.
7. Anything `plan/data-contract.md` lacks that the charts need.
8. Anything an existing component could not do, with the exact change you would make.
9. The final output of `npm run check`.
10. What you did not do or could not verify.
