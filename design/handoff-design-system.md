# Handoff: Design System → Code

_For the Design System Engineer. Written 2026-11-28. Figma file `yIa9KTivOAEPgLjszSBXwc`, page "Main Design ( Embercore)", section `00 · Components`._

Read with: [figma-component-plan.md](figma-component-plan.md) (build log, node IDs, rules) and the agent file `.claude/agents/design-system-engineer.md`.

## 1. Scope
Three things are built, in this order. Nothing else from the shadcn kit is installed.

1. **Tokens**: Figma variables and text styles become CSS variables and Tailwind theme values.
2. **Kit components**: the shadcn components we use, installed with the shadcn CLI, then adjusted where Embercore differs.
3. **Custom components**: the 25 Cost Guardian components.

## 2. Tokens
Source: Figma variable collections `1. TailwindCSS` (primitives, spacing, radius), `2. Theme`, `3. Mode` (semantic colors; use the **Dark** mode values), plus the Embercore primitives under `embercore colors/*`.

- The product is dark only. Define the dark values as the default. Keep the token names so a light mode can be added later by filling a second set.
- Semantic color groups to carry over: `base/*`, `surface/sunken`, `border/subtle`, `data/*` (primary, secondary, muted, track), `status/*` (success, warning, danger, info, each with `-subtle` and `-border`), `money/*` (wasted, saved, each with `-subtle` and `-border`), `brand/*`.
- Text styles: `custom/label-caps`, `custom/metric-sm`, `custom/figure-lg`, `custom/caption`, `custom/title-md`, `custom/title-lg`, `custom/mono-sm`, `custom/axis`, and the kit's `text-xs`, `text-sm`, `text-base` scales. Fonts: Geist and Geist Mono.
- Effects: `elevation/card`, `elevation/overlay`, `glow/primary`, and the kit shadows in use (`shadow/md`).

Surface order, darkest to lightest (a rule, see the build log): page `background` → wells `surface/sunken` → cards and side panel `card` → menus, dialogs, tooltips `popover` → toast `secondary`.

## 3. Kit components to install (exact list)
Counted from the Figma file on 2026-11-28. These 13 appear as instances on our screens or inside our components:

| Component | Uses | Notes |
|---|---|---|
| Button | 326 | Primary has an indigo to violet gradient and the `glow/primary` effect. Variants in use: default, secondary, outline, ghost, destructive; sizes default, sm, icon; states including loading and disabled |
| Table (head, cell) | 349 | Cells hold text, a Badge, a Button, or our Confidence meter |
| Sidebar (menu button, group label) | 180 | Active item state |
| Badge | 81 | Default (filled) for "Needs you", outline otherwise; optional left icon |
| Toggle | 63 | Time range, and the three-way autonomy choice (as a radio group) |
| Tabs | 60 | Findings and Activity filters |
| Input | 12 | Including the error state with a message |
| Select | 10 | |
| Dropdown Menu (item, separator, label) | 16 | Including the error (destructive) item state |
| Switch | 7 | |
| Checkbox | 4 | Including checked and disabled |
| Radio Group | 3 | With description |
| Tooltip | 1 | Brand color. Do not restyle |

Needed for behavior, although drawn as plain frames in Figma: **Dialog** (Confirm Dialog and the small dialogs), **Sheet** (the side panel: inset 12px, radius `xl`, surface `card`), **Popover** (notifications, chart tooltip), **Scroll Area** (lists in the zone cards), **Separator**, and **Sonner** or an equivalent as the base of our Toast.

Icons: 48 lucide icons are in use (list in the build log's source count). `strokeWidth={1.5}` everywhere.

## 4. Custom components (25) and build order
Smallest first, so later ones can be built from earlier ones.

| Order | Component | Figma node | Depends on |
|---|---|---|---|
| 1 | Tick Meter | `28038:23322` | |
| 2 | Metric | `28038:23337` | |
| 3 | Skeleton | `28080:30946` | |
| 4 | Agent Status | `28080:30968` | |
| 5 | Meta Chip | `28123:16508` | |
| 6 | Status Badge | `28123:16478` | |
| 7 | Confidence | `28128:17496` | |
| 8 | GPU Bars | `28039:23198` | |
| 9 | Signal Sparkline | `28064:25844` | |
| 10 | Callout | `28080:30807` | |
| 11 | Key Value Row | `28039:23211` | |
| 12 | Step Row | `28039:23232` | |
| 13 | Zone Header | `28039:23145` | |
| 14 | Stat Card | `28038:23380` | Tick Meter |
| 15 | Resource Row | `28091:33270` | GPU Bars, Tick Meter |
| 16 | Evidence Row | `28091:33300` | Signal Sparkline |
| 17 | Setting Row | `28081:30899` | kit Switch, Select, Input, Toggle, Button |
| 18 | Threshold Track | `28081:30905` | Tick Meter |
| 19 | Activity Item | `28081:30955` | |
| 20 | Page Banner | `28080:30840` | kit Button |
| 21 | State Message | `28080:30880` | kit Button |
| 22 | Toast | `28080:30932` | Tick Meter, kit Button |
| 23 | Confirm Dialog | `28080:30901` | kit Dialog, Key Value Row |
| 24 | Idle Timeline Chart | `28064:25856` | |
| 25 | Spend Chart | `28064:25899` | |

Also needed, not components in Figma: **Card** (the card surface recipe: `card` fill, soft radial glow, `border`, radius `xl`, `elevation/card`), **Metric Strip** (well with the masked dot texture and indigo glow), **Chart Tooltip**, and one shared **Icon** wrapper.

## 5. Things Figma could not express (read before building)
- Tick Meter fill is any value 0 to 100 in code; Figma has steps of 5.
- The three charts and the sparkline are sample drawings; in code they are drawn from data.
- The dot texture is one image used as a mask over a gradient glow, not a flat tiled background.
- Gradient stops and the fading borders on Callout and Page Banner use raw tone colors in Figma because stops cannot be linked to variables there. In code, build each gradient from the tone token.
- A list header and its rows share one column definition.
- Hover and keyboard focus for our own rows are on board `06.2 · Interaction details`; they are not variants.
- Input and select borders are intentionally soft (below 3:1). Do not raise them.

## 6. Definition of done
Per component: matches Figma by screenshot comparison; every variant and state has a Storybook story; a unit test covers variants and accessibility behavior; type check, lint and tests pass; props documented.
