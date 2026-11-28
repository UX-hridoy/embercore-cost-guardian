# Component Audit: auto layout, naming, variable links

_Run 2026-11-25 on the Figma file `Shadcn - Embercore`. It reads the main components on 20 pages (642 components)._

## Results
| Page | Components | Frames without auto layout | Generic layer names | Colors not linked to a variable | Text without a text style |
|---|---|---|---|---|---|
| Button | 110 | 0 | 0 | 7 → **fixed** | 0 |
| Badge | 20 | 0 | 0 | 0 | 0 |
| Card | 6 | 0 | 1 → **fixed** | 2 (Slot placeholder) | 1 (mixed style, fine) |
| Input | 25 | 0 | 0 | 0 | 0 |
| Select | 15 | 0 | 0 | 0 | 0 |
| Switch | 16 | 0 | 0 | 0 | 0 |
| Slider | 5 | 0 | 0 | 0 | 0 |
| Tabs | 5 | 0 | 0 | 0 | 0 |
| Dialog | 7 | 0 | 0 | 2 (Slot placeholder) | 0 |
| Sheet | 12 | 0 | 0 | 8 (Slot placeholder) | 0 |
| Tooltip | 4 | 0 | 0 | 0 | 0 |
| Sonner (toast) | 8 | 1 | 16 | 0 | 0 |
| Table | 151 | 0 | 0 | 0 | 0 |
| Data Table | 11 | 0 | 0 | 0 | 0 |
| Progress | 5 | 0 | 0 | 0 | 0 |
| Sidebar | 121 | 0 | 0 | 1 (Slot placeholder) | 0 |
| Alert | 2 | 0 | 0 | 0 | 0 |
| Dropdown Menu | 25 | 0 | 0 | 0 | 0 |
| Skeleton | 3 | 0 | 0 | 0 | 0 |
| **Chart** | 91 | **70** | **189** | 0 | **28** |

## What it means
- **18 of 20 pages are clean.** The kit's structure is sound.
- **Slot placeholders (13 fills):** the purple dashed "Slot" boxes are helpers that get swapped for real content. Their colors are unlinked on purpose. No fix needed.
- **Sonner (toast):** 16 layers named "Vector" are the drawn paths inside its status icons, and one icon frame has no auto layout. Low priority; to fix when the toast gets its styling pass (rename paths, or swap to library icons).
- **Chart:** the chart components are drawings made of vectors, lines and groups, so they score badly. In code, charts are drawn by a chart library from data, not built from these layers. **Decision: don't repair the kit's charts.** Design the few charts Cost Guardian needs (sparkline, usage line, budget bar) as our own clean components.

## Fixed in this pass
- Button: 7 invisible focus-state fills on Ghost and Link variants are now linked to the `transparent` variable.
- Card: the wrapper layer "Text" is now "Header Text".

## Limits of the audit
- It doesn't look inside nested instances (each is checked on its own page).
- It checks solid fills only, not strokes, effects or gradients.
- The other ~35 kit pages weren't checked; most will be removed.
