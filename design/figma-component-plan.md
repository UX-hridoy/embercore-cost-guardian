# Figma Component Plan: Cost Guardian (2026-11-25)

_Status: waiting for the owner's approval. Nothing is drawn yet._

Source of truth for the look: the canvas artboards [Dashboard](directions/Dashboard.dc.html) and [Review panel](directions/Review.dc.html).
Target: Figma file `Shadcn - Embercore`, page **Main Design ( Embercore)**, inside the empty **Dashboard** section (`28028:127253`).

## A. Reused from the existing shadcn kit (no new component)
| Piece on the screens | Kit component |
|---|---|
| Review & fix, Snapshot & stop, Snooze, Cancel, More, icon buttons | Button (primary, outline, ghost, icon) |
| Left navigation, account block | Sidebar |
| 24 hours / 7 days / This month | Toggle Group |
| Needs you / Watching / Done | Tabs |
| Findings table, cluster list, cost drivers, evidence table | Table (header and cell) |
| Type, confidence and status pills | Badge |
| Previous / next page | Pagination |
| Review panel shell (overlay, header, footer) | Sheet |
| Scrolling lists | Scroll Area |
| Project selector | Select |

## B. New Cost Guardian components (10)
| # | Component | Variants / properties | Used in |
|---|---|---|---|
| 1 | **Stat Card** | Tone: Neutral, Wasted · text: value, unit, caption, top-right note · slot for a meter | Overview (4 cards). Carries the pixel texture and soft gradient |
| 2 | **Tick Meter** | Tone: Brand, Wasted, Warning · fill 0–100% | Inside Stat Card |
| 3 | **Metric** | Tone: Neutral, Wasted · label, value, optional suffix | The three figures in both zone cards and the review panel |
| 4 | **Zone Header** | Tag: Now, Future · title, link | Top of each zone card |
| 5 | **GPU Bars** | State: Busy, Idle · count 1–4 | Cluster list |
| 6 | **Idle Timeline Chart** | (single) | Idle Watchdog card |
| 7 | **Spend Chart** | (single) | Spend Guardrails card |
| 8 | **Signal Sparkline** | (single; before and after halves) | Evidence table in the review panel |
| 9 | **Key Value Row** | label, text, optional amount | "What will change" list; zone card footers |
| 10 | **Step Row** | State: Pending, Active, Done, Failed · number, text, duration | "How Guardian will do it"; later the in-progress view |

Small, built once and reused: **Reversible Note** (mint dot plus text) and **Meta Line** (the mono owner / region line). These are compositions of text, not full components, unless the owner wants them as components.

Zone cards and the review panel themselves are **compositions** on the screens: Card or Sheet from the kit, filled with the components above.

## C. Tokens
No new raw colors were needed. Two colors the canvas used turned out to sit within one or two steps of existing Embercore primitives, so they now point at those:

| New token (collection `3. Mode`) | Points to | Replaces canvas value |
|---|---|---|
| `surface/sunken` (`VariableID:28035:23122`) | space/900 `#0B0D22` | `#0C0E22` stat card surface |
| `border/subtle` (`VariableID:28035:23123`) | space/750 `#1C2146` | `#20254F` stat card border, `#1C2146` row dividers |

Both are set for Dark and Light with the same value (the project is dark only).

## D. Build order
1. Stat Card, Tick Meter, Metric (show the owner before continuing)
2. Zone Header, GPU Bars, Key Value Row, Step Row
3. The two charts and the sparkline
4. Assemble Dashboard (1440 wide) from instances
5. Assemble Review panel
6. States in Figma: in progress, done with undo, snapshot failed, all clear

## Notes
- The old Cost Guardian components (`28019:20244`) and showcase (`28025:20429`) are no longer in the file; the owner cleared the page and added an `Archieve` page.
- Pixel texture source: [assets/pixel-texture.png](assets/pixel-texture.png).
- Rule carried over: tints use tokens with built-in transparency or layer opacity, never paint opacity on a variable-linked color.

## Build log
### Batch 1, built 2026-11-25 (waiting for the owner's review)
Frame `Cost Guardian / Components` (`28038:23128`) inside the Dashboard section.

| Component | Node | Variants and properties |
|---|---|---|
| Tick Meter | `28038:23322` | Tone: Brand, Wasted, Warning × Fill: 0 to 100 in steps of 5 (63 variants). The ticks are two dashed lines that scale with the width |
| Metric | `28038:23337` | Tone: Neutral, Wasted · Label, Value, Suffix, Show suffix |
| Stat Card | `28038:23380` | Tone: Neutral, Wasted · Value, Unit, Show unit, Caption, Note, Icon (swap) · the meter inside is exposed so its Tone and Fill can be changed |

New tokens (collection `3. Mode`): `data/primary` (indigo 400), `data/secondary` (indigo 300), `data/muted` (space 650), `data/track` (space 750).
New text styles: `custom/figure-lg` (Geist Regular 26/30, -3%), `custom/caption` (Geist Regular 13/18).

Known gaps:
- Padding, gaps and corner radius are raw numbers, not linked to the kit's spacing variables.
- The Tick Meter is not auto layout, on purpose: its two lines use Scale constraints so the fill stays a percentage at any width.
- Fill moves in steps of 5, so 82% is shown as 80%.
- The icon badge tint and the card's glow and gradient use raw white and indigo values with transparency, not tokens.
- Swapping the icon resets its stroke to the kit's 2px; the default is thinned to 1.25px.
- Because both variants share one set of text properties, the Wasted variant shows the neutral sample text until an instance is filled in.

### Batch 2, built 2026-11-25 (batch 1 approved by the owner)
| Component | Node | Variants and properties |
|---|---|---|
| Zone Header | `28039:23145` | Tag: Now, Future · Title, Link, Show link |
| GPU Bars | `28039:23198` | State: Busy, Idle × Count: 1 to 4 |
| Key Value Row | `28039:23211` | Layout: Row, Stacked · Label, Text, Amount, Show amount |
| Step Row | `28039:23232` | State: Pending, Active, Done, Failed · Number, Text, Status (Pending only), Show status |
| Signal Sparkline | `28039:23233` | Single |
| Idle Timeline Chart | `28039:23241` | Single · Marker label, Idle label, Start, End |
| Spend Chart | `28039:23256` | Single · Pace label |

New text styles: `custom/title-md` (Geist Regular 18/24, -2%), `custom/mono-sm` (Geist Mono Regular 13/20), `custom/axis` (Geist Mono Regular 10/14, +6%).

Known gaps:
- The three chart components are fixed sample drawings. They stretch with width but their bars are not data-driven; in code they are drawn from data.
- The Step Row states Active, Done and Failed are new (the canvas only showed Pending). Their look is a first proposal: a state word on the right, indigo for running, red for failed.
- GPU bar heights are fixed samples per variant.
- Spacing and radius are still raw numbers (same as batch 1).
- Hover and focus states are not designed for any of the ten; none of them is interactive on its own.

All ten components are built. Next: assemble the Dashboard from instances.

### Dashboard screen, assembled 2026-11-25 (waiting for the owner's review)
Frame `Cost Guardian / Dashboard` (`28044:23129`), 1440 × 1772, in the Dashboard section next to the components.

Made from instances:
- Kit: Button (37:931), Sidebar menu button and group label, Toggle, Tabs, Table Head and Table Cell (with nested Badge and Button).
- Cost Guardian: Stat Card ×4, Zone Header ×2, Metric ×6, Idle Timeline Chart, Spend Chart, GPU Bars ×4, Tick Meter ×4 (plus 4 inside the stat cards), Key Value Row ×6.

Plain auto layout frames with tokens (not components): the page shell, sidebar brand and account block, header status, the two zone card containers, the list rows inside them, the table wrapper and the pagination row.

Fixes made to components during assembly:
- Tick Meter, Signal Sparkline and Idle Timeline Chart: the tick lines sat half their height too high; corrected.
- Key Value Row and Step Row: the main text layer was not linked to the Text property; linked and renamed `Body Text`.

Differences from the canvas:
- Tab counts are written inline ("Needs you · 2") because the kit tab's count badge could not be set from here.
- The time range is three separate kit toggles, not one joined segment.
- The sidebar "Review findings" button has no "2" count.
- Meter fills are rounded to steps of 5 (82 → 80, 29 → 30, 77 → 75).
- The main panel's soft shadow is not applied.
- The idle GPU bar track is fainter than on the canvas (uses `money/wasted-subtle`).

Not built yet: the review panel screen, and the states (in progress, done with undo, failed, all clear).

### Review panel screen, assembled 2026-11-25 (waiting for the owner's review)
Frame `Cost Guardian / Review Panel` (`28050:23555`), 1440 × 1240, to the right of the dashboard. Panel: `28050:23817`, 560 wide.

- Behind: a locked copy of the dashboard frame plus a scrim (`base/background` at 72% layer opacity). The copy does not update when the dashboard frame changes.
- Panel from instances: Metric ×3, Signal Sparkline ×4, Key Value Row (Row) ×4, Step Row (Pending) ×3, kit Button ×4.
- Plain frames with tokens: the panel shell, section headings, the evidence table rows and the reversible note.
- The outer frame is not auto layout, on purpose: the panel floats over the page. The panel itself is auto layout.
- About 100px of empty space sits between the steps and the footer at this height; on a shorter screen the body scrolls.

Not built yet: in progress, done with undo, snapshot failed, all clear, and the budget version of the panel.

### State screens, built 2026-11-25 (waiting for the owner's review)
Row below the two key screens, each 1440 × 1240, copied from the review panel screen. These were designed directly in Figma; they were never on the canvas.

| Screen | Node | What it shows |
|---|---|---|
| Action In Progress | `28051:24022` | Steps: Done, Running, Waiting. Primary button in the kit's Loading state ("Stopping"), plus "Close panel" |
| Action Done | `28051:24840` | All steps Done. Metrics: total wasted (no longer ember), saving per day, undo window. Buttons: Done, Undo · 9:58, View in activity |
| Snapshot Failed | `28051:25663` | Step 1 Failed, others "Not started". Error box with the reason. Buttons: Retry snapshot, Close, Stop without snapshot. Footer dot is red with "Nothing was changed." |
| Undo Toast | `28051:26477` | Dashboard without the panel, toast bottom right (`28051:27235`): message, Undo button, tick meter countdown |

Known gaps:
- The dashboard behind the Undo Toast still shows the idle finding and old totals; the "after" dashboard (all clear) is not designed.
- "Stop without snapshot" has no confirmation step designed (agent rules require an explicit warning).
- The Undo Toast and the Error Detail box are plain frames, not components.
- Not designed: medium and low confidence, stale data, agent paused, loading, the budget version of the panel, the open "More" menu.

### Honest wording pass, 2026-11-26
Follows [../plan/agent-how-it-works.md](../plan/agent-how-it-works.md), section 10. Applied to the Review Panel and the four state screens.

- Footer note: "Reversible" became "Restartable. Files are kept; running programs are not. Undo is guaranteed for 10 minutes. After that, restart when H100s are available." Layer renamed `Restart Note`.
- New "Not kept" row in "What will change". "Saves" now reads "up to $214.88/day … if it stays idle".
- Metric "Saves per day $215.28" became "Saves up to, per day $214.88" (net of storage, same as the row below).
- New step 01 "Re-check that it is still idle"; steps are now 01 to 04 on every state screen.
- Review Panel screen is now 1300 tall (was 1240) so the extra rows fit. The state screens are still 1240.

Still to do:
- The dashboard itself still says "$215.28/day" without "up to".
- The canvas artboards (`directions/`) still show the old wording; Figma is now the source of truth.
- The new states from [../plan/edge-cases.md](../plan/edge-cases.md) (9 pieces of Figma work) are not designed.

### Edge case states, batch 1, built 2026-11-26 (waiting for the owner's review)
All made by copying the approved dashboard or review panel and changing content only. No new colors, type styles or card styles.

New variants on existing components:
| Component | New variant | Set node |
|---|---|---|
| Signal Sparkline | Trend: Dropped (the original), Steady (signal still active, second half in `data/primary`) | `28064:25844` |
| Idle Timeline Chart | State: Idle (the original), Busy (no idle band, a brighter "now" end) | `28064:25856` |
| Spend Chart | State: Over pace (the original), On track (bars under the pace line) | `28064:25899` |

New screens (third and fourth rows of the Dashboard section):
| Screen | Node | Edge cases covered |
|---|---|---|
| Review Panel · Medium confidence | `28065:25841` (1440 × 1340) | A2. Network row uses the Steady sparkline plus a warning icon and amber value; an amber "Check first" box replaces the evidence note |
| Findings · Watching | `28066:26315` (1440 × 720) | A3, A4, A5, A8, A17. Five blocked findings, each with an icon badge in a "Why" column and a "Guardian will" column |
| Dashboard · All clear | `28068:26508` (1440 × 1660) | D1, C2. Zero waste, budget on track, and an empty state in the findings table |

Also changed:
- Dashboard wording: "Saves up to, per day $214.88", "Restartable, snapshot first.", table "up to $214.88 / day". Same change on the dimmed dashboard copies behind every panel screen.

Known gaps:
- "Check first" box and the findings Empty State are plain frames, not components.
- The Watching screen is a different mock scenario from the main dashboard (5 watched, not 1).
- All clear keeps the $31.20/hour burn rate from the main dashboard; it does not match $14.80 a day. Mock numbers need one consistency pass.
- Still to design from the edge case map: low confidence panel, limited signals, stale data, scratch disk warning, re-check failed, stop failed, undo in progress, "Stop without snapshot" dialog, budget review panel, spend card states (no budget, over budget, linked saving), unused commitment, loading, error, paused, Guardrails settings, Activity log.

### Edge case states, batch 2 (action flow), built 2026-11-26 (waiting for the owner's review)
Third row of the Dashboard section, each 1440 × 1240, copied from existing state screens.

| Screen | Node | Edge case | What it shows |
|---|---|---|---|
| Re-check Failed | `28072:26807` | B1 | Step 01 in amber "Busy again", an amber "What changed" box, nothing else. Mint dot: "Nothing was changed." One primary button: Close |
| Stop Failed | `28072:27167` | B8 | Steps 01 and 02 Done, 03 Failed. Red error box. "Where things stand": still running, snapshot saved. Buttons: Retry stop, Close, Contact support |
| Undo In Progress | `28072:27538` | B9 | Three steps (held GPUs, start, confirm). "What comes back" list. Loading button "Restarting" |
| Stop Without Snapshot | `28072:27903` | B5 | Confirm dialog (`Confirm Dialog`, 460 wide) over the Snapshot Failed screen: Kept, Missing, Saves, then Cancel and a red confirm |

Decision changed while designing: B5 no longer asks the user to type the cluster name. Stopping keeps the disk attached, so the only real loss is the safety copy. The dialog says exactly that. The plan documents are updated.

Also changed: the Snapshot Failed footer now reads "Nothing was changed. Without a snapshot there is no safety copy of the disk." (it used to say "cannot be undone", which was not accurate).

Known gaps:
- The Confirm Dialog is a plain frame built with tokens, not the kit's Dialog component.
- The amber step in Re-check Failed is a local override on the Failed variant (text and color), not a Step Row variant. If it stays, add a "Cancelled" state to Step Row.
- Still to design: low confidence panel, limited signals, stale data, scratch disk warning, budget review panel, spend card states (no budget, over budget, linked saving), unused commitment, loading, error, paused, Guardrails settings, Activity log.

### Edge case states, batch 3 (budget), built 2026-11-26 (waiting for the owner's review)
| Screen | Node | Edge case | What it shows |
|---|---|---|---|
| Budget Review Panel | `28074:28644` (1440 × 1240) | C4, C12 | Drivers table (cluster, share meter, per hour, note; the idle cluster's meter is ember). Proposed rule as five rows. Four steps, starting with "Tell you when spend reaches $475". Buttons: Approve pause rule, Cancel, Raise budget |
| Budget Review Panel · No checkpoint | `28074:29067` (1440 × 1300) | C5 | Same, with "Resumes from: Unknown" and an amber "No save point found" box |
| Spend Card States (board) | `28075:29632` | C1, C6, C12 | Three Spend Guardrails cards side by side: no budget set, over budget with hard stop off, and "idle fix would help" |

New variant: Spend Chart `State=No budget` (no pace line, no forecast).

Also changed on every screen: "runs out at 2:40 AM" is now "runs out around 2:40 AM" (stat card note: "runs out ~2:40 AM").

Known gaps:
- In the budget panel the tick meters are swapped into the old sparkline slot at 72 px wide; in code this is one table component with a meter column.
- The red "Over by" amount is a local color override on a Metric instance. If it stays, Metric needs a "Danger" tone.
- The over-budget card still shows the forecast bars from the normal chart.
- Still to design: low confidence panel, limited signals, stale data, scratch disk warning, unused commitment, loading, error, paused, Guardrails settings, Activity log.

### Edge case states, batch 4 (dashboard states), built 2026-11-26 (waiting for the owner's review)
Fifth row of the Dashboard section (y 6612), copied from the dashboard.

| Screen | Node | Edge case | What it shows |
|---|---|---|---|
| Dashboard · Stale data | `28076:29817` | A12 | Amber header status "Data is 12 min old", an amber Page Banner with Refresh, and every action button (Review & fix, Review pause rule, table Review) in the kit's Disabled state |
| Dashboard · Paused | `28076:30527` | D4 | Grey header status "Guardian is paused" and an info Page Banner with Resume. Nothing else changes |
| Dashboard · Loading | `28076:31100` | D2 | Skeleton cards in the same positions and sizes as the real cards, so nothing jumps when data arrives |
| Dashboard · Load error | `28076:31719` | D3 | Red header status "Not connected", a centered error state with one button: Try again. No numbers shown |

New plain-frame patterns (candidates to become components when coded): `Page Banner` (warning, info), `Skeleton Card`, `Error State`, alongside the earlier `Empty State`, `Caution Detail` and `Confirm Dialog`.

Known gaps:
- The Paused screen was not screenshot-checked on its own; it uses the same banner as Stale data.
- Skeletons are static. The shimmer animation is a code detail.
- Still to design: low confidence panel, limited signals, scratch disk warning, unused commitment, Guardrails settings, Activity log.

### Component pass before the two full screens, built 2026-11-26 (waiting for the owner's review)
The owner asked for every reusable piece to be a component before Guardrails settings and the Activity log are designed. All live in `Cost Guardian / Components` (`28038:23128`), below the first ten.

Patterns promoted from plain frames to components:
| Component | Node | Variants and properties |
|---|---|---|
| Callout | `28080:30807` | Tone: Warning, Danger, Info · Label, Message |
| Page Banner | `28080:30840` | Tone: Warning, Info, Danger · Message, Show action · the button is exposed |
| State Message | `28080:30880` | Tone: Neutral, Danger · Title, Detail, Show action · the button is exposed |
| Confirm Dialog | `28080:30901` | Single · Title, Detail · rows and buttons are exposed |
| Undo Toast | `28080:30932` | Single · Title, Detail, Countdown · button and meter are exposed |
| Skeleton | `28080:30946` | Shape: Line, Block, Circle |
| Agent Status | `28080:30968` | Tone: Live, Stale, Paused, Offline · Label |

New variants on existing components: Step Row `State=Cancelled` (amber), Metric `Tone=Danger` (red).

New components for the two coming screens:
| Component | Node | Variants and properties |
|---|---|---|
| Setting Row | `28081:30899` | Control: Switch, Select, Input, None (kit controls inside, exposed) · Title, Description, Show description |
| Threshold Track | `28081:30905` | Single · Warn label, Pause label, Start, End · the Tick Meter inside is exposed |
| Activity Item | `28081:30955` | Actor: Guardian, Person, System · Time, Message, Meta, Amount, Show meta, Show amount, Show connector |

Color decision: the Info tone uses the brand indigo tokens (`brand/primary-subtle`, `brand/primary-border`, `data/secondary`), not the kit's cyan `status/info`, so no new hue enters the product.

Screens updated to use instances: 6 callouts, 2 banners, 2 state messages, 1 dialog, 1 toast, 48 skeleton shapes, 7 header statuses, plus the Cancelled step and the Danger metric.

Known gaps:
- Threshold Track marker positions are fixed at 80% and 95%; in code they follow the settings.
- Swapping an icon inside Page Banner or State Message resets its stroke color.
- The dimmed dashboard copies behind panels still use the old plain header status.
- Not yet components: the cluster list row and the driving-spend row inside the zone cards, and the evidence table row.

### Guardrails settings and Activity log, built 2026-11-27 (waiting for the owner's review)
Sixth row of the Dashboard section (y 8562). Both reuse the dashboard shell (sidebar, header) and the dashboard's card surface, border, glow and shadow.

| Screen | Node | Made from |
|---|---|---|
| Guardrails | `28084:30961` (1440 × 1245) | Metric ×3, Threshold Track, Callout (Info), Setting Row ×14, kit Button, Input, Select, Switch, Toggle |
| Activity | `28086:31163` (1440 × 1063) | Activity Item ×10, Metric ×3, Key Value Row ×3, kit Tabs and Button |

Guardrails layout: a full-width Budget card (current spend and the threshold track on the left, the four rules on the right), then "What Guardian may do" (three-way choice per action) beside "When something counts as idle", then Protected resources.

Activity layout: a timeline card grouped by day, newest first, beside a "This month" scorecard (saved, actions taken, undone, and a breakdown).

Setting Row gained two variants: `Control=Choice` (three kit Toggles, exposed) and `Control=Button` (one kit Button, exposed).

Rules shown in the design that the prototype must honor:
- "Delete idle storage" can only be "Suggest"; the other two options are disabled.
- Hard stop is off by default.

Known gaps:
- Cards on these two screens are plain frames that copy the zone card's style; there is no shared "Card" component of our own yet.
- The "unsaved changes" state of the Guardrails page, validation errors on the inputs, and the explanation shown when Hard stop is switched on are not designed.
- The Activity filters (tabs, date range) show only the default state; an empty result is not designed.
- Still to design from the edge case map: low confidence panel, limited signals, scratch disk warning, unused commitment.

### Edge case states, batch 5 (last review panel states), built 2026-11-27 (waiting for the owner's review)
Sixth row of the Dashboard section (y 8562), to the right of Guardrails and Activity. Copies of the review panel.

| Screen | Node | Edge case | What it shows |
|---|---|---|---|
| Review Panel · Low confidence | `28088:31375` | A3 | 1 of 5 signals. Three "Steady" sparklines show what is still busy. Indigo Callout "No action proposed". No change list, no steps. Buttons: Close, Mark as protected |
| Review Panel · Limited signals | `28088:31777` | A11 | Last activity reads "Unavailable · needs the helper". Amber Callout explains the cap at Medium |
| Review Panel · Scratch disk | `28088:32147` | B7 | "Not kept" row names the 340 GB; amber Callout under the list; footer note says undo does not bring that data back |
| Review Panel · Unused commitment | `28088:32544` | B13 | Reserved capacity. "Stopping saves $0.00". "What you can do" list of three rows. No steps, no stop button |

Every case marked **Design** in [../plan/edge-cases.md](../plan/edge-cases.md) now has a screen, except A7 (the "notebook holding memory" evidence row), which is not drawn.

Open before coding:
- One consistency pass over mock numbers across all screens (burn rate vs daily spend, watching counts, the reserved price).
- The dimmed dashboard copies behind panels are static and partly out of date.
- Spacing and corner radius are still raw numbers, not linked to the kit's variables.

### Foundations pass, 2026-11-27 (waiting for the owner's review)
**Spacing and radius.** 4,158 padding and gap values and 278 corners in our components and screens are now linked to the kit's variables (`spacing/*`, `border-radius/rounded-*`). Left as raw numbers on purpose: the tiny corner on Skeleton lines (4) and the documentation holders (12). Confirm Dialog is now `rounded-xl` (16, same as cards) and Undo Toast `rounded-lg` (10); both were 12, which the kit has no token for.

**New components.**
| Component | Node | Variants and properties |
|---|---|---|
| Resource Row | `28091:33270` | Visual: GPU bars, Meter · Tone: Default, Wasted (GPU bars only) · Title, Subtitle, Share, Cost · the visual is exposed |
| Evidence Row | `28091:33300` | State: Idle, Not idle, No trend · Signal, Now, Rule · the sparkline is exposed |

44 list rows and 30 evidence rows on the screens were replaced with instances. The dashboard was compared by screenshot before and after: no visual change.

Not made into a component: the card container. Figma components cannot hold free content without slots, so the card stays a recipe (fill `base/card` plus the soft radial glow, border, `rounded-xl`, effect `elevation/card`). In code it is one `Card` component.

**One consistent set of mock numbers.** The old $500 budget could not be reconciled with $31.20 an hour (it would last 16 hours). Everything is now derived from the hourly rates:

| Figure | Value | How it is derived |
|---|---|---|
| Burn rate | $31.20/hr | 8.97 + 15.92 + 4.76 + 1.55 |
| Monthly budget | $10,000 | Pace $333.33 a day |
| Spent (Mon 24 Nov, 08:04) | $8,240.00 (82%) | Sum of the four clusters below |
| training-cluster-2 | $3,049.17 (37%) | 339.9 h × $8.97 |
| prod-inference | $2,665.93 (32%) | 560.1 h × $4.76 (on all month) |
| finetune-llama-70b | $1,656.79 (20%) | 104.1 h × $15.92 (started Thursday) |
| eval-runner | $868.11 (11%) | 560.1 h × $1.55 |
| Left | $1,760.00 | 56.4 h at the burn rate, so "Wednesday afternoon" (about 4:30 PM) |
| Pause trigger (95%) | $9,500 | Reached about Wednesday 00:30 |
| Today so far | $251.68, 2.2× pace | 8.07 h × $31.20 |
| If the idle cluster is stopped | Runs out Thursday | $1,760 ÷ $22.23/hr = 79 h |
| Wasted so far | $214.20 | 23.88 h idle × $8.97 |

The All clear screen is a separate scenario with a $25,000 budget: $17,800.00 spent (71%), ends near $22,790, 0.9× pace.

Known gaps:
- The Spend Chart bars are still a sample drawing; they do not plot these exact daily amounts.
- The dimmed dashboard copies behind panels got the new amounts but keep the old share percentages and row order.
- The Watching screen (5 watched) is its own scenario; the main dashboard shows 1.
- "Saved this month $1,240.00" was not re-derived.

### Menus and small dialogs, built 2026-11-27 (waiting for the owner's review)
Board `Cost Guardian / Menus & Dialogs` (`28096:33673`, 2080 × 1009) below the Guardrails row. Each specimen has a caption and, for menus, the button that opens it.

| Specimen | Made from | Notes |
|---|---|---|
| Snooze menu | Kit DropdownMenu label, items, separator | Each option shows the exact time it ends |
| More menu | Kit DropdownMenu items with icons | "Stop without snapshot…" uses the kit's Error item state and opens the Confirm Dialog |
| Table row menu | Kit DropdownMenu items | Undo shows the time left |
| Notifications | Activity Item ×3, kit Button | Opens from the bell in the sidebar |
| Dismiss with a reason | Kit Radio item ×3, kit Button | Busy (mute 7 days), Protect it, Not now |
| Protect a resource | Kit Input, Checkbox ×4, Button | A resource that is already protected is checked and disabled |
| Raise budget | Kit Input, Key Value Row ×3, Button | Shows where the warn and pause points move, and that $14,000 lasts the month ($13,230 projected) |
| Turning on hard stop | Our Confirm Dialog component | Stops, Kept, Never |

Menu and dialog containers are plain frames using `base/popover`, `base/border`, kit radius and shadow variables. In code they are the kit's DropdownMenu, Popover and Dialog.

Known gaps:
- Shown as specimens on a board, not placed over a full screen.
- "Pick a time…" (date and time picker), the open Project selector and "Customize columns" are not designed; they use the kit's defaults.
- Hover and keyboard-focus states of menu items come from the kit and are not shown.

### How flows end, built 2026-11-27 (waiting for the owner's review)
Row at y 11171, each 1440 wide, copied from existing state screens.

| Screen | Node | What it shows |
|---|---|---|
| Undo Done | `28097:33873` | "training-cluster-2 is running again". Three steps Done. Note: programs were not restored |
| Undo Failed | `28097:34240` | Step 2 Failed, red Callout, "Costing now $0.00/hr". Buttons: Retry restart, Close, Contact support |
| Action Done · Undo expired | `28097:34601` | Undo window "Closed"; the Undo button becomes "Restart from snapshot" |
| Already Stopped | `28097:34961` | A teammate stopped it first. Step 01 amber "Not needed", indigo Callout says who and when |
| Action Done · Automatic | `28097:35302` | "Stopped automatically" at 03:12. Indigo Callout "Why nobody was asked" names the rule and who switched it on. Button: Change this rule |
| Pause Rule On | `28097:35667` | After approving the budget rule: "Triggers around Wed 00:30", steps waiting, "Turn off rule" |
| Job Paused By Rule | `28097:36069` | After the rule fired: what is still running, what happened, all steps Done. "Resume job" is disabled because resuming would trigger the rule again; primary is "Raise budget" |

Component fix found while checking: variants that had been added by copying (Step Row Cancelled, Metric Danger) had lost the links between their text layers and the component's text properties, so instances showed sample text. The links are restored and the two screens using them were re-checked.

Known gaps:
- These seven screens were checked together in one reduced screenshot, not each at full size.
- The dashboard after each ending (for example the finding moved to Done, or the paused job in the cluster list) is not drawn.

### Tab and page states, hover and tooltips, built 2026-11-27 (waiting for the owner's review)
Row at y 12531.

| Screen or board | Node | What it shows |
|---|---|---|
| Findings · Done | `28103:37114` | The Done tab: five outcomes with an icon badge each (Stopped, Automatic, Rule on, Muted, Resolved). Columns renamed "Outcome" and "Result" |
| Guardrails · Unsaved, with an error | `28103:37455` | Indigo Page Banner "2 unsaved changes. One needs fixing"; the "Warn me" input in the kit's Error state with "Must be below 95%."; Save disabled |
| Guardrails · Saved | `28103:37685` | New limit applied ($14,000, 59% used), forecast note updated, both buttons disabled, Toast bottom right |
| Activity · No results | `28103:38042` | People tab, Today: State Message with "Clear filters" |
| Interaction Details (board) | `28105:37892` | Spend chart tooltip; idle timeline tooltip; list row at rest, hover and keyboard focus; table row hover with the kit Tooltip for cut-off text |

Component change: Undo Toast is renamed **Toast** and has a new "Show countdown" property, so it also serves plain confirmations.

Rules these specimens set for code:
- Row hover: `base/muted` at 50%. Keyboard focus: the same fill plus a 2px inside ring in `base/ring`.
- Chart tooltip: popover surface, mono caps line for the time, one figure, one caption.
- Any text that is cut off shows its full text in the kit Tooltip.

Fixes made while checking:
- "Protect a resource" had turned into a primary button on the Guardrails screens; it is an outline button again. Cause not found.
- The scorecard rows on the Activity screens wrapped to two lines; their text was shortened.

Known gaps:
- The Saved screen and the final tooltip position were not screenshot-checked.
- The hover and focus looks are overrides on instances, not variants; they are rules for code.
- The kit Tooltip is the kit's bright indigo; it was not restyled.

### Stress test, first use and narrow width, built 2026-11-27 (waiting for the owner's review)
Row at y 13978.

| Screen | Node | What it shows |
|---|---|---|
| Stress test · long names, large amounts | `28108:38056` | 52-character cluster names, six-figure amounts, 336 GPUs, 8 clusters in a 4-row list, 1,217 findings |
| Dashboard · First use | `28109:38566` | Guardian switched on 30 minutes ago: a learning progress meter in place of the idle chart, "No budget yet", "No findings yet" |
| Dashboard · 1024 wide | `28110:38915` | Sidebar hidden behind its toggle, stat cards 2 × 2, zone cards stacked, table without Type and Confidence |

What the stress test broke, and the fix made in the component:
- Resource Row cost wrapped to two lines at "$1,015.92/hr". The Cost column is now 96 wide (was 84), one line, cut off with "…" as a last resort.
- Resource Row Title and Subtitle now fill the row and cut off with "…" on one line.
The main dashboard was re-checked by screenshot after both changes: columns still line up and nothing moved.

Rules for code that these screens set:
- Names: one line, cut off with "…", full text in a tooltip.
- Money: cents up to $99,999.99; whole dollars from $100,000 in stat cards.
- Lists inside zone cards show 4 rows and scroll; the scroll thumb is the kit's Scroll Area.
- Below 1280 px: the sidebar collapses behind its toggle, stat cards wrap to 2 × 2, zone cards stack, and the findings table drops Type and Confidence.
- First use: no idle findings before 2 hours of measurements; the dashboard says so and shows progress.

Known gaps:
- The 7 days and 24 hours views of the charts are not drawn; they use the same chart components with different data.
- "No GPUs running at all" is not drawn; it uses the State Message component.
- On the 1024 screen the two zone cards keep their 1440 heights, so the idle card has spare space at the bottom.
- Text contrast has not been measured against WCAG AA.

### Side panel visual redesign, 2026-11-28 (waiting for the owner's review)
The owner found the side panels text heavy and monochrome (circled: the plain meta line and the column of "Done / Running / Waiting" words). All 22 side panel screens were updated through their components.

| Change | How | Component |
|---|---|---|
| A mark at the top of every panel | 44px badge with an icon; color by moment: ember flame (waste), indigo wallet (budget), indigo spinner (in progress), mint check (done), red alert (failed), amber minus (cancelled), indigo arrow (undo), indigo shield (info) | New **Status Badge** `28123:16478` |
| Meta line became chips | "Owner maya@acme.ai · us-east · on-demand" is now three small chips with an avatar initial or icon | New **Meta Chip** `28123:16508` (Owner, Region, Capacity, Project, Date, GPU) |
| Metrics sit in a strip | The three figures are in one sunken card with the dashboard's pixel texture (at 28%) and dividers | Plain frame `Metric Strip` on each panel |
| Steps became a stepper | Each step has a round indicator joined by a line: number (waiting), spinner (running), mint check (done), red cross (failed), amber minus (cancelled). The state word stays on the right | **Step Row** rebuilt; new "Show connector" property |
| Change list got icons | Label above the text, a 32px icon tile on the left: power (stops), drive in mint (keeps), slashed circle in amber (not kept), coins (saves), lock (untouched), clock, restart | **Key Value Row** new `Layout=Icon` with `Icon` = Stop, Keep, Lose, Save, Lock, Time, Restart, Info |
| Evidence rows show a pass mark | A small mint check before each rule that is met | **Evidence Row** now has State: Idle, Not idle, Busy, No trend idle, No trend busy, Unavailable |

Color stays on the agreed rules: ember only for waste, mint for kept or done, amber for the single caution, red only for failure, indigo otherwise. No color is used without an icon or a word.

Side effects handled:
- Panels are taller (icon rows are two lines). Screens were resized to fit; the main review panel screen is now 1480 high.
- Metric labels that no longer fit were shortened: "Saves up to, per day" is "Max saving / day" inside panels; "Runs out around Wed 4:30 PM" is "Wed PM"; "Billing resumes at" is "Billing resumes".

Known gaps:
- Checked by screenshot: review panel, in progress, done, snapshot failed, budget panel. The other 17 panels were updated by the same script but not viewed one by one.
- `Metric Strip` is a plain frame, not a component.
- The dashboard zone cards still use the plain meta line and plain metrics, on purpose (the owner asked to keep the dashboard as it is).
- The Confirm Dialog and the dialogs on the menus board still use the compact Key Value Row without icons.

### Metric strip texture and icon weight, 2026-11-28 (waiting for the owner's review)
**Metric strip.** The owner found the dots flat and harsh and pointed at the stat cards as the target. The flat tiled image fill is gone. Each of the 22 strips now holds a copy of the stat card's own `Pixel Texture` layer (the dot image used as a mask over a glow), so the dots are soft and fade out. The glow is indigo, strongest at the right edge and fading to nothing on the left, so the ember "wasted" figure sits on a clean background.
- The glow gradient uses the raw indigo value (#7C86FF with transparency), the same way the stat card glow uses raw white. Figma cannot link gradient stops to variables in this file's setup; in code it is one CSS gradient built from the `data/primary` token.

**Icon weight.** Every icon is now 1.5 stroke weight.
- At the source: all 1,466 stroked icons on the kit's Icons page changed from 2 to 1.5.
- Local overrides on our screens and components (132 at 1.25, 516 at 1.33) were set to 1.5 as well.
- Rule for code: lucide icons with `strokeWidth={1.5}` everywhere.

Known gaps:
- The kit's own components (for example Button) carry a 1.33 override on their nested 16px icons. Instances on our page are corrected, but a new instance dragged from the kit will show 1.33 until that override is cleared in the kit component itself.
- Checked by screenshot on the main review panel only.

### Visual audit applied to the other screens, 2026-11-28 (waiting for the owner's review)
The owner asked for the audit improvements on every screen, including the dashboard, using my judgement.

| Where | Change | Why |
|---|---|---|
| Dashboard zone cards (all dashboard-type screens) | Meta line became Meta Chips; new chip kind `Time` | Same language as the side panels; three facts are easier to pick out than one dotted line |
| Findings table | Confidence is a tick meter plus a word (new **Confidence** component `28128:17496`, Signals 5 to 1) | "High · 5/5" was text standing in for a quantity |
| Findings table | "Needs you" is a filled indigo badge; Done has a check, Watching an eye; Type badges have an icon (gauge for Idle, wallet for Budget) | Every badge was the same outline pill, so nothing drew the eye to the two rows that need action |
| Guardrails (3 screens) | A 32px icon tile in each card header | Four cards of similar rows needed a quick way to tell them apart |
| Activity (2 screens) | Scorecard: soft dot texture at the top, a four-week savings trend under "Saved" (W1 $180, W2 $310, W3 $290, W4 $460 = $1,240), icon rows for the breakdown | The scorecard was three bare figures |
| Confirm Dialog component, Raise budget dialog | Rows use the icon layout | Consistent with the panels |
| Interaction board | The kit's bright indigo tooltip replaced by a dark popover tooltip | It was the only saturated surface in the product |
| Every panel screen | The dimmed dashboard behind the panel is a fresh copy of the current dashboard | The old copies showed outdated wording and numbers |

Left alone on purpose:
- Overview stat cards, the two charts, the cluster and spend lists, and the zone metrics. These carry the dashboard's character and already work.
- The dashboard metric label "Saves up to, per day" (it fits there).

Fixes made while checking:
- The new confidence cells had no row divider; they now copy the stroke of the neighbouring cells.
- The hard stop dialog lost its own row text when the Confirm Dialog component changed; restored.

Known gaps:
- Checked by screenshot: dashboard, review panel screen, Guardrails, Activity, the menus board. Other dashboard-type screens (stale, paused, stress, 1024, all clear, first use, Watching, Done) got the same changes by script and were not viewed.
- The confidence cell is a plain frame holding our component, because the kit's table cell cannot host a custom component.
- The weekly trend is a small hand-built bar group, not a component.
- The dark tooltip is a plain frame; in code the kit Tooltip is restyled once.

### Column alignment fix, 2026-11-28
The owner spotted that the GPUS and USE headers in the zone card lists sat 12px to the right of the bars and percentages under them.
- Cause: during the stress test I widened the Cost column inside the Resource Row component from 84 to 96, but the list headers above the rows are separate frames and kept the old 84.
- Fix: the last header column is 96 on all 63 list headers. A script then compared every header with the first row beneath it: all column positions and widths match.
- Rule for code: the list header and its rows must share one column definition (one grid template), so this cannot drift.

### Side panel separation, 2026-11-28 (waiting for the owner's review)
The owner noticed the side panel almost blended into the dimmed page behind it.
- Cause: the panel used `surface/sunken` (11, 13, 34), our darkest surface, which is nearly the page background (7, 8, 24) once the scrim is on top.
- Changes on all 22 panel screens:
  - Panel surface is now `base/card` (16, 19, 44) with the same soft radial glow as the dashboard cards.
  - The panel floats 12px inside the window, with `rounded-xl` corners and a full `base/border` outline (it was flush to the edge with a left border only).
  - Scrim is 80% (was 72%) with the kit's `backdrop-blur/sm`.
- Inside the panel, the metric strip, icon tiles and step indicators keep `surface/sunken`, so they now read as recessed wells on a lighter surface.
- Eight panel screens were made 20 to 40px taller so content still fits.

Rule for code: the sheet is an elevated surface (`card`), inset 12px, radius `xl`, shadow `elevation/overlay`; the overlay is `background` at 80% with a small backdrop blur.

Fix made while checking: the new border first rendered white, because the variable-linked paint was created with a white fallback color. It was recreated with the token's real color and still links to `base/border`.

Known gaps:
- Checked by screenshot on the Snapshot Failed screen only.
- The backdrop blur is set but barely visible in exports at this strength.

### Toast separation, 2026-11-28 (waiting for the owner's review)
The owner noticed the toast blended into the dashboard card beneath it. A toast has no scrim, so it must separate on its own.
- Surface moved one step lighter: `base/secondary` (28, 33, 70), with the card glow. Cards beneath are `base/card` (16, 19, 44).
- Border is `brand/primary-border` (indigo), so the edge reads against any card.
- A 32px mint check tile on the left says "this worked" before the text is read.
- Width 440 (was 400) so the text fits beside the tile; the countdown meter now fills the width.
- Both toasts in use (Undo Toast screen, Guardrails · Saved) are re-anchored 24px from the bottom right.

Surface ladder, now consistent, darkest to lightest: page `background` → wells `surface/sunken` → cards and side panel `card` → menus, dialogs, tooltips `popover` → toast `secondary`.

Fix made while checking: the Undo button on the Undo Toast screen carried a local override to the filled primary style; it is the outline button again, as in the component.

### File organization, 2026-11-28 (waiting for the owner's review)
The single "Dashboard" section is replaced by one section per flow, following the owner's reference files. Node IDs of screens and components did not change; only names, positions and parent sections did.

Page **Main Design ( Embercore)** now holds seven sections. The component library sits on the left; the six flow sections are stacked to its right, top to bottom:

| Section | Rows, in reading order |
|---|---|
| `00 · Components — Cost Guardian library` | The component frame |
| `01 · Dashboard — the key screen and its states` | 1 Key screen · 2 Page states (First use → Loading → All clear → Stale data → Paused → Load error) · 3 Findings table tabs (Watching, Done) · 4 Spend Guardrails card states · 5 Limits (Stress test, 1024 wide) |
| `02 · Idle Watchdog — review, stop, undo` | 1 Happy path (Review panel → In progress → Done → Undo toast → Undo in progress → Undo done) · 2 Later endings (Undo expired, Automatic) · 3 Other kinds of finding (Medium, Low, Limited signals, Scratch disk, Unused commitment) · 4 When it goes wrong (Re-check failed, Already stopped, Snapshot failed, Stop without snapshot, Stop failed, Undo failed) |
| `03 · Spend Guardrails — the budget pause rule` | Budget review panel → No checkpoint → Pause rule on → Job paused by rule |
| `04 · Guardrails settings` | Guardrails → Unsaved, with an error → Saved |
| `05 · Activity log` | Activity → No results |
| `06 · Menus, dialogs and interaction details` | Menus and dialogs board, Interaction details board |

Conventions:
- Screens are named `section.number · title`, for example `02.3 · Action done`. The number is the reading order inside the section.
- Each row has a large label and a one-line note saying how the row is ordered.
- Rows read left to right in the order a user would meet the screens; failure rows follow the order in which the steps can fail.

Housekeeping: one stray Metric instance left loose on the page from an earlier build was removed. The old empty "Dashboard" section was removed.

Note for anyone using earlier entries in this log: the "Cost Guardian / …" frame names and the "row at y …" positions are out of date. Use the node IDs.

### Row dividers, 2026-11-28
The owner asked for a subtle divider between the icon rows in the Activity scorecard. It was an inconsistency: the same rows in the side panels already had one.
- A script checked all 24 lists of icon rows. Three had no dividers: the scorecard on both Activity screens and the Raise budget dialog. Each now has a 1px `border/subtle` line above every row except the first, the same as the side panels.
- Rule for code: the divider belongs to the list (a line between items), not to each row, so a list can never be without it.

### Contrast check (WCAG 2.1 AA), 2026-11-28 (waiting for the owner's review)
Method: a script read every visible text layer in sections 01 to 06, resolved its color token and the solid surface behind it, and computed the contrast ratio. Text under 24px needs 4.5:1; 24px and over needs 3:1.

**Text: 3,258 layers measured, 0 failures.**
Not measured, on purpose: text in the dimmed dashboard behind a side panel (inert while the panel is open) and text in disabled controls (exempt under WCAG).

| Text token | on page | on well | on card | on popover | on toast |
|---|---|---|---|---|---|
| `base/foreground` #F2F3FF | 18.0 | 17.4 | 16.5 | 15.4 | 14.1 |
| `base/muted-foreground` #9AA1D0 | 7.9 | 7.7 | 7.3 | 6.8 | 6.2 |
| `data/secondary` #A5ACFF | 9.4 | 9.1 | 8.6 | 8.0 | 7.3 |
| `money/wasted` #FF8A3D | 8.5 | 8.2 | 7.8 | 7.2 | 6.6 |
| `status/success` #34E0A1 | 11.7 | 11.3 | 10.7 | 10.0 | 9.1 |
| `status/warning` #FFB020 | 10.9 | 10.5 | 10.0 | 9.3 | 8.5 |
| `status/danger` #FF5C7A | 6.7 | 6.5 | 6.1 | 5.7 | 5.2 |

Tightest passing text: white on the primary button gradient, 4.91 at the indigo end and 4.56 at the violet end. It passes, with almost no margin. Do not lighten that gradient.

**Non-text marks (need 3:1 when they carry meaning): two failures found and fixed.**

| Mark | Before | After | Fix |
|---|---|---|---|
| Chart bars for past days, idle timeline "work" bars, weekly trend bars (`data/muted`) | 1.48 on card | 3.03 | New primitive `embercore colors/space/500` #555DA3; `data/muted` now points to it (was space/650) |
| Input and select borders (`base/input`, dark mode) | 1.77 on card | 3.03 | `base/input` dark now points to space/500 (was colors/input-dark) |
| Sparkline "before" bars and forecast outlines | 1.77 | 3.03 | 14 strokes in our chart components re-pointed from `base/input` to `data/muted` |

Side effect handled: the empty ticks in the Confidence meter used `data/muted` and would have become bright; they now use `data/track`, so filled and empty ticks stay clearly different.

Marks that are below 3:1 and are acceptable, because they are decoration or the meaning is carried by something else:
- Card borders and row dividers (`base/border` 1.48, `border/subtle` 1.18): separation only; cards also differ by fill.
- Empty part of tick meters and skeletons (`data/track` 1.18): the filled part and the number carry the value.
- The faint track behind idle GPU bars: the ember dot and the word "idle" carry the meaning.

Passes: focus ring (`base/ring` 5.8 on card), filled chart marks (`data/primary` 5.8), all status colors.

Not a contrast failure, but worth knowing:
- 10px text is used for chart axis labels and the number inside a waiting step; 8px for the initial inside an owner chip. Contrast is fine (7.3), size is small. A floor of 11px for anything a user must read is a sensible rule for code; the 8px initial repeats the email beside it.
- Gradients and the dot texture were not included in the automatic measurement; they sit behind text only in the metric strip, where the glow is at most 22% white over the well and the figures are the brightest text color.
- Hover, focus and pressed states of kit controls were not measured.

### Borders softened again, 2026-11-28 (owner feedback on the contrast pass)
The owner found the borders on the project selector, the banners and their buttons too harsh after the contrast pass, and asked that for this kind of element the look comes first.

Changes:
- `base/input` (dark) is back to its original softer value (`colors/input-dark`, #343B78). Outline buttons, toggles, inputs and selects have their quiet border again.
- Page Banner and Callout (all three tones): the fill is now a tint that fades from the left edge (20% and 16% of the tone color, down to about 2%), and the border is a 1px line that fades along its length from 42% to 10%. No hard colored outline.
- These gradients use the raw tone color with transparency, because a gradient stop cannot be linked to a variable here. In code each is one CSS gradient built from the tone token.

Contrast position after this change (replaces the "input borders" row in the contrast entry above):
- Kept: chart bars at 3:1 (`data/muted` → space/500). These carry data.
- Reverted on purpose: input and select borders are 1.77:1 again. A field is still identifiable by its darker fill, its label and its value, but this is below the 3:1 that WCAG 1.4.11 asks for a control boundary. Recorded as a conscious design exception by the owner.
- Decorative borders (cards, banners, callouts, dividers) are judged by eye, not by ratio.

Also fixed: five small outline buttons had flipped to the filled primary style (the action in three banners, and "Protect a resource" on two Guardrails screens). They are outline again. The same thing happened before to one of these; the cause is still not known, so the handoff should include a check for it.

Root cause of the hard borders found on the way: a variable-linked color with a paint opacity (for example "warning at 40%") loses that opacity inside instances and renders at full strength. Gradient strokes do not have this problem.

### Text tooltip back to the brand color, 2026-11-28 (owner decision)
In the visual audit I replaced the kit's indigo Tooltip with a dark popover-style tooltip. The owner prefers the brand-colored one for this kind of tooltip. The dark frame on the Interaction details board is removed and the kit Tooltip instance is back.

Rule for code, two tooltip kinds:
- **Text tooltip** (the full text of something cut off, a button hint): the kit Tooltip, brand indigo, unchanged.
- **Chart tooltip** (date, figure, caption when pointing at a bar): the dark popover surface, as on the Interaction details board.

### Banner action and "Protect a resource" are primary buttons, 2026-11-28 (owner decision)
The owner wants these calls to action filled, not outline.
- Page Banner component: the action button is the primary (filled) variant in all three tones. Banners in use: Refresh (Stale data), Resume (Paused), Show me (Guardrails unsaved).
- "Protect a resource" is primary on all three Guardrails screens.

This also explains the earlier "buttons flipped to filled" notes in this log: those were most likely the owner's own edits in Figma, which I then reverted by mistake. The handoff check for it is no longer needed.

Consequence to keep in mind: the Guardrails page now has two filled buttons when there is something to save (Save changes at the top, Protect a resource at the bottom). They are far apart and do different jobs.

### Header border softened, 2026-11-28 (owner feedback)
The line under the page header looked too strong against the dark page. It used `base/border` (#2A3063, 1.6:1 on the page background). It now uses `border/subtle` (#1C2146, 1.3:1), on all 39 headers including the dimmed copies behind panels. The small vertical divider beside the page title uses the same token.

Rule for code: structural lines on the page background (header rule, title divider) use `border/subtle`. `base/border` is for the outline of raised surfaces such as cards, the side panel and dialogs.

### Dev annotations, sample, 2026-11-28 (waiting for the owner's review)
The owner asked for engineering notes on the design. A sample was written and then read back through the Figma connector the sub-agent engineers will use.

What was annotated (19 notes):
- Components: Tick Meter `28038:23322`, Step Row `28039:23232`, Resource Row `28091:33270`.
- Screen `02.1 · Review panel` (`28050:23555`): the panel, Status Badge, Metric Strip, Evidence Table, Impact List, Steps, the primary button, and the Restart Note.

Categories in this file: Development `17831:0`, Interaction `17831:1`, Accessibility `17831:2`, Content `17831:3`.

**What the connector passes on (tested with get_design_context):**
| Where the note is | Reaches the engineer? |
|---|---|
| Annotation on a layer in a screen | **Yes**, as an attribute on that element, for example `data-content-annotations="…"`. The category is in the attribute name |
| Annotation on a component set | **No** |
| Component description | **Yes**, under "Component descriptions" |

Rule that follows:
- **Screens:** use Dev Mode annotations on the exact layer.
- **Components:** write the notes into the component **description**, in short labelled lines (CODE, BEHAVIOR, ACCESSIBILITY, CONTENT). The same text may also sit as annotations on the set for people reading in Dev Mode. The three sample components have both.

Writing rules used in the sample:
- One to three lines per note. Say what the design cannot show: behavior, data source, the rule behind a choice.
- Do not repeat sizes, colors or tokens; Dev Mode shows those.
- Point to the plan document for reasoning, and to another screen by its number (for example "see 02.14").
- Name API functions and props in code style.

### Dev annotations, complete, 2026-11-28 (waiting for the owner's review)
Follows the sample and its rules (see the previous annotation entry).

**Components (for the Design System Engineer).** All 25 components in section 00 have their engineering notes in the component description, in labelled lines: CODE (props and what is data-driven), BEHAVIOR, RULE, CONTENT, VISUAL, ACCESSIBILITY. The description is what the Figma connector passes on. Tick Meter, Step Row and Resource Row also carry the same notes as Dev Mode annotations.

**Screens (for the Feature Engineer).** 79 Dev Mode annotations across all 43 screens and boards:
| Category | Notes | What they say |
|---|---|---|
| Development | 32 | Which mock scenario, which `src/api/` function, which data field drives the state, what must be enforced in the API layer too |
| Interaction | 27 | How you arrive, what each main action does, which screen comes next (by number), what is disabled and why |
| Accessibility | 10 | Landmarks and headings, roles, focus start, what is decoration |
| Content | 10 | Wording rules: "up to", "around", never "reversible", number and name formats |

Where they sit: one to four notes on each screen's top frame, plus notes on specific layers of the two key screens (01.1 Dashboard: stat cards, both charts, findings table, time range; 02.1 Review panel: panel, badge, metric strip, evidence table, change list, steps, primary button, restart note).

How an engineer reads them: select the screen or layer in Dev Mode; or, through the connector, they arrive as attributes on the element (for example `data-development-annotations`).

Known gaps:
- Verified through the connector on one layer and one component only; the rest use the same mechanism.
- Notes describe intended behavior. They do not replace `plan/agent-behavior.md`, `plan/data-contract.md` and `plan/edge-cases.md`, which stay the source of truth. If a rule changes, both must change.
- An unexpected frame named "Frame 1" sits in one of the sections. I did not create it and did not touch it.

### Tabs hug their labels, 2026-11-28 (owner decision, from the Storybook review)
The kit drew tabs as four equal 98px segments. In the built component the owner saw "Needs you · 2" sitting tighter than the others and asked for hugging tabs.
- Code: each tab hugs its label with 12px on each side; the list hugs its tabs (`src/components/ui/tabs.tsx`).
- Figma: all 35 Tabs instances on the screens (findings filter, Activity filter, and the dimmed copies) now have each trigger and the list set to Hug. Widths are 98, 112, 102, 83; the findings filter is 403 wide (was 400). The toolbar spacer absorbs the difference.
- The kit's own Tabs component was not changed; only the instances on our screens.

### Badge height 24px, 2026-11-28 (owner decision, from the Storybook review)
The kit Badge was 20px (12/16 text, 2px above and below). The owner found it too tight. It is now 24px: the same text with 4px above and below; side padding unchanged at 10px.
- Figma: the kit's own Badge component (`26:169`) was edited, all ten variants, because badges on our screens sit inside table cells where padding cannot be overridden. Top and bottom padding are linked to `spacing/1`. All 357 badge instances on the screens are 24px; none is crowded by its parent. This is the first deliberate edit to a kit component.
- Code: `src/components/ui/badge.tsx` (`py-0.75`, which is 3px plus the 1px border).

### 24-hour times, 2026-11-29
The owner chose the 24-hour clock everywhere (decision 67). Five text layers used 12-hour times and were changed, keeping their text styles: the Stat Card component's sample note "runs out 2:40 AM" became "runs out 02:40" (one text property shared by two variants); "Thu 9 AM" on 03.4 became "Thu 09:00"; the forecast callout "Runs out around Wednesday 4:30 PM…" on 04.1 and 04.2 became "Wednesday 16:30". A search of the page finds no 12-hour times left. Phrases such as "Wednesday afternoon" are not times and were kept.

### Sample figures aligned with the data, 2026-11-29
The owner approved correcting Figma's sample numbers so the screens and the working data tell one story. Text and component properties only; no layout changed. Each figure was read from the data layer (`src/api/`), not worked out by hand.

| Where | Before | After | Why |
|---|---|---|---|
| Findings row in every dashboard copy (29 places) and 01.9 | "Pause rule set at 95%" · Rule by Sam · Rule on · $9,500 trigger · Asks before pausing | "Budget raised to $10,000" · By Sam · Resolved · $8,000 limit · No action needed | A pause rule already set contradicted Monday's open pause-rule proposal on 03.1 |
| 01.9 | Page 1 of 3 | Page 1 of 2 | 14 rows at 10 per page |
| 01.6 | Paused by Sam at 09:14 | 07:14 | 09:14 is after the demo clock (08:04) |
| 01.8 staging-inference, at stake | $28.56 | $18.60 | 2 × A100 at $1.55 for 6 hours |
| 01.10 over budget, Driving spend | Monday's four rows and shares | finetune-llama-70b $3,429.19 34% (started 15 Nov) · training-cluster-2 $3,049.17 30% · prod-inference $2,665.93 27% · eval-runner $868.11 9%; meters 35/30/25/10 | The rows must add up to that card's $10,012.40, largest first |
| 02.14 wasted so far | $214.35 | $215.25 | Idle until it woke at 08:11 |
| 02.15 wasted in total | $214.20 | $214.66 | Stopped by Priya at 08:07 |
| 02.18 wasted so far | $214.50 | $214.79 | The stop timed out at 08:07:58, still billing |
| 05.1 timeline | Hero proposed Mon 07:40; Maya muted eval-runner Sun; Sam set a pause rule Sun 16:02; snapshot 08:12, billing 08:15, undo until 08:25 | Proposed Sun 10:10 ($17.94 wasted, idle 2 h); Maya muted sweep-runner-1 Mon 07:40; the pause-rule row removed; forecast meta uses Sunday's spend ($7,962); snapshot 08:13 (took 1 min 54 s), billing 08:14, undo until 08:24 | Matches the data's story and the approval at 08:11:30 |
| 05.1 This month | 14 actions · 12 approved, 2 automatic; stopped 12; paused 2 | 6 actions · 4 approved, 2 automatic; stopped 6; paused 0 | Counts derived from the 14 Done findings plus the hero |

04.1 was kept as drawn: the data now includes staging-inference as a protected machine that is stopped, so it costs nothing and Monday's figures are unchanged.

### Dashboard cleanup after the first build, 2026-11-29
- Resource rows in every dashboard copy (62): finetune-llama-70b use 92% → 94%; eval-runner 58% → 6% (the data and its own "Low GPU use" finding). eval-runner's GPU bar still draws tall: the bar sits inside a GPU Bars instance inside a Resource Row instance, Figma will not resize it there, and the component has no low-use busy variant. It is a sample drawing; code draws it from data.
- "Saved this month · 14 actions" → "5 actions" in all 28 captions (counts derived from the Done findings, decision 68).
- Owner decisions (decision 70): the time-range toggles are hidden in all 31 Overview headers (93 toggles; "View report" kept), and the Saved card's tick meter is hidden in all 30 copies, with the card held at the row's 168px height.
- Owner decision 71: the Spend Guardrails card's sentence "At the current $31.20 an hour, November's $10,000 is gone four days early." and note "Guardian asks before pausing." became the 01.10 "idle fix" wording ("…Stopping the idle cluster moves this to Thursday." / "Idle fix moves this to Thu.") in all 28 Monday dashboards (01.1, 01.5, 01.6 and the copies behind the panels).

### Review panel alignment after the first build, 2026-11-29
- Edge case B15 (decision 74): a "Notifies · Maya (maya@acme.ai), when the stop is done" row (Key Value Row, Icon layout, Info icon) added after "Untouched" in 02.1, 02.2, 02.9, 02.11 and 02.12; "Notified … when the stop was done" in 02.3, 02.7 and 02.8. The panel bodies are 63px longer and scroll, as the built panel does.
- 02.8: total wasted $214.20 → $18.66 (idle from 01:10 to the automatic stop), "undo window closed at 03:25" → 03:24 (the data's 03:24:51).
- 02.10: headline "Low GPU use, but it looks busy" → "…but the network is busy", the same as the findings table.
- Still to align in the data (card 5d): 02.13's "reserved until Mar 2027" and its queued sweep-runner-2, and 02.1's "The last API call came from maya@acme.ai" (new contract fields `reservedUntil`, `lastActivityKind`, `lastActivityBy`).

### Failure and budget panels after the 5d build, 2026-11-29
- 02.14 subtitle → "It became busy 40 seconds ago. Nothing was changed." and 02.15 subtitle → "Already stopped by Priya 4 minutes ago.", the edge-case plan's exact messages (B1, B2; decision 75).
- 03.1, 03.2 and 03.3: "Notifies · Priya (priya@acme.ai), when the job is paused" after Untouched; 03.4: "Notified … when the job was paused" (B15, decision 75).

### Activity alignment after the 5e build, 2026-11-29
- 05.2 could not be reached as drawn (People · Today is never empty: Maya's 07:40 dismissal). Its active tab is now System, the title "No activity from the system today", the line "Snapshots, restarts and billing changes will be listed here."
- 05.2's This month card corrected to the data before the hero is stopped: 5 actions · 3 approved, 2 automatic; stopped 5; paused 0 (05.1 shows 6 / 4 / 2 / 6 / 0 after the stop).

### 01.12 zone cards fixed at the source, 2026-11-29
The Quality Gate's comparison of 01.12 (1024 wide) failed because both zone cards had fixed heights of 933px with empty space at the bottom. Both now hug their content, and the Spend Guardrails card body uses fixed 20px gaps instead of space-between (the same spacing the build uses at 1440). Idle Watchdog is 913px and Spend Guardrails 911px, within the accepted 1px of the build (912 and 910). The visual test passes at 7.05% (limit 8%); all 21 compared frames pass.
