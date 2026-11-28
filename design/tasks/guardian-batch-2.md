# Task card: Guardian batch 2 (small pieces with structure)

_For the Design System Engineer. Written 2026-11-29 by the main session (Tech Lead)._

## Goal

Six more custom components in `src/components/guardian/`, one folder each with the component, its stories and its test, exactly as batch 1 is laid out.

| # | Component | Figma node (file `yIa9KTivOAEPgLjszSBXwc`) | Notes |
| --- | --- | --- | --- |
| 8 | GPU Bars | `28039:23198` | Small bars showing GPUs busy and idle |
| 9 | Signal Sparkline | `28064:25844` | A tiny line of one signal over time. A sample drawing in Figma; in code it is drawn from data |
| 10 | Callout | `28080:30807` | A toned note inside a panel, with a fading gradient fill and stroke |
| 11 | Key Value Row | `28039:23211` | Layouts Row, Stacked, Icon; icons None, Stop, Keep, Lose, Save, Lock, Time, Restart, Info |
| 12 | Step Row | `28039:23232` | One step of a stepper: Pending, Active, Done, Failed, Cancelled; optional connector |
| 13 | Zone Header | `28039:23145` | The header of a dashboard zone card |

Read each component's **description** in Figma (engineering notes), and each in use on `01.1 · Dashboard` (`28044:23129`), `02.1 · Review panel` (`28050:23555`), the other screens in section `02` for Step Row in every state, and board `06.2` (`28105:37892`) for hover and focus. Follow the screens if they disagree with the component, and report every disagreement.

## Read first

1. `CLAUDE.md`, `AGENTS.md`, `.claude/agents/design-system-engineer.md`
2. `docs/decisions.md`, all of it. 40 to 44 came from batch 1 and are the house rules for Guardian components: a folder each, props named for meaning, display components take finished text, data marks have a text alternative, the motion rules.
3. `design/tasks/guardian-batch-1.md`: its "How to build each one" steps and rules apply here unchanged.
4. `design/handoff-design-system.md` section 5 ("Things Figma could not express").
5. `plan/agent-behavior.md` and `plan/user-flows.md` for what the steps and the kept/lost rows mean.
6. Worked examples: everything in `src/components/guardian/` from batch 1, especially `tick-meter/` (a data mark), `meta-chip/` and `status-badge/`.
7. `src/styles/` (all four files) and `src/lib/utils.ts` (the list of registered token names).

## Rules specific to this batch

- **Signal Sparkline is drawn from data.** Props: an array of numbers (and whatever else Figma's properties need, such as tone). Draw it as an inline SVG path computed from the values; no chart library. It must handle: an empty array, one point, all values equal (a flat line, not a division by zero), negative or non-finite values (ignore or clamp; say which), and any width. Stroke width stays constant on screen at any size (`vector-effect: non-scaling-stroke`, as `Icon` does). It is a picture of numbers, so give it a text alternative (`role="img"` with a required `label` such as "GPU use, last 24 hours: 0% throughout"); the caller supplies the words. Keep the path maths in a small pure function with its own unit tests.
- **GPU Bars** likewise takes numbers (for example busy and total), clamps them, and has a text alternative ("3 of 4 GPUs idle"). Decide from the Figma notes whether the caller passes the words or the component builds them from the counts; say which and why.
- **Callout**: Figma's gradient stops and fading stroke use raw tone colors because stops cannot be linked to variables there. In code, build each gradient from the tone token with `color-mix`, in a utility or token, never a raw color. Never color alone: every tone has its icon and its text. If a tone needs a role (`role="note"`, or `role="alert"` for something urgent that appears after an action), follow the Figma notes and say what you chose; do not make static content an alert.
- **Key Value Row**: the Icon layout's icons carry meaning (kept, lost, saved, locked). The icon is decoration only if the text says the same thing; otherwise it needs a name. Use a description list (`dt`/`dd`) where a row is a label and a value, as Metric does, and say how several rows form one list (a wrapper component, or the caller provides the `dl`); pick the one that keeps valid HTML and say why.
- **Step Row**: a stepper is an ordered list. Decide whether Step Row is an `li` and the caller provides the `ol`, or there is a small `Steps` wrapper; valid HTML and a correct reading order are the requirement. The current step is marked with `aria-current="step"` and styled from that attribute (as the Sidebar does with `aria-current="page"`). Each state has its icon and a state word available to screen readers ("Done", "Failed"); the Active state's spinner follows the motion rule. The connector is decoration.
- **Zone Header**: use a real heading element; the level is a prop (or `asChild`) so the page keeps a sensible outline, with a sensible default. If it holds actions (a button, a toggle group), take them as children or a slot, built from kit parts.
- **Compose from the kit and batch 1.** Do not restyle a copy of anything that exists. If a batch 1 component needs a change, report it; do not edit it.
- Borders stay as soft as designed. Icons through `Icon`.
- New tokens or utilities go in `src/styles/` with their Figma source in a comment. **Report any new text, shadow or radius name** for `src/lib/utils.ts`.
- **Storybook note:** after adding new utility classes, the running Storybook may not rebuild its CSS on its own. If a story looks unstyled, re-save `src/styles/utilities.css` without changing it. Do not restart the server.

## Definition of done

- Each component matches Figma on size, padding, gap, radius, type, fills, strokes and effects, in every variant and state. Say how you checked, with numbers, and compare at least one variant of each with a Figma screenshot by eye.
- `npm run check` passes.
- No package added.
- Props documented.

## Do not

- Do not commit, push or deploy.
- Do not edit `src/app/`, `src/features/`, `src/api/`, `src/lib/`, `src/components/ui/`, batch 1 components, `tests/`, `e2e/`, `.storybook/`, `vitest.setup.ts`.
- Do not start or stop the dev servers (Storybook on 6006, the app on 3000).
- Do not change anything in the Figma file.
- Do not build components from later batches (no Stat Card, Evidence Row, Confirm Dialog, Card or Metric Strip), even if one would be convenient.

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
