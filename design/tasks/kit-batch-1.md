# Task card: Kit batch 1

_For the Design System Engineer. Written 2026-11-28 by the main session (Tech Lead)._

## Goal

Add five shadcn kit components, adjusted to match the Embercore Figma kit exactly, each with Storybook stories and unit tests.

| Component | Figma node (file `yIa9KTivOAEPgLjszSBXwc`) | Used for |
| --- | --- | --- |
| Badge | `26:169` | Type, status and confidence pills in the findings table. Variants in use: default (filled, "Needs you"), outline; optional left icon |
| Tabs | set `183:539`, trigger `183:532` | Findings filter and Activity filter |
| Toggle | `124:27` | The time range (24 hours, 7 days, This month) and the three-way autonomy choice on Guardrails |
| Tooltip | `17103:809` | Full text of something cut off. Brand color. **Do not restyle it** |
| Separator | `118:2690` | Dividers |

## Read first

1. `CLAUDE.md`, `AGENTS.md`, `.claude/agents/design-system-engineer.md`
2. `docs/decisions.md`, especially 14 to 21
3. `design/handoff-design-system.md`
4. **The worked example: `src/components/ui/button.tsx`, `button.stories.tsx`, `button.test.tsx`, and `src/components/ui/icon.tsx`.** Follow the same shape, comment style and test style.
5. `src/styles/tokens.css`, `theme.css`, `typography.css`, `utilities.css`

## How to build each one

1. Read the component from Figma: every variant, size and state. Get exact heights, padding, gap, radius, fills, strokes, effect styles, text styles and colors. Keep your Figma queries compact (return short strings, not whole node trees).
2. Run `npx shadcn@latest add <name>`. **Never run `shadcn init`.** The network is slow; allow several minutes.
3. Review what the CLI generated and changed (`git status`, `git diff package.json`). If it added a package we do not need, or imports a helper from an npm package instead of `@/lib/utils`, remove it. Button arrived importing `cn` from an npm package called `cn`; that was removed.
4. Rewrite the variants, sizes and states to match Figma. Remove variants and sizes that Figma does not have. Keep shadcn's structure and accessibility behavior (roles, keyboard handling).
5. Use tokens only. If a value you need is not a token yet, add it to `src/styles/tokens.css` and `theme.css` with its Figma variable name in a comment, the same way the existing ones are written. Raw colors appear nowhere else.
6. Icons go through `Icon` from `@/components/ui/icon`.
7. Write `<name>.stories.tsx` under the Storybook title `Kit/<Name>`: a Playground story plus one story per variant group and per state that can be shown without a pointer.
8. Write `<name>.test.tsx`: rendering, each variant, keyboard behavior, accessible names and roles.

## Rules specific to this batch

- **Toggle** is used two ways. As the time range it behaves like a set of radio buttons where exactly one is on. Build the single Toggle to match Figma (`Variant` Default and Outline, `Size` sm and default, states Default, Hover, Pressed, Disabled as Figma has them), and add the shadcn Toggle Group so the group behavior and arrow-key navigation exist. Stories must show the time range and the three-way choice with one option disabled-and-unselected ("Delete idle storage": only "Suggest" can be chosen).
- **Tabs**: the active tab in our designs is a filled indigo pill inside a rounded container. Match Figma, including the count shown in the label ("Needs you · 2").
- **Badge**: the left icon is optional and 12px. Never color alone: every badge has text.
- **Tooltip**: keep the kit's brand indigo surface. This was an explicit owner decision.
- Text contrast must be AA. Borders stay as soft as Figma has them.
- Respect `prefers-reduced-motion` for any animation.

## Definition of done

- Each component matches Figma on height, padding, gap, radius, type, fills, strokes and shadows. Say how you checked.
- `npm run check` passes (type check, lint, format, unit tests, story tests with accessibility).
- No new dependency that is not needed. List every package the batch added and why.
- Props are documented with short comments, as in Button.

## Do not

- Do not commit, push or deploy.
- Do not edit `src/app/`, `src/features/`, `src/api/`, `tests/`, `e2e/`, or the Button and Icon files.
- Do not start or stop the dev servers. Storybook may already be running on port 6006 and the app on 3000.
- Do not "improve" the design. If Figma and a rule disagree, or something is ambiguous, stop and report it.

## Report back

In plain English, for an owner who is a product designer learning frontend:

1. What you built, per component, with the files.
2. Each decision you made and why.
3. Anything in Figma that could not be matched exactly, and what you did instead.
4. Any accessibility or contrast problem the tests found.
5. Packages added. Tokens added.
6. The final output of `npm run check`.
7. What you did not do or could not verify.
