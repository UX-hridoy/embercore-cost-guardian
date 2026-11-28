# Task card: Kit batch 2 (form controls)

_For the Design System Engineer. Written 2026-11-28 by the main session (Tech Lead)._

## Goal

Add five shadcn form controls, adjusted to match Embercore, each with Storybook stories and unit tests.

| Component | Figma kit node (file `yIa9KTivOAEPgLjszSBXwc`) | Where it is used on our screens |
| --- | --- | --- |
| Input | `65:533` | Guardrails: monthly limit, warn, propose a pause. Dialogs: search clusters, new monthly limit. Includes the **error** state with a message |
| Select | `345:11530` | Guardrails: "Idle for at least", "After actually busy", "Ignore data older than" |
| Switch | `60:450` | Guardrails: hard stop, pause Guardian |
| Checkbox | `46:112` | "Protect a resource" dialog, including a checked-and-disabled row |
| Radio Group | item `65:326`, group `65:341` | "Dismiss with a reason" dialog, each option with a description |

Screens to read for real usage: `04.1 · Guardrails` (`28084:30961`), `04.2 · Guardrails · Unsaved, with an error` (`28103:37455`), and the dialogs on board `06.1 · Menus and dialogs` (`28096:33673`).

## Read first

1. `CLAUDE.md`, `AGENTS.md`, `.claude/agents/design-system-engineer.md`
2. `docs/decisions.md`, all of it. Decisions 18 to 26 came out of Button and batch 1.
3. `design/tasks/kit-batch-1.md` for the build steps, which are the same here.
4. The worked examples: `src/components/ui/button.tsx` and the batch 1 components with their stories and tests.
5. `src/styles/tokens.css`, `theme.css`, `typography.css`, `utilities.css`

## How to build each one

The same eight steps as batch 1 (read Figma compactly, `npx shadcn@latest add <name>`, review what the CLI changed and remove any uninvited package such as `cn`, rewrite to match, tokens only, icons through `Icon`, stories under `Kit/<Name>`, tests).

## Rules learned from batch 1 (new on this card)

1. **When the kit component and our screens disagree, follow the screens.** The screens are what the owner designed and approved; the kit is starting material. In batch 1 the kit Toggle said 6px padding while every toggle on the screens used 10px; the owner chose the screens. So for each component, read the instances on the screens listed above as well as the kit node, and build to the screens. Report every disagreement you find.
2. **Flag anything that looks tight or awkward with real labels, even when it matches Figma.** In review the owner changed tabs from equal widths to hugging, and Badge from 20px to 24px. If a control's text sits close to its edge, or a height feels cramped beside its neighbours (buttons are 36 and 32, chips 26, badges 24), say so in your report with the measurement. Do not change the design yourself.
3. **Bordered components have 1px less padding than Figma shows** (decision 22).
4. **Pop-ups**: Storybook already puts the font variables on `<html>`, and unit tests already have a `ResizeObserver` stand-in in `vitest.setup.ts`. If Select needs another browser feature that jsdom lacks (for example `scrollIntoView` or pointer capture), do not patch it inside your test file: tell me what is missing so it goes in the shared setup, and say which tests are waiting on it.
5. **Never skip or soften a test to get a pass.**

## Rules specific to this batch

- **Borders stay soft.** Input and Select outlines use `border-input` exactly as designed. It is below 3:1 on purpose (an owner decision, see `design/figma-component-plan.md`). Do not raise it. The story accessibility test checks text contrast, not border contrast, so it should not object; if it does, report it, do not work around it.
- **Labels are real.** Every control must have an accessible name. Provide a small `Label` (shadcn `label`) if one is needed to associate a visible label with its control, and use it in the stories. Description and error text must be tied to the control with `aria-describedby`; an invalid input has `aria-invalid`.
- **Input error state**: red outline using the destructive/danger tokens as Figma has it, with the message below. Never color alone: the message text carries the meaning.
- **Select**: the trigger looks like the Figma Select (State Filled). The opened list uses the `popover` surface, `border`, `rounded-md`, `shadow-md`, matching the menus on board 06.1. Keyboard: arrow keys, Enter, Esc, type-ahead as the library provides.
- **Switch**: off and on as in Figma; off is the default look on Guardrails.
- **Checkbox**: unchecked, checked, and checked-and-disabled. With label and description.
- **Radio Group**: items with a title and a description line, as in the "Dismiss with a reason" dialog. Arrow keys move between options.
- Respect `prefers-reduced-motion`.

## Definition of done

- Each component matches the screens (and the kit where they agree) on height, padding, gap, radius, type, fills, strokes and shadows. Say how you checked, with numbers.
- `npm run check` passes.
- No dependency that is not needed. List every package the batch added and why.
- Props documented with short comments.

## Do not

- Do not commit, push or deploy.
- Do not edit `src/app/`, `src/features/`, `src/api/`, `tests/`, `e2e/`, `.storybook/`, `vitest.setup.ts`, or components from earlier batches (report a problem in them instead).
- Do not start or stop the dev servers (Storybook on 6006, the app on 3000).
- Do not change anything in the Figma file.

## Report back

In plain English, for an owner who is a product designer learning frontend. Lead with anything that needs a decision.

1. What you built, per component, with the files.
2. Each decision you made and why.
3. Every place the kit and the screens disagreed, and which you followed.
4. Anything that looks tight or awkward with real labels, with measurements.
5. Accessibility or contrast problems the tests found.
6. Packages added. Tokens added.
7. The final output of `npm run check`.
8. What you did not do or could not verify.
