# Embercore Visual Direction

_Locked from the owner's moodboard, 2026-11-25. Figma file: `Shadcn - Embercore` (file key `yIa9KTivOAEPgLjszSBXwc`)._

## What the moodboard says
- **Surfaces:** very deep indigo-navy, never pure black. Cards sit one small step lighter than the page, with thin, low-contrast indigo borders.
- **Accents:** electric indigo-blue and violet, often blended as a gradient, with a soft glow behind hero elements.
- **Data colors:** neon but controlled: blue, violet, cyan, magenta, orange, with green for "good".
- **Details:** big bold numbers, small uppercase labels with wide letter spacing, monospace numerals, pill-shaped filters, hatched or dimmed "inactive" bars, rounded corners of about 8–16px.

## Decisions
| Area | Decision |
|---|---|
| Brand primary | Electric indigo `#4F5BFF`, with violet `#8B4DFF` as the gradient partner |
| Ember | Orange `#FF6B1A` is the brand spark and the "money wasted" signal. It is not the primary button color, so it keeps its meaning: heat = cost |
| Fonts | **Geist** for UI text, **Geist Mono** for numbers, costs, IDs and table headers |
| Theme | Dark-first. The Light mode still has the kit's earlier values and has not been designed yet |

## Token structure in Figma (matches shadcn's code names)
1. **`1. TailwindCSS` → `embercore colors/*`**: 33 base colors (space, indigo, violet, blue, cyan, magenta, ember, amber, mint, sky, red)
2. **`2. Theme` → `colors/*-dark`**: every dark-theme color points at a base color
3. **`3. Mode` → `base/*`**: what components use. Unchanged names, so all 55 kit components updated automatically

### Core dark palette
| Token (code name) | Value | Use |
|---|---|---|
| `background` | `#070818` | Page |
| `sidebar` | `#0B0D22` | Sidebar |
| `card` | `#10132C` | Cards |
| `popover`, `muted` | `#161A38` | Menus, raised and quiet areas |
| `secondary` | `#1C2146` | Secondary buttons |
| `accent` | `#242A57` | Hover |
| `border` | `#2A3063` | Borders |
| `input` | `#343B78` | Field borders |
| `foreground` | `#F2F3FF` | Text |
| `muted-foreground` | `#9AA1D0` | Secondary text (about 7:1 contrast on cards) |
| `primary` | `#4F5BFF` | Primary actions (white text is about 4.9:1) |
| `ring` | `#7C86FF` | Focus ring |
| `destructive` | `#FF5C7A` | Errors, destructive actions |
| `chart-1…5` | `#4C8DFF` `#A970FF` `#22D3EE` `#FF4FA3` `#FF8A3D` | Charts |

### New tokens for Cost Guardian (in `3. Mode`, with CSS names set)
| Group | Tokens | Dark value |
|---|---|---|
| `status/` | `success`, `warning`, `info`, `danger`, each with `-subtle` and `-border` | mint `#34E0A1`, amber `#FFB020`, sky `#38BDF8`, red `#FF5C7A` |
| `money/` | `wasted`, `saved`, each with `-subtle` | ember `#FF8A3D`, mint `#34E0A1` |
| `confidence/` | `high`, `medium`, `low` | point at success, warning, muted text |
| `brand/` | `ember`, `ember-subtle`, `glow`, `gradient-start`, `gradient-end` | `#FF6B1A`, indigo glow at 35%, indigo → violet |

Rule: never use color alone. Every status also gets an icon and a label.

## Component styling (started 2026-11-25)
Shared styles, so every component that uses them updates together:
| Style | What it is | Code name |
|---|---|---|
| `glow/primary`, `glow/destructive` | Top highlight plus a soft colored glow, for main actions | `shadow-glow-primary`, `shadow-glow-destructive` |
| `elevation/card` | Faint top edge light plus a deep soft shadow | `shadow-card` |
| `elevation/overlay` | For sheets, dialogs and popovers | `shadow-overlay` |
| `inner-shadow/*` | Crisp 1px top highlight (softer on secondary) | unchanged |
| `focus/*` | 3px indigo focus ring | unchanged |

- **Radius:** `radius/xl` 14 → 16 and `radius/2xl` 16 → 20, so cards are softer. Controls stay at 8–10.
- **Button:** primary variants use the indigo → violet brand gradient (`brand/gradient-start` → `brand/gradient-end`, both bound to variables) with `glow/primary`; destructive uses `glow/destructive`. Layers renamed to `Left Icon`, `Label`, `Right Icon`, `Loader`.
- **Badge:** pill shape (`rounded-full`), 10px side padding. Layers renamed to `Left Icon`, `Label`, `Right Icon`, `Count`.
- **Card:** uses `elevation/card`.
- The leftover Tailwind and intermediate theme colors are hidden from the color pickers (not deleted).
- **Tabs:** pill-shaped list with a thin border; the active tab is solid primary with white text. Layers: `Icon`, `Label`, `Count Badge`. Code: `rounded-full`, `data-[state=active]:bg-primary data-[state=active]:text-primary-foreground`.
- **Progress:** the filled part uses the brand gradient. Layer renamed `Track` → `Indicator` (shadcn's name).
- **Slider:** the filled part uses the brand gradient; the thumb is light with a 2px primary ring and a glow. Layers: `Track Wrapper`, `Track`, `Range`, `Thumb`.
- **Sheet (side panel):** the panel uses `elevation/overlay`. Layer `_SheetContent` → `Sheet Content`.
- **Shadows:** the `shadow/md`, `lg`, `xl` and `2xl` tokens are deeper (35–60% navy), so menus, dialogs and tooltips lift off the dark page.
- **Table header:** new text style `custom/label-caps` (Geist Mono Medium, 11px, uppercase, 6% letter spacing) in muted text color. Code: `font-mono text-[11px] font-medium uppercase tracking-wider text-muted-foreground`. The sortable header button in Data Table doesn't use it yet.

## Not done yet
- Individual look at Input, Select, Switch, Dialog, Tooltip, Dropdown Menu, Sonner (toast) and Sidebar. They have the new colors, font, focus ring and shadows, but no styling pass of their own
- Data Table's sortable header button (make it match `custom/label-caps`)
- Sonner icon layer names (from the audit)
- Removing kit pages we don't need
- Cost Guardian components and the key screens
- Light mode
