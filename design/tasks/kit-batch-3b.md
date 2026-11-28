# Task card: Kit batch 3b (layout pieces)

_For the Design System Engineer. Written 2026-11-29 by the main session (Tech Lead)._

The last kit batch. After it, the kit is complete and Phase 3 (the 25 custom components) begins.

## Goal

Add three shadcn components, adjusted to match Embercore, each with Storybook stories and unit tests.

| Component | Figma (file `yIa9KTivOAEPgLjszSBXwc`) | Where it is used on our screens |
| --- | --- | --- |
| Table | kit Table head and cell; find the nodes from the findings table on `01.1 · Dashboard` (`28044:23129`). 349 instances in the file | The findings table on the dashboard; cells hold text, a Badge, a Button, or (later) our Confidence meter |
| Sidebar | kit Sidebar menu button and group label; find the nodes from the left navigation on `01.1`. 180 instances | The app's left navigation, with one active item |
| Scroll Area | drawn as plain frames in Figma | Lists inside the zone cards; the side panel body |

Other screens worth reading for real usage: `05.1 · Activity` (`28086:31163`) and `04.1 · Guardrails` (`28084:30961`) for the sidebar with a different active item; the dashboard states in section `01` for the table when empty or loading, if they are drawn.

## Read first

1. `CLAUDE.md`, `AGENTS.md`, `.claude/agents/design-system-engineer.md`
2. `docs/decisions.md`, all of it. Decisions 31 to 35 are new: the class merger must be told about any new text, shadow or radius token name (31); motion lives in `theme.css` (32); the browser is told the product is dark and scrollbars are tinted globally (35).
3. `design/tasks/kit-batch-1.md` for the eight build steps, `kit-batch-2.md` and `kit-batch-3a.md` for the rules learned (follow the screens over the kit; flag anything tight; 1px less padding on bordered components where Figma draws the stroke inside; report missing jsdom features, do not patch locally; never skip or soften a test; no animation package, no `next-themes`).
4. Worked examples: `src/components/ui/dialog.tsx`, `sheet.tsx`, `dropdown-menu.tsx` with their stories and tests.
5. `src/styles/tokens.css` (the `sidebar-*` tokens exist already), `theme.css`, `typography.css`, `utilities.css`, `src/app/globals.css`

## Rules specific to this batch

### Table

- Semantic HTML: `table`, `thead`, `tbody`, `tr`, `th scope="col"`, `td`. A `caption` (visually hidden is fine) or `aria-label` names the table.
- Match the findings table on `01.1`: row height (52px in the design), header height and type (`text-label-caps` if that is what it uses), cell padding, the divider color (`border-subtle` or `border`, whichever the screen has; keep it soft), hover fill, and the selected or active row if one is drawn.
- **Header and rows share one column definition.** A past bug in Figma had headers 12px off their columns. In code, column width is set once (on the header cell or a `colgroup`), never separately on header and body. Show this in a story with the real column set.
- Numbers align right and use the mono figure style where the screen does; say which columns.
- A row that opens the side panel must be reachable by keyboard. Do not put a click handler on a bare `tr`. Show the accessible pattern in a story (a real button or link in the first cell, with the row hover as decoration) and explain it in the report so the Feature Engineer follows it.
- Wide tables scroll sideways inside their container, not the page.
- Kit shell only: no sorting, filtering, selection or pagination logic. Stories: the findings table with realistic rows from the screens (Badge and Button in cells), an empty body, and a narrow container.

### Sidebar

- The shadcn `sidebar` is very large (collapsing, mobile sheet, cookies, keyboard shortcut, tooltips, rail, many sub-parts). **Read the screens first, then keep only what they use.** The design is a fixed left navigation: brand area, group labels, menu buttons with an icon and a label, one active item, and whatever sits at the bottom (project or account). If the screens show no collapsed state, build none. List everything you removed.
- If keeping the generated structure would pull in a provider, cookie handling or a mobile sheet that nothing uses, do not keep it for its own sake: a small, readable component set that matches the screens is the goal. If you believe a removed part will be needed soon, say so in the report instead of building it.
- Semantics: a `nav` landmark with an accessible name; the list as `ul`/`li`; each item a link (`asChild` so the app can pass `next/link`); the active item marked with `aria-current="page"`, and styled from that attribute so the look and the meaning cannot drift apart. Never color alone: the active item has its fill and its weight or icon change as drawn.
- Use the `sidebar-*` tokens that already exist. Width, padding, item height, gap, radius, icon size and the active fill come from the screen.
- Stories: the full navigation with each of the three real pages active, hover and focus visible by keyboard, and a long label.

### Scroll Area

- For places that need a designed scrollbar. The global default (decision 35) already makes native scrollbars dark, so this component must look consistent with it: thumb `input`, track see-through, rounded thumb. Thickness and inset from the screens if drawn; otherwise propose values and flag them.
- It must stay keyboard scrollable: the viewport is focusable when it overflows and holds nothing focusable, with the kit focus ring inside its edge (as `SheetBody` does), and needs an accessible name in that case. Document this in the prop comment.
- Stories: a list taller than its box (use the zone card list content), a horizontal case, and content that fits (no bar shown).
- Do not edit `sheet.tsx`. If `SheetBody` should use Scroll Area, say so in the report.

### Both

- Borders and dividers stay as soft as designed.
- Any new text, shadow or radius token name goes in `theme.css` or `typography.css` **and is reported to me for `src/lib/utils.ts`** (decision 31). You may not edit `src/lib/`.
- Icons through `Icon`; do not set stroke widths.
- Respect `prefers-reduced-motion` for any transition.

## Definition of done

- Each component matches the screens on size, padding, gap, radius, type, fills, strokes and dividers. Say how you checked, with numbers.
- `npm run check` passes.
- Every package added is listed with its reason. None is expected.
- Props documented with short comments.

## Do not

- Do not commit, push or deploy.
- Do not edit `src/app/`, `src/features/`, `src/api/`, `src/lib/`, `tests/`, `e2e/`, `.storybook/`, `vitest.setup.ts`, or components from earlier batches (report a problem in them instead).
- Do not start or stop the dev servers (Storybook on 6006, the app on 3000).
- Do not change anything in the Figma file.

## Report back

In plain English, for an owner who is a product designer learning frontend. Lead with anything that needs a decision.

1. What you built, per component, with the files.
2. Each decision you made and why.
3. Every place the kit and the screens disagreed, and which you followed.
4. Anything that looks tight or awkward with real content, with measurements.
5. Accessibility or contrast problems the tests found.
6. Packages added. Tokens or utilities added, and any name I must register in `src/lib/utils.ts`.
7. The final output of `npm run check`.
8. What you did not do or could not verify.
