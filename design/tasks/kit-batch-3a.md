# Task card: Kit batch 3a (floating surfaces)

_For the Design System Engineer. Written 2026-11-29 by the main session (Tech Lead)._

Batch 3 is split in two. This card is the surfaces that float above the page. Card 3b (Table, Sidebar, Scroll Area) follows after this one is reviewed.

## Goal

Add five shadcn components, adjusted to match Embercore, each with Storybook stories and unit tests.

| Component | Figma (file `yIa9KTivOAEPgLjszSBXwc`) | Where it is used on our screens |
| --- | --- | --- |
| Dialog | kit `112:602`; our Confirm Dialog `28080:30901` shows the look in use | "Protect a resource", "Dismiss with a reason", "Change the monthly limit", hard stop confirmation |
| Sheet | no kit node known; the side panel on `02.1 · Review panel` (`28050:23555`, panel `28050:23817`) is the reference | The review side panel, from the right |
| Dropdown Menu | item `330:8549`; menus on board `06.1` | Row "more" menus, project switcher |
| Popover | find the kit node with `search_design_system`; popovers on boards `06.1` and `06.2` | Small floating panels |
| Sonner (toast) | our Toast `28080:30932` shows the look | "Stopped. Undo" confirmations |

Boards to read for real usage: `06.1 · Menus and dialogs` (`28096:33673`) and `06.2` (`28105:37892`).

## Scope: shells only

These are the **kit shells**: surface, outline, radius, shadow, overlay, padding, title and description type, close button, open and close behavior, focus handling. The custom Guardian components that sit inside them (Confirm Dialog, Toast, the review panel's content) are Phase 3 and are **not** built here. Stories fill the shells with short realistic content from the screens so the shell can be judged.

For Sonner: build `Toaster` styled so a plain toast already matches the Figma Toast surface (`secondary` fill, `border`, `rounded-lg`, overlay shadow, position as on the screens). The custom Toast layout comes in Phase 3.

## Read first

1. `CLAUDE.md`, `AGENTS.md`, `.claude/agents/design-system-engineer.md`
2. `docs/decisions.md`, all of it. Decisions 21, 24 and 27 to 30 changed with batch 2.
3. `design/tasks/kit-batch-1.md` for the eight build steps, and `design/tasks/kit-batch-2.md` for the rules learned (follow the screens over the kit; flag anything tight; 1px less padding on bordered components; report missing jsdom features, do not patch them locally; never skip or soften a test).
4. Worked examples: `src/components/ui/select.tsx` (a pop-up with a portal) and `tooltip.tsx`, with their stories and tests.
5. `src/styles/tokens.css`, `theme.css`, `utilities.css`

## Rules specific to this batch

- **Surfaces.** Dialog and Sheet use what the screens use: check each for fill (`popover` or `card`), `border`, radius (`rounded-xl` is 16px for dialogs and the side panel) and `shadow-overlay`. Menus and popovers: `popover`, `border`, `rounded-md`, `shadow-md`, 4px padding, items 32px high with 6px corners, the same as `SelectContent`. If Select's list and the Dropdown Menu should share classes, say so in the report; do not edit `select.tsx`.
- **Overlay.** The dimmed layer behind a dialog and the sheet uses the `scrim` token at the opacity Figma has (see `overlay-scrim-*` in `utilities.css`; add a utility only if the value is new, with its Figma source in a comment).
- **Borders stay soft**, exactly as designed. Do not raise them for contrast.
- **Motion.** Open and close animations should be short and quiet (fade, plus a small slide for the sheet). Every animation is switched off under `prefers-reduced-motion`. Add no animation package; if the shadcn output needs `tw-animate-css` or similar, stop and report, and write the few keyframes in our CSS proposal for me to place.
- **Accessibility, which matters most here.**
  - Dialog and Sheet: focus moves in on open, is trapped while open, returns to the trigger on close; Esc closes; every one has a title (`DialogTitle`, `SheetTitle`), visually hidden if the design shows none, and a description where the design has one.
  - Close button: an icon button with the accessible name "Close", through `Icon`.
  - Dropdown Menu: arrow keys, Home and End, type-ahead, Esc; items, a separator, a label, a destructive item (`text-destructive`, with its icon), a disabled item, and a checked item if the screens use one.
  - Toast: announced politely to screen readers; an action button ("Undo") reachable by keyboard.
  - If the story accessibility test reports `aria-hidden-focus` on an open surface, fix the cause as `select.tsx` did (decision 28). Do not switch a rule off.
- **Icons** are now a true 1.5px on screen at any size (decision 21). Do not set stroke widths yourself.
- **Remove what the screens do not use** (extra sides of Sheet, submenus, radio items and so on), and list what you removed.
- **Packages.** `sonner` is expected. Anything else needs a reason. Sonner's default component reads the theme from `next-themes`; we are dark only, so do not add `next-themes`: pass the dark theme directly.

## Definition of done

- Each shell matches the screens on size, padding, gap, radius, type, fills, strokes, shadows and overlay. Say how you checked, with numbers.
- `npm run check` passes.
- Every package added is listed with its reason.
- Props documented with short comments.

## Do not

- Do not commit, push or deploy.
- Do not edit `src/app/`, `src/features/`, `src/api/`, `tests/`, `e2e/`, `.storybook/`, `vitest.setup.ts`, or components from earlier batches (report a problem in them instead). `Toaster` will be mounted in the app layout by the Feature Engineer later; in this batch it appears only in its story.
- Do not start or stop the dev servers (Storybook on 6006, the app on 3000).
- Do not change anything in the Figma file.

## Report back

In plain English, for an owner who is a product designer learning frontend. Lead with anything that needs a decision.

1. What you built, per component, with the files.
2. Each decision you made and why.
3. Every place the kit and the screens disagreed, and which you followed.
4. Anything that looks tight or awkward with real content, with measurements.
5. Accessibility or contrast problems the tests found.
6. Packages added. Tokens, utilities or keyframes added or proposed.
7. The final output of `npm run check`.
8. What you did not do or could not verify.
