# Dashboard Visual Direction

_Updated 2026-11-25 (v2). Rule from the owner: the Embercore shadcn-based design system is the foundation. Use its exact values and components; add custom elements only where they make the result better. The Nerve and GPUWise references inform hierarchy and layout, not the skin._

Canvas: https://claude.ai/artifact/2e3kPCLqtsH7MwrwYTK5Sy (page "Dashboard"). Source: `design/directions/Dashboard.dc.html`. Structure: [plan/dashboard-ia.md](../plan/dashboard-ia.md).

## Design system values used (exact)
| Token | Value |
|---|---|
| background | `#070818` |
| sidebar / sidebar border | `#0B0D22` / `#1C2146` |
| card | `#10132C`, border `#2A3063`, radius 16, `elevation/card` |
| muted, popover | `#161A38` |
| secondary | `#1C2146` |
| accent | `#242A57` |
| input | `#343B78` (outline buttons and fields: fill at 30%) |
| foreground / muted-foreground | `#F2F3FF` / `#9AA1D0` |
| primary / gradient end | `#4F5BFF` / `#8B4DFF` |
| chart 1–5 | `#4C8DFF` `#A970FF` `#22D3EE` `#FF4FA3` `#FF8A3D` |
| success / warning / money wasted | `#34E0A1` / `#FFB020` / `#FF8A3D` (subtle fills 14%, borders 40–45%) |
| Fonts | Geist; Geist Mono for `custom/label-caps` and small data |

## Design system components reused
Sidebar, breadcrumb header, search input, outline and ghost buttons, gradient primary button with glow, pill tabs with a solid active tab, stat cards with a trend badge, pill badges, table with caps header on a muted row, progress bars, bar chart with rounded bars, chart tooltip and legend, radial chart.

## Custom elements (not in the kit)
GPU Cell, Confidence Meter, Reversibility Label, the agent mark, the hourly idle chart, the forecast bars (dashed outline), the rules footer.

## Dropped from v1
- Instrument Serif (not in the design system). Numbers are Geist semibold.
- The light primary button. The gradient primary button is back.
- Tick meters. Replaced by the design system's progress bars and radial chart.

## v3 (2026-11-25): follow the Figma frame "Blocks / Dashboard-01"
The owner pointed at Figma node `28017:124987` (page "Pro Blocks (Application)") as the frame to follow for layout and color. Values read from that node:

| Part | Spec |
|---|---|
| Page | `#0B0D22` (sidebar background) behind everything |
| Sidebar | 256 wide, 8 padding; items 32 high, 8 padding, 8 radius, 14px `#DADDF5`; active item `#1C2146`; top action button flat `#4F5BFF`, 8 radius |
| Main panel | Inset: 8 margin top, right, bottom; `#070818`; 16 radius; `shadow/sm` |
| Header | 48 high plus a 1px `#2A3063` bottom border; 24 side padding; 28 toggle button, separator, title; right side 36-high controls |
| Content | 24 padding, 24 gap between sections, 16 gap between cards |
| Stat card | `#10132C` plus a 5% vertical indigo gradient; `#2A3063` border; 16 radius; 24 padding; label 14 muted, outline badge, number 30/36 semibold, two footer lines |
| Section card | 24 padding, 24 gap; title 16/24 regular; description 14 muted |
| Toggle group | Joined 36-high buttons, `#070818` with `#343B78` border, active `#242A57` |
| Tabs | Pill, `#161A38` with `#2A3063` border; active `#4F5BFF`; count badges |
| Outline button | `#343B78` at 30% fill with `#343B78` border, 10 radius; small ones 32 high with 12px text |
| Badge | `#070818` fill, `#2A3063` border, 12px semibold, pill |
| Table | `#2A3063` border, 8 radius; head 40 high on `#161A38` with Geist Mono 11 uppercase labels; cells 53 high; caption row with rows-per-page and pagination |

Changes from v2: no page title block (the header carries it), plain stat cards without mini charts, neutral outline badges instead of tinted ones, the findings table is full width, and Recent activity moved into the table's "Done" rows.

## v4 (2026-11-25): slimmer type and textured overview cards
Reference: the "Accounts" cards in the moodboard (Figma node `28001:22134`). Measured there: 16 padding, 20 gap, 36px round icon, number above a muted sub-line, an 18px tick meter with 2px gaps, a blurred light glow from the top edge, a dotted texture, a faint top highlight line; titles in 22px Regular with -2% tracking.

Applied with Embercore colors:
- **Overview cards:** 16 padding; round icon left and one mono note right; number 26/30 **Regular** with -3% tracking; one 13px muted line; a tick meter (ember, indigo, mint, blue). Card surface: `#10132C` plus a soft indigo glow from the top, a dotted texture fading out by 58%, and a 1px top highlight.
- **Section cards:** a much fainter top glow (7%), no texture.
- **Type scale, lighter:** section title "Overview" 22/28 Regular -2%; card titles 18/24 Regular -2%; money in findings 22/28 Regular -3%; badges 12px Medium. Nothing above weight 500 except small UI labels.
- **Rule:** hierarchy comes from size, spacing and color, not from bold weights.

## v5 (2026-11-25): the real pixel texture, softer and darker cards
How the reference card (Figma node `28001:22143`) is built, bottom to top:
1. Fill `#12141A`, 1px border `#1F1E1E`, 16 radius, clipped.
2. A wide blurred shape, `#C5E7FF` at 20% with a 120 blur, across the middle: a very soft lift, not a visible gradient.
3. **The pixel texture is a mask**, not a visible layer: an 800×800 image tiled at about 127px. Behind the mask sit blurred white ellipses at only 5–10% opacity, so the dots light up faintly, mostly toward the upper right.
4. A 1px top line, white fading 0 → 60% → 0.

In the dashboard:
- Texture: the same image, exported from Figma, saved at `design/assets/pixel-texture.png` and uploaded to the canvas (`/_blob/67cd19c0734ff704d7cb422d5ced3e49`). Used as a CSS mask at 127px over two soft white glows (20% upper right, 9% center).
- Surface: `#0C0E22` (darker than `card`), border `#20254F`, one soft glow at 7% through the middle, top line at 28%.
- Open point: `#0C0E22` and `#20254F` are not design-system tokens yet. If approved, add them (for example `card-deep` and `border-subtle`).

## v6 (2026-11-25): color rules
The owner's rule: use color selectively, only where it carries meaning; everything else comes from the brand palette and its shades.

| Color | Allowed use | Where it appears on the dashboard |
|---|---|---|
| **Indigo and its shades** (`#4F5BFF`, `#7C86FF`, `#A5ACFF`) | The default for all data, meters, charts and actions | Meters, spend bars, "today" highlight (`#A5ACFF`), forecast outlines, active tab, primary button |
| **Ember** `#FF8A3D` | Waste only: money being wasted and the GPUs causing it | The wasted amount, the idle GPU cells and their row, the idle hours in the chart, the idle cluster's bar in cost drivers |
| **Mint** `#34E0A1` | Confirmed safe: agent confidence and reversibility; the live status dot | Confidence bars, the Reversible badge, the header status dot |
| **Amber** `#FFB020` | One warning at a time | The budget forecast callout only |
| **Neutrals** (`#F2F3FF`, `#DADDF5`, `#9AA1D0`) | Text, icons, notes, badges | Everything else |

Removed in this pass: mint and blue meters, the amber and mint notes on overview cards, amber "Needs you" icons, mint "Done" icons, the ember and indigo dots on type badges, and the ember "today" bar in the spend chart.

## v7 (2026-11-25): the two zone cards, rebuilt
Owner feedback: the Idle Watchdog and Spend Guardrails cards looked AI-generated and cluttered, the GPU component was unattractive, and there were too many icons and colors.

Both cards now share one structure, top to bottom:
1. **Header:** title, a small caps tag (NOW or FUTURE), one quiet text link.
2. **The finding as a sentence:** 22px headline plus one muted line.
3. **Three figures in a row:** caps label above a 26px regular number.
4. **One visual:** a timeline strip (Idle) or the daily spend chart (Spend).
5. **Actions:** at most two buttons, plus one reassurance line.
6. **A plain table** under a divider: caps header row, then rows.

Component changes:
- **GPU cells are gone.** Each GPU is now a slim 6×24 vertical bar filled to its utilization ("GPU bars"); a cluster is a row of them. Idle bars are ember.
- **Idle-hours chart** became a single timeline strip: working hours, then idle hours.
- **Spend chart:** past days are muted (`#2A3063`), today is the only bright bar (`#7C86FF`), forecast days are dashed outlines, labels sit inside the chart, no legend and no tooltip.
- **Removed:** the bordered fleet box, the Dismiss button, the confidence and Reversible badges (now plain text), the forecast callout box, the time-range toggle, the four rule badges, the lock icon, and all icons inside these two cards.
- **Rule for future screens:** one headline, three figures, one visual, two actions, one table. No icon unless it is the only way to say something.

## v8 (2026-11-25): equal heights and scalable lists
- **Section cards in a row are always the same height.** The row stretches both cards; inside each card the upper block grows and the list and footer sit at the bottom, so headers, lists and footers line up across the row.
- **Lists scroll inside the card.** Each list body is a fixed 260px (four rows). The column header stays above it and the footer stays below it, so a fifth, tenth or fiftieth row never changes the card's height.
- **Both cards end with the same kind of footer:** three label-and-value pairs.
- **The two visuals are the same height** (about 180px): GPU use over time on the left, daily spend on the right.
- **Tables get a real title:** a 22px heading plus one line saying what the table contains. The findings table is titled "Guardian findings".
- The spend list now shows all four clusters, and the shares add up to 100% and $412.00.

## Review panel (2026-11-25)
Source: [directions/Review.dc.html](directions/Review.dc.html). A side panel (560 wide, surface `#0B0D22`, left border `#2A3063`) over the dimmed dashboard. Built for the idle finding on training-cluster-2.

Order, top to bottom:
1. **Header:** the same finding sentence, owner line and three figures as the dashboard card, so the user recognises what they clicked.
2. **Why Guardian thinks it is idle:** the 5 signals as a table (signal, 48 h mini chart, value now, the idle rule).
3. **What will change:** stops, keeps, saves, untouched.
4. **How Guardian will do it:** 3 numbered steps; the stop only runs if the snapshot succeeds.
5. **Footer (always visible):** reversible note with the mint dot, then Snapshot & stop, Cancel, More (snooze, dismiss, mark as protected).

Color: ember only on "wasted so far"; mint only on the reversible dot; everything else indigo shades and neutrals.

Not designed yet: the budget (pause rule) version of the panel, in-progress and done states, the undo toast, snapshot-failed error, medium confidence caution, the open "More" menu.
Note: [plan/user-flows.md](../plan/user-flows.md) still shows the old numbers (61 hours, $86/day); the designs use 24 hours and $215.28/day.
