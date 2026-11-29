# Task card: Activity Item link and the summary card glow

_For the Design System Engineer. Written 2026-11-29 by the main session (Tech Lead)._

Short card. The Activity page (Phase 5e, uncommitted) needs two things from shared code.

## Read first

`CLAUDE.md`, `.claude/agents/design-system-engineer.md`, `docs/decisions.md` 37, 49, 51 (a row is not a button; the stretched-link pattern of `ResourceRow`'s `control`), 54 (Activity Item), and these files: `src/components/guardian/activity-item/`, `src/components/guardian/resource-row/resource-row.tsx` (how `control` stretches a real link over the row), `src/styles/utilities.css` (`pixel-texture`, `pixel-texture-strip`, and the `--pixel-texture-glow` variable), and `src/features/activity/parts/summary-card.tsx` line ~36 (the inline glow the feature had to write). Figma file `yIa9KTivOAEPgLjszSBXwc`, read-only: the "This month" card on `05.1 · Activity` (`28086:31163`) for the glow, and board `06.2` (`28105:37892`) for row hover and focus.

## Build

1. **`ActivityItem` gets an optional `href`.** When given, the message becomes a real link stretched over the row (the same pattern as `ResourceRow`'s `control`): the whole row is clickable, keyboard users Tab to one link per row, hover and focus looks from board 06.2. Without `href`, nothing changes. The time, actor and amount stay readable text. Story and tests (link name, Tab order, no nested interactive elements).
2. **A named texture utility for the Activity summary card.** Read the card's glow from Figma (the gradient stops over the dot texture) and add a utility beside `pixel-texture-strip` (for example `pixel-texture-summary`), built from tokens with `color-mix`, with its Figma source in a comment. If it equals an existing one, say so instead.

## Definition of done

`npm run check` passes. No package added. Props documented. Measured against Figma where Figma draws it.

## Do not

Touch only `src/components/guardian/activity-item/` and `src/styles/utilities.css`. Do not edit `src/features/`, `src/api/`, `src/lib/`, `docs/`, `plan/`, `design/`. Do not start or stop the dev servers. Do not commit.

## Report back

Short: the prop and utility names, how you checked against Figma, tests added, the final `npm run check`.
