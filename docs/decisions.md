# Technical decisions

Short records of what we chose and why. Newest at the bottom. Each one is a paragraph, so a new developer can read the whole file in a few minutes.

---

## 1. Next.js (App Router) with TypeScript in strict mode

**Decision.** The app is a Next.js project using the App Router, written in TypeScript with `strict` turned on, plus `noUncheckedIndexedAccess`.
**Why.** Next.js gives routing, bundling and a production build with no setup of our own, and it is what a real backend would later sit behind. Strict TypeScript catches missing values and wrong data shapes while typing, before anything runs. The extra flag makes the compiler treat "the third item of this list" as possibly missing, which is exactly the kind of bug a dashboard of lists and tables produces.

## 2. Tailwind CSS driven by design tokens

**Decision.** Styling is Tailwind CSS. Colors, spacing, radius, type and shadows come from CSS variables in `src/styles/tokens.css`, which mirror the Figma variables by name.
**Why.** A component writes `bg-card`, never `#10132C`. Changing a token in one file changes the whole product, the same way editing a Figma variable does. It also keeps the door open for a light mode: fill in a second set of values, change no component.

## 3. shadcn/ui for standard controls, installed one by one

**Decision.** Standard controls (button, table, tabs, select, dialog and so on) come from shadcn/ui, added with its CLI only when a screen needs them. They live in `src/components/ui/`.
**Why.** shadcn copies the component's source into our project instead of hiding it in a package. We own the code, can match Figma exactly, and carry no unused components. Accessibility behavior (focus traps, arrow keys, screen-reader roles) comes from the well-tested library underneath.

## 4. Two component folders: `ui` and `guardian`

**Decision.** `src/components/ui/` holds the shadcn kit. `src/components/guardian/` holds the 25 components we designed for Cost Guardian. Each custom component has its own folder with the component, its Storybook story and its test side by side.
**Why.** Anyone can tell at a glance what is standard and what is ours. Keeping a component's story and test beside it means they are found, read and updated together.

## 5. One API layer, validated with Zod

**Decision.** Every piece of data enters the app through functions in `src/api/`. Each response is parsed with a Zod schema that matches `plan/data-contract.md`. For now those functions return mock data.
**Why.** There is exactly one place to change when a real backend arrives, and one place where bad data is stopped. Screens never learn whether the data was mocked. Agent safety rules (no action on stale data, no action on a protected resource) are enforced here as well as in the buttons, because a disabled button is not a security control.

## 6. Storybook as the component workshop

**Decision.** Every shared component has Storybook stories covering each variant and state.
**Why.** Storybook shows one component at a time, outside any page: the code equivalent of a Figma component page. It is where a built component is compared with its design, and where the owner reviews work without running the whole app.

## 7. Three kinds of test, each for a different question

**Decision.** Vitest with Testing Library for components and logic ("does this piece behave?"), Playwright for end-to-end flows ("can a user complete the task?"), and screenshot comparison against Figma ("does it look right?").
**Why.** No single kind of test answers all three questions. Unit tests are fast and precise; end-to-end tests catch what happens between pieces; visual comparison protects the pixel-level fidelity the owner asked for.

## 8. Quality checks are commands, not habits

**Decision.** `npm run typecheck`, `npm run lint`, `npm run format:check` and `npm run test` must all pass before work is called done. ESLint and Prettier settings are part of the repository.
**Why.** Standards that depend on memory drift. Standards that are commands can be run by any developer or agent, and later by an automatic check on every change.

## 9. Icons: lucide, stroke 1.5, through one wrapper

**Decision.** Icons come from `lucide-react` and are rendered through one shared wrapper that sets `strokeWidth={1.5}`.
**Why.** The owner set 1.5 as the product's icon weight. One wrapper means it cannot be forgotten on any single icon.

## 10. Storybook needs its own Tailwind plugin

**Decision.** `.storybook/main.ts` adds `@tailwindcss/vite`. The app itself uses `@tailwindcss/turbopack` (set in `next.config.ts`). Both are pinned to the same version as `tailwindcss`.
**Why.** The app is built with Turbopack and Storybook with Vite, and each build tool needs its own Tailwind plugin. Without the Vite one, stories render with no utility classes: unstyled text and missing shapes. The story tests still passed in that state, because they check for errors and accessibility, not appearance. That is the reason every component is also compared with Figma by screenshot.

## 11. Story tests run in a real browser and fail on accessibility violations

**Decision.** `npm run test:stories` opens every Storybook story in headless Chromium through Vitest. The accessibility add-on is set to `error`, so a violation fails the run. `npm run check` includes it.
**Why.** Every variant of every component gets a basic test for free the moment its story exists, and an accessibility problem cannot reach a screen unnoticed.

## 12. No usage tracking

**Decision.** Telemetry is switched off for Next.js (`NEXT_TELEMETRY_DISABLED=1` in the scripts) and for Storybook (`core.disableTelemetry`).
**Why.** Both tools send anonymous usage data by default. A project should not send data anywhere its owner has not chosen.

## 13. Type check runs `next typegen` first

**Decision.** `npm run typecheck` is `next typegen && tsc --noEmit`.
**Why.** Next.js 16 generates helper types such as `LayoutProps` from the routes. Without generating them first, a fresh checkout fails the type check on a type that does not exist yet.

## 14. Tokens live in three small files

**Decision.** `src/styles/tokens.css` holds the values, `theme.css` maps them to Tailwind utilities, and `typography.css` defines the text styles. Each value carries its Figma variable name in a comment.
**Why.** Values, mapping and text styles change for different reasons and at different times. Keeping them apart means a designer changing a color opens one short file of plain values and nothing else.

## 15. Tailwind's built-in palette is switched off

**Decision.** `theme.css` starts with `--color-*: initial`, which removes Tailwind's default colors (`red-500`, `blue-200` and so on).
**Why.** "Semantic tokens only" stops being a rule people must remember and becomes something the tool enforces: a color that is not an Embercore token does not exist, so it cannot be used by accident.

## 16. Tinted colors are derived, not repeated

**Decision.** Subtle fills and soft borders (`status-success-subtle`, `primary-border` and the rest) are written as `color-mix(in srgb, <base> N%, transparent)`, using the transparency set in Figma.
**Why.** Each tone is defined once. Changing `status-warning` updates its fill and its border with it, exactly as the Figma variables behave. Mixing in sRGB gives the same result as Figma's opacity, which was verified value by value.

## 17. Sizes are in rem

**Decision.** Font sizes, line heights and radius are written in rem, with the pixel value in a comment.
**Why.** 1rem is the reader's browser font size, 16px by default. A person who has set a larger default for readability gets proportionally larger text. At the default the result is pixel-identical to Figma.

## 18. shadcn is configured by hand and never runs `init`

**Decision.** `components.json` was written by hand. Components are added with `npx shadcn@latest add <name>`. After each add, the generated file is reviewed and adjusted to the Figma spec before it is used.
**Why.** `shadcn init` rewrites the global stylesheet with its own default tokens, which would replace ours. The `add` command only writes the component file and installs what it needs. Reviewing each file matters: the first one (Button) arrived importing a helper from an npm package the CLI had added on its own. We already have that helper in `src/lib/utils.ts`, so the package was removed.

## 19. A kit component is adjusted to Figma, not accepted as generated

**Decision.** Each kit component keeps shadcn's structure and accessibility behavior, while its variants, sizes and states are rewritten to match the Figma kit exactly. Variants or sizes that do not exist in Figma are removed.
**Why.** The stock Button has a flat primary color, a 6px radius and eight sizes. Ours has a gradient with a glow and an inner rim, a 10px radius and four sizes. A component with options nobody designed invites screens nobody designed.

## 20. Link text uses `link`, not `primary`

**Decision.** A `link` color token (indigo/400, `#7C86FF`) colors text links and the Button's link variant. It is not a Figma variable.
**Why.** The Figma kit colors link text with `base/primary`, which is 3.7:1 on the page background and fails the AA requirement for text. The story accessibility test caught it. No screen uses this variant yet, which is why the Figma contrast pass did not. The Figma kit should be updated to match.

## 21. Icons go through one wrapper

**Decision.** `src/components/ui/icon.tsx` is the only way an icon is drawn. It sets `strokeWidth={1.5}` with `vector-effect: non-scaling-stroke`, defaults to 16px, and hides the icon from screen readers unless a `label` is given.
**Why.** The stroke weight cannot be forgotten on a single icon, and the accessible default is the safe one: an icon beside text is decoration, and an icon standing alone must be given a name. The `vector-effect` line was added with kit batch 2: the icon library draws on a 24px grid and scales down, so a 1.5 stroke came out 1px at 16px and 0.9px on the 14px checkbox tick, thinner than Figma's 1.5. With it the line is 1.5px on screen at every icon size.

## 22. A bordered component has 1px less padding than Figma shows

**Decision.** When a Figma component has a 1px stroke, its padding in code is the Figma padding minus 1px on each bordered side. Example: a badge with 10px side padding in Figma is `px-2.25` (9px) plus a 1px border.
**Why.** Figma draws a stroke inside the shape, so it takes no extra room. CSS puts a border outside the padding, so it adds 2px to the width. Without the correction every bordered component is 2px wider than its design. The Design System Engineer found this building Badge and spotted that Button's outline variant had the same fault; it was measured and fixed (all variants are now the same width for the same label).

## 23. Toggle has 10px side padding everywhere

**Decision.** A `Toggle` has 10px side padding at both sizes (9px plus the 1px border), alone or inside a `ToggleGroup`.
**Why.** Figma disagrees with itself: the kit component says 6px (size sm) and 8px (default), while all 132 toggles on the screens override it to 10px. The first build followed the kit for a single toggle and the screens for a group. In review the owner found the single toggle's label too close to its edge and chose 10px for both, matching the screens. The kit's `lg` size is not built because nothing uses it.

## 24. Test and Storybook setup for pop-up components

**Decision.** Storybook puts the font variables on `<html>`, as the app's layout does. Unit tests get do-nothing stand-ins for `ResizeObserver`, `scrollIntoView` and pointer capture from `vitest.setup.ts`.
**Why.** Tooltips, menus and dialogs render at the end of `<body>`, outside any wrapper around a story, so variables set on a wrapper never reach them and they fall back to the system font. And the simulated browser used by unit tests lacks `ResizeObserver`, which these components use to measure themselves. Both were found with Tooltip and would have recurred with every pop-up component.

## 25. Rules for using Tabs and Toggle Group on screens

**Decision.** Every `TabsTrigger` has a matching `TabsContent`: when tabs filter a table, the table sits inside the `TabsContent`. A single-choice `ToggleGroup` that must always keep one option chosen ignores an empty value in its change handler.
**Why.** A tab tells screen readers which panel it controls; with no panel that pointer leads nowhere. And the underlying library lets a second click on the chosen option clear it, which is wrong for the time range, where one period is always selected.

## 26. Badge is 24px high, not the kit's 20px

**Decision.** A badge is 24px: 12/16 text with 4px above and below (written as 3px plus the 1px border). The Figma kit's Badge component was changed to match.
**Why.** At 20px the semibold text nearly filled the pill, and it looked cramped beside 26px chips and 32px small buttons. The findings table has 52px rows, so the density that shadcn's default is tuned for is not needed. 24 sits on the 4px grid.

## 27. Which form controls carry their own label

**Decision.** `Checkbox` and `RadioGroupItem` take `label` and `description` props and draw the whole row. `Input`, `Select` and `Switch` are bare boxes; the screen places a `Label` and links any help or error text with `aria-describedby`. A new `Label` component exists for that.
**Why.** This follows the screens. A checkbox or radio is always drawn as a row with its text, and the row has details (8px or 12px gap, a 1px nudge, the label dimming when disabled) that should exist once. Inputs, selects and switches sit inside a Setting Row or under a dialog heading, which already own the title and the help line; a label built into the control would duplicate them.

## 28. Select's button leaves the Tab order while its list is open

**Decision.** `Select` tracks whether it is open and gives its trigger `tabIndex={-1}` for that time.
**Why.** While the list is open the library hides the rest of the page from screen readers, and the trigger is part of that hidden page yet still a Tab stop. The accessibility test rightly fails on a focusable control inside a hidden region. Taking it out of the Tab order fixes the cause, so no test rule had to be switched off. Focus still returns to the trigger when the list closes.

## 29. Checkbox has its own 4px corner token

**Decision.** `--radius-checkbox` (4px) in `theme.css`, used only by the checkbox box.
**Why.** Figma gives the box a plain 4px corner that is not linked to a variable, and the radius scale goes from 2 to 6. A named token keeps the value out of the component without bending the scale for one case.

## 30. An input's error message is red

**Decision.** The message under an invalid input uses `text-destructive`; a normal help line stays `text-muted-foreground`. The value the person typed stays in the main text color. Screen `04.2` in Figma was updated to match.
**Why.** The first design had only a 1px red outline, with the message in the same grey as a help line, which is easy to miss. Red text (6.3:1 on a card, so it passes AA) makes the error noticeable, and the wording still carries the meaning for anyone who cannot see the color. The owner chose this in review of kit batch 2. `Input` stays a bare box, so the Setting Row and dialogs apply this class to the message they place.

## 31. The class merger knows our token names

**Decision.** `cn` in `src/lib/utils.ts` is told which of our own names are text styles (`text-title-md` and the rest), shadows (`shadow-overlay`, `shadow-card`, the glows), inner shadows and corner sizes. Tests in `utils.test.ts` hold this in place. When a text style, shadow or radius token is added, add its name there too.
**Why.** `cn` removes a class when a later one conflicts with it. Tailwind uses the `text-` prefix for both size and color, and the merger guessed that our unknown names were colors, so `text-title-md text-foreground` silently lost the title style. The dialog title rendered at 16px instead of 18px until it was measured. Nothing fails loudly when this happens, which is why it is fixed at the source instead of worked around in each component.

## 32. Open and close motion is written in our own CSS

**Decision.** Four animations live in `theme.css`: `fade-in` (150ms), `fade-out` (100ms), `sheet-in` (200ms) and `sheet-out` (150ms, a 16px slide with a fade). Dialog, the dimmed layer, Dropdown Menu, Popover and Select fade; Sheet slides. Every use adds `motion-reduce:animate-none`. Toasts use the motion built into the toast library, which also respects reduced motion.
**Why.** The generated shadcn code expects an animation package (`tw-animate-css`) for about a dozen class names. We need two effects, so four keyframes of our own are smaller, readable in one place and one dependency fewer. Leaving is faster than arriving so the page feels responsive when something is dismissed.

## 33. Dialog, Sheet and menus follow the screens, not the kit

**Decision.** A dialog is 460px wide with 16px corners on the `popover` fill and has no corner close button: it closes with Cancel, Escape or a click on the dimmed page. A sheet is 560px wide, floats 12px inside the window, and has a 32px outline close button. `Sheet` is built on `Dialog`, so both share one behavior and one dimmed layer (the page color at 80% with an 8px blur). Menus and popovers open 6px from their trigger. Their triggers leave the Tab order while open, as in decision 28.
**Why.** The kit's versions are the stock shadcn look (425px, 10px corners, a bare X, a black dimmed layer); every one of our screens overrides it. None of the five designed dialogs shows an X, and each has an explicit Cancel, so adding one would be a second way to do the same thing. A side panel is a dialog in every way but its shape, so sharing the code means focus handling is written and tested once.

## 34. Toast defaults

**Decision.** `Toaster` shows one toast at a time for about 5 seconds, bottom right, 24px from the edges, 440px wide, on the `secondary` fill with the indigo `primary-border` outline and the soft top glow (`overlay-surface-glow`, also used by the sheet). The toast library's own styling is switched off and replaced with token classes. App code imports `toast` from `@/components/ui/sonner`, never from the library.
**Why.** These values come from the Figma Toast and its notes, including the indigo outline chosen earlier so the toast separates from the page. They can only be set on the `Toaster`, so they belong to the kit. Importing `toast` through our file keeps the library replaceable in one place.

## 35. The browser is told the product is dark

**Decision.** `globals.css` sets `color-scheme: dark` and `scrollbar-color` (an `input`-colored thumb on a see-through track) on the root.
**Why.** Our colors only style what we draw. The parts the browser draws itself (scrollbars, the text cursor, date pickers, autofill) follow `color-scheme`, and without it they stay light: the owner spotted a white scrollbar in the side panel. Setting it once at the root fixes every scrolling area, present and future. The Scroll Area component (batch 3b) is for places that need a designed scrollbar; this is the safe default everywhere else.

## 36. A table column's width is set once, on its heading

**Decision.** `Table` uses fixed layout, and each column's width is given on its `TableHead` only. Body cells follow. One column may be left without a width to take the spare room ("Finding"); the table then gets a minimum width so a narrow container scrolls sideways inside the table's frame instead of squeezing that column. Screens build the header and the rows from one list of columns.
**Why.** In Figma, headers and rows were sized separately and once drifted 12px apart. With one source for the width, that cannot happen in code. Sideways scrolling stays inside the table so the page itself never scrolls horizontally.

## 37. A table row is not a button

**Decision.** `TableRow` has no click behavior. The row's hover fill is decoration. What opens the side panel is a real control inside the row: the "Review" button or the "…" menu in the Action cell, as designed.
**Why.** A clickable `<tr>` works for a mouse and for nobody else: it is not reachable with Tab and is not announced as something that can be pressed. Every designed row already has a real button, so wiring the panel to it costs nothing and works for everyone.

## 38. Sidebar is hand-written and small

**Decision.** `sidebar.tsx` is about 200 lines written for our design: a fixed 256px navigation with a header, quick actions, labelled groups, link items and a footer. It was not installed with the shadcn CLI. The current page is marked with `aria-current="page"` and its look (accent fill, medium weight) is styled from that attribute. No collapsed or overlay state exists yet.
**Why.** The generated sidebar is about 700 lines with a provider, a cookie, a keyboard shortcut, a mobile drawer and collapse-to-icons, and installing it would have overwritten six components from earlier batches. Our screens use perhaps a tenth of it; code that nothing uses still has to be read, tested and kept working. Styling the active item from `aria-current` means the look and what a screen reader hears cannot fall out of step. Open point: the 1024px screen hides the sidebar behind a "Toggle sidebar" button, and no screen draws what the toggle opens; that is decided when the app shell is built.

## 39. Scroll Area is for designed scrollbars only

**Decision.** `ScrollArea` draws a 6px rounded `input` thumb inside a 10px bar, on a see-through track, visible whenever content overflows. Given a `label`, it becomes a named region and a Tab stop only while it actually overflows. Everything else, including the side panel body, uses native scrolling with the global tint from decision 35.
**Why.** No screen draws a scrollbar, so these sizes are a proposal chosen to match the native one. A scrolling box with nothing focusable inside cannot be scrolled from the keyboard unless the box itself can take focus; making that automatic removes a mistake every screen could otherwise make.

## 40. Guardian components: one folder each, props named for meaning

**Decision.** Each custom component has its own folder in `src/components/guardian/` holding the component, its stories and its test. There are no index files; import the file directly. Props describe meaning, not looks: `tone="wasted"`, `kind="region"`, never a color name. Variants are closed lists, so a misspelt tone fails the type check.
**Why.** A folder keeps three related files together as the library grows to 25. Meaning-based props let the look of "wasted" change in one place without touching any screen, the same idea as semantic tokens.

## 41. Tick Meter draws every tick on one grid

**Decision.** The empty meter and the filled part are the same repeating pattern (3px ticks, 2px gaps, the `bg-ticks` utility), with the fill laid on top and cut at the exact percentage. It is a `meter` to assistive technology, with a required `label` and a spoken value such as "82% of budget used".
**Why.** Figma draws the two parts as separate dashed lines, so the empty line restarts where the fill ends and leaves a sliver or a doubled tick at most values. One grid keeps ticks evenly spaced at any value and any width; it matches Figma exactly at the designed steps that land on a tick edge and differs by 1 to 2px at the join elsewhere. `meter` is the right role for a reading on a scale; `progressbar` (as an older Figma note said) is for a task moving toward completion.

## 42. Confidence is five ticks and a word, read as a count

**Decision.** `Confidence` always draws five ticks, takes the level word ("High", "Medium", "Low") as given, and gives screen readers plain text: "High, 5 of 5 signals". It has no meter role.
**Why.** The agent always weighs the same five signals. The word is not derived from the count, because the level can be capped (Medium when a signal cannot be read). Some screen readers announce a meter as a percentage, and confidence must never be presented as one.

## 43. Display components take finished text

**Decision.** `Metric` and the other display pieces receive strings that are already formatted (`value="$8,240.00"`). They never format money, percentages or durations. One formatting module in the data layer (Phase 4) will own that.
**Why.** If every component formatted its own numbers, the same amount could appear as "$8,240" in one place and "$8,240.00" in another. One formatter means one set of rules, tested once.

## 44. Loading and live-status behavior

**Decision.** `Skeleton` stays invisible for its first 200ms, then shows a soft highlight sweeping every 1.6s; under reduced motion it appears without the sweep. It is hidden from screen readers; the region that is loading announces itself. `AgentStatus` is a polite live region, so its label must change only on a state change or a coarse step (each minute), never every second.
**Why.** A load that finishes quickly should not flash grey shapes. The delay is done in CSS, so the component needs no timer. A live region reads every change aloud; a label ticking each second would make a screen reader talk constantly.

## 45. Small data pictures: named when alone, hidden when the text beside them says it

**Decision.** `GpuBars` and `SignalSparkline` take an optional `label`. With one, the drawing is a single image with that name ("3 of 3 GPUs idle"). Without one, it is hidden from screen readers. `TickMeter` follows the same rule since Guardian batch 3: with a `label` it is a meter, without one it is hidden (a Resource Row prints the same share beside it).
**Why.** A picture of numbers needs words for someone who cannot see it. But in a Resource Row or Evidence Row the same fact is written right beside the drawing, and a required label would make a screen reader say it twice. This is the same rule the `Icon` wrapper follows. The caller supplies the words, because the component knows percentages, not model names or time ranges.

## 46. Sparkline is ticks drawn from data, about 18 readings wide

**Decision.** `SignalSparkline` draws one upright tick per reading (2px wide, 2px apart), as Figma does, from a list of numbers. The maths lives in `sparkline-geometry.ts` with its own tests. A missing reading leaves a gap; equal readings draw level ticks; an empty list draws nothing. `max` fixes the top of the scale (pass 100 for percentages). Whether the signal "dropped" is passed in, not worked out here.
**Why.** Keeping the maths in a plain function means it can be tested with numbers alone. At the designed 72px there is room for 18 ticks, so the data layer (Phase 4) must supply about 18 readings per signal; more would merge into a block. Whether a drop counts as idle is the agent's rule and belongs with the data, not in a drawing.

## 47. Lists are real lists, with small wrappers

**Decision.** `Steps` (an `ol`) wraps `StepRow` (`li`); `KeyValueList` (a `dl`) wraps `KeyValueRow`. The running step carries `aria-current="step"` and is styled from it. The connector under the last step and the divider above the first row are removed by position, not by a prop. Each step state has a word for screen readers ("Done", "Failed", "Not started"), added silently when the visible note says something else ("Cancelled, Busy again").
**Why.** A screen reader announces "list, 4 items" and the current step only if the HTML says so. Deciding the first and last by position removes a prop that every screen would otherwise have to remember to set.

## 48. Callout: fading fill and outline from one tone token

**Decision.** Three utilities build the Callout look: `fade-from-<color>` names the tone, `fade-fill` draws the fill and `fade-outline` draws the 1px ring that fades to the right. A Callout has no icon; its caps label names the tone in words. Only the danger tone is an alert (`role="alert"`).
**Why.** Figma writes these gradient stops as raw colors because a stop cannot be linked to a variable there. Mixing each stop from the tone token keeps the tone defined once. A CSS border cannot be a gradient and follow rounded corners, so the ring is a masked layer. Danger callouts appear after a failed action and must be announced; warning and info are part of the page and are read in order.

## 49. Card is the surface only, with two surfaces

**Decision.** `Card` draws fill, glow, outline, 16px corners and the card shadow, and clips its content. It has no padding. `surface="card"` is the raised card; `surface="sunken"` is the darker well a Stat Card sits in (`surface-sunken` fill, `border-subtle` outline, its own glow and the dot texture).
**Why.** Every card shares the corners, shadow and clipping, so they are written once; the two surfaces are the two recipes Figma actually uses. Padding differs from card to card, so it belongs to what is inside. Known difference from Figma: the card shadow includes a faint light line at the top edge, which Figma hides under the border and the browser shows just below it. It is kept, as on Dialog, Sheet and Toast, pending the owner's eye.

## 50. Setting Row draws its own control

**Decision.** `SettingRow` takes `control="switch" | "select" | "input" | "choice" | "button" | "none"` with that control's values and handlers, and renders the kit control itself. It generates the ids and connects the title (label), the description and the error (`aria-describedby`, `aria-invalid`, red message). Description and error are both shown when there is an error. The line under the last row of a group is removed by position.
**Why.** The alternative, passing the control in as a child, leaves the wiring to each screen, and it cannot reach a Select's button two levels down. Drawing the control makes a wrongly labelled field impossible and fixes the designed sizes (180px fields, small toggles) once. The row holds no values of its own, so any form logic can sit above it.

## 51. Resource and Evidence lists are tables to a screen reader

**Decision.** `ResourceList` and `EvidenceList` use table roles on plain elements (`table`, `row`, `columnheader`, `rowheader`, `cell`), each with a header component. Header and rows use one exported column template (`resourceColumns`, `evidenceColumns`). A row that opens something takes a real button or link as its `control`; the row stretches that control's click area over itself and shows the focus look from board 06.2. A scrolling wrapper around such a list must not be given a `label`.
**Why.** These are grids of figures under headings, so a screen reader should read "Use, 4%", which only table semantics give. One column template is decision 36 applied to these lists. Stretching a real control keeps the whole row clickable for a mouse while staying reachable by keyboard (decision 37). A named region between the table and its rows would break the table for assistive technology.

## 52. Threshold Track is one meter placed from numbers

**Decision.** Marker positions come from `spent`, `budget` and the optional `warn` and `pause` thresholds, clamped to the track, with the maths in `threshold-geometry.ts`. When two markers are close, the right label stays on its line and the left label slides left to keep 8px between them; equal thresholds draw one line with both labels. The caller passes one sentence (`valueText`) that states the facts; the visible labels are hidden from screen readers.
**Why.** Figma draws fixed positions at 80% and 95%; real settings can be anything, including equal, at the ends, missing, or over budget. The close-label rule is ours, because no screen draws that case. One spoken sentence is clearer than a meter plus four loose labels.

## 53. Cut-off text has one component

**Decision.** `TruncatedText` shows text on one line with an ellipsis and, only when it is actually cut off, becomes a Tab stop that shows the full text in the kit Tooltip. Rows use it for names, values and amounts.
**Why.** Board 06.2 sets this rule for every row, and three components in this batch needed it. `MetaChip` has an earlier private copy of the same logic and should move to this component when it is next touched.

## 54. Activity Item

**Decision.** `ActivityList` is an ordered list of `ActivityItem`s. The time is a `time` element with a machine-readable `dateTime`; the visible text arrives formatted. The actor (Guardian, system or a person) is named for screen readers. The connector under the last entry of a day is hidden by position.
**Why.** Who did something is shown only by an icon or initials, which a screen reader cannot convey. The component's note in Figma says the last entry has no connector, while screen 05.1 draws one on every entry; a line that leads to nothing reads as a mistake, so the note was followed. This is one of the few places the note wins over the screen.

## 55. Dialogs and sheets return focus to whatever opened them

**Decision.** `DialogContent` and `SheetContent` share a small hook, `useReturnFocus`, that remembers the element that had focus when the surface opened and focuses it again on close, if it is still on the page. A caller that handles close focus itself (by calling `preventDefault()`) is left alone.
**Why.** The library returns focus only to its own trigger button. Our main flow opens the review panel from a table row's button by setting `open` from outside, with no trigger; on close, focus fell to the top of the page and a keyboard user lost their place in the table. Found while building Confirm Dialog and fixed in the kit so every dialog and the sheet get it. Since the review panel build, `SheetContent` also takes `initialFocus="close"`, which starts focus on the panel's close button (screen 02.1's rule: a reflex Enter must never run the primary action), and still returns focus on close.

## 56. Confirm Dialog

**Decision.** `ConfirmDialog` is built from props (title, description, rows, labels, handlers), not children. It is an `alertdialog`. Focus starts on Cancel. The confirming button is the destructive variant and says the action in words. While `loading`, Escape, a click outside and Cancel do nothing. It draws a line above its first row, as Figma does.
**Why.** With props, a confirmation without Cancel or with a vague "OK" cannot be built. Focus on the safe choice means a reflex Enter cancels. Blocking dismissal while the action runs prevents closing the dialog without knowing whether it went through. Only the destructive version is designed; a neutral one needs a design first.

## 57. Toast

**Decision.** App code calls `showToast({ title, detail, undo? })` from `guardian/toast`; it never imports the toast library. A toast with an undo window shows a countdown that reads the real clock against the deadline each second, and closes itself when the window ends. Hovering does not pause it. Screen readers hear one fixed sentence about the undo window; the ticking text and the meter are hidden. Undo runs once. There is one tone (success, polite); no error toast exists.
**Why.** A typed helper means an off-design toast cannot be built. The undo window is real time on the server, so a countdown that paused on hover would show time that is not there; reading the clock also keeps it right if the browser throttles timers in a background tab. A sentence that changed every second would make a screen reader talk constantly. A toast must never be the only place something important is said. `showToast` takes an optional `now()` so the countdown can follow the data layer's clock (decision 64) instead of the browser's; it still reads the clock against the deadline every second.

## 58. Page Banner and State Message

**Decision.** `PageBanner` takes a tone, a required icon, a message, an optional primary action and `announce` (`polite`, `assertive`, `off`), which defaults from the tone: danger interrupts, the others are polite; `off` is for a banner that is on the page from the start. Its fill is `fade-fill-strong`, a quarter stronger than the Callout's. `StateMessage` takes a tone, a title as a real heading with a `level`, a line of detail and an optional action, always primary.
**Why.** `announce` names the intent; the component turns it into the right role, so a screen cannot make static content an alert by accident. The banner's icon is required because it pictures the specific situation (a clock, a pause), and a default would make a wrong one easy. The State Message action follows the screen (primary), where the component drew an outline button.

## 59. Metric Strip is one list in a plain well

**Decision.** `MetricStrip` is a `Card` with the new `surface="well"` (sunken fill, soft outline, no glow, no shadow) holding one description list; each figure is a `Metric` rendered with `as="div"` as an entry in it. When figures do not fit, the last ones wrap to a second row. It is used on the review panels; the dashboard zone cards hold bare Metrics.
**Why.** Three one-entry lists are announced as three lists; one list of three is what the eye sees. A well sits inside a panel, so it has no shadow, unlike the Stat Card's sunken surface. Both changes to earlier components (`Card` surface, `Metric` `as`) were requested by the engineer and made in review.

## 60. Charts are inline SVG drawn from data, with no chart library

**Decision.** `IdleTimelineChart` and `SpendChart` draw an inline SVG from typed points. All scales, positions and hover regions come from pure functions (`idle-timeline-geometry.ts`, `spend-chart-geometry.ts`) with their own tests. The SVG uses the measured pixel width, strokes keep their width at any size, and labels are HTML laid over it so text stays its designed size. Recorded spend is solid; the forecast is a dashed outline under the word "Forecast". A missing reading leaves a gap. The charts draw only what the screens draw: the budget pace line, not separate warn and pause lines (those appear as text in the card).
**Why.** Two specific charts with a specific look are smaller and easier to match to Figma by hand than through a library, and add no dependency. Keeping the maths separate means the edge cases (no data, one point, equal values, over budget, a forecast that runs past the month) are tested with plain numbers. A forecast drawn like recorded data would present a guess as a fact.

## 61. Charts are readable without sight, and by keyboard

**Decision.** A shared `ChartFrame` gives each chart a required `label` and `summary` (`role="img"` with `aria-label` and `aria-describedby`), a visually hidden table of every point, and keyboard exploration: the chart is one Tab stop, Left and Right move one point, Home and End jump to the ends, Escape hides the tooltip. A polite live region speaks one sentence for the focused point, only after a key press.
**Why.** A chart is a picture of numbers. The summary says what it shows; the table gives every value; the keyboard gives the same hover detail a mouse gets. One sentence per key press informs without talking constantly. Building this once in `ChartFrame` means both charts, and any later one, behave the same.

## 62. Chart Tooltip is dark and stays inside the chart

**Decision.** `ChartTooltip` uses the `popover` surface, not the kit's indigo `Tooltip`. `placeTooltip` puts it to the right of the point, or to the left when there is no room, or over it when neither fits, and always keeps it inside the chart. Its vertical position follows that rule, not the exact offsets on board 06.2 (which put one tooltip above the chart's top edge).
**Why.** Text tooltips use brand indigo and chart tooltips are dark: an owner decision. A tooltip that leaves the chart can be clipped by the card around it, so the rule wins over the specimen's position.

## 63. What the data layer must add for the charts

**Decision.** Phase 4 extends `plan/data-contract.md` with: daily spend amounts plus the period's start date and length; how forecast days are worked out (the current burn rate times 24 hours, labelled "around"); an `idleSince` time on an idle finding, separate from `detectedAt`; and one combined reading per time step for a cluster, with its cost.
**Why.** Found while building the charts. The contract has only a month-to-date total, and its `detectedAt` is when the agent noticed (19:10), not when the job ended (08:10), which is what the timeline marks. Writing these down before Phase 4 keeps the mock data and a future real backend in step.

## 64. The mock data is set in November 2025

**Decision.** The demo clock is Monday 24 November 2025, 08:04 UTC. Every mock time is written relative to it, the API layer reads time from one injectable clock, and screens show times in UTC. The year is never shown.
**Why.** The designs say "Mon 24 Nov", "Wednesday afternoon" (the 26th) and "Muted until 3 Dec". Those weekdays are true in 2025; in 2026, 24 November is a Tuesday. Choosing 2025 makes every computed weekday match Figma exactly instead of patching labels. One clock means the simulated agent, the countdowns and the tests all agree on "now".

## 65. One savings figure: $214.88 a day, net

**Decision.** `savingsPerDay` is $214.88 everywhere: 3 × $2.99 × 24 h = $215.28 less $0.40 a day to store the snapshot. `snapshotStoragePerDay` is its own field.
**Why.** The data contract and early flows said $215.28; the reviewed screens say $214.88 "up to … if it stays idle". The screens were corrected on purpose during the honesty review, so the contract now follows them.

## 66. The data layer: a typed client, one door, a mock backend behind it

**Decision.** Screens import only from `src/api/`. Its client functions send requests through a `Transport` interface shaped like HTTP and parse every response with Zod before returning it. For now the transport is an in-browser mock backend (`src/api/mock/`) that holds the scenario's state, enforces the agent's rules, and derives an action's progress from the clock rather than from timers. A real fetch transport is written alongside and chosen with `NEXT_PUBLIC_API_MODE=http`. Formatting of money and time lives in one module, `src/features/shared/format.ts`.
**Why.** Validating at the door means a broken response, from the mock today or a server tomorrow, can never reach a screen. Putting the rules in the mock backend, where a real one would enforce them, means the UI cannot bypass them and the prototype behaves like the product. Progress derived from time is deterministic, so it can be tested with a fake clock and polled like a real backend. Running the mock in the browser keeps a demo self-contained: a reload restarts the scenario. Swapping to a real backend later changes one setting, not the screens.

## 67. Times are 24-hour everywhere

**Decision.** Every time on every screen uses the 24-hour clock: "Wed 16:30", "08:10", "Sun 08:10". The format module offers no 12-hour form. The few Figma screens that said "4:30 PM" were changed to match.
**Why.** The owner's choice, 2026-11-29. Most screens and every log row already used 24-hour, it lines up in the monospaced figures, and it is unambiguous for a team working across time zones (all times are shown in UTC).

## 68. Figma's sample figures follow the data

**Decision.** Where a Figma screen's sample number, time or count disagreed with what the data layer computes, the Figma text was corrected to the data's value (owner-approved, 2026-11-29; the list is in the Figma build log). Where Figma was internally consistent and the data lacked something, the data was extended instead (staging-inference on 04.1; the 05.1 activity log wording; `getActivitySummary()`).
**Why.** Phase 5 compares each built screen with its Figma frame. If the design and the data tell different stories, every comparison shows false differences and nobody can tell a real bug from a stale sample. The data is calculated from one set of rates, so it is the consistent side; the designs keep their layout and wording.

## 69. Routes, and how screens get their data

**Decision.** `/` redirects to `/cost-guardian` (the dashboard). The findings page is `/cost-guardian/findings`; Guardrails and Activity are `/guardrails` and `/activity`. The review panel opens over the dashboard as a URL parameter (`?finding=ins_19c`), so it can be linked and the back button closes it. Navigation items outside this feature lead to one "not part of this prototype" page. Screens fetch in the browser with TanStack Query: one small hook per API function, typed query keys, polling with the library's interval option. A developer-only scenario switcher (and `?scenario=`) opens any state.
**Why.** The routes follow the approved dashboard plan (Guardrails a separate page, the panel over the dashboard). A URL parameter for the panel keeps deep links and the back button working without special routing. TanStack Query is the standard tool for a shared browser cache, polling and refetching after a change, and the Next.js 16 docs have a guide for it; writing this by hand would be the kind of workaround the owner asked us to avoid. It is the only package Phase 5 adds. The data comes from the in-browser mock, so fetching in the browser is the natural fit; a real backend later changes nothing in the screens.

## 70. The dashboard has no time-range control, and the Saved card no meter

**Decision.** The "24 hours / 7 days / This month" control is removed from the dashboard (hidden in Figma on 01.1 and every copy; "View report" stays). The "Saved this month" stat card has no tick meter. Its note "+18% vs October" comes from a new `savedPreviousPeriod`. A working resource is "busy" at 75% GPU use or more, otherwise "steady".
**Why.** The owner's choices, 2026-11-29. Every figure on the dashboard is either "right now" or "this budget month", so a period switch had nothing honest to change, and a control that does nothing reads as broken. The other three cards' meters each measure something real (waste, budget used, GPUs working); a meter on the Saved card had no defined meaning and would suggest a number that does not exist. The 75% line had no rule; it was chosen by the Feature Engineer and accepted in review.

## 71. The dashboard links the two zones when fixing waste helps the budget

**Decision.** When stopping the idle cluster would move the budget's run-out to a later day, the Spend Guardrails card says so ("At the current $31.20 an hour. Stopping the idle cluster moves this to Thursday." and "Idle fix moves this to Thu."), worked out from the data in `src/features/dashboard/model/idle-fix.ts`. Monday's data meets the condition, so 01.1 and its 27 copies in Figma were changed to the 01.10 wording.
**Why.** The owner's choice, 2026-11-29. It is edge case C12, and it shows why the two zones share a page: acting on today's waste visibly protects the month's budget. The rule is honest arithmetic, so it appears only when it is true.

## 72. Lists: needs first, then money; Done newest first

**Decision.** The findings table lists Needs you, then Watching, then Done. Within Needs you and Watching, rows sort by money at stake. Within Done, rows sort by `closedAt`, newest first.
**Why.** The approved dashboard plan sorts the decision queue by money, because the most expensive problem should be decided first. Done is a record of what already happened, where the newest is what a person wants to check; screen 01.9's note says so, and a new `closedAt` field makes it possible.

## 73. Table rows in Figma are samples; the built table follows the data

**Decision.** The rows drawn in Figma's findings tables (which findings appear, their order, how many) are representative samples, like the charts. The built table shows the data's rows in the order of decision 72. Figures inside a row that the data also shows are still corrected in Figma (decision 68); the order and selection of rows are not.
**Why.** With 17 findings, 10 rows per page and three sort rules, matching every sample row in 29 dashboard copies would mean rewriting the table each time the data or a rule changes, for no gain in what the screen communicates. Layout, row height, columns and type are what the comparison checks.

## 74. The review panel tells you who else will be notified

**Decision.** When the resource's owner is someone other than the person approving, "What will change" ends with a "Notifies" row ("Maya (maya@acme.ai), when the stop is done"), which reads "Notified" after the stop. Added to the eight panel frames in Figma. The panel's footer and content otherwise follow the frames: Snapshot & stop, Cancel and More; no Idle Timeline in the panel (the card had asked for Snooze in the footer and the chart, and Figma wins).
**Why.** Edge case B15 (decided in the edge-case map): stopping someone else's machine must never be a surprise to them, and the person approving should know the owner will hear about it. It uses the existing Key Value Row, so it needed no new design.

## 75. Failure and budget panels: the plan's words, the data's facts

**Decision.** The cancelled panels use the edge-case plan's exact messages ("It became busy 40 seconds ago. Nothing was changed."; "Already stopped by Priya 4 minutes ago."), and Figma 02.14 and 02.15 were changed to match. "Stopped from the Instances page at 08:07, with a snapshot." stays as drawn and comes from a new `stoppedOutside` field. The budget panel shows the same "Notifies" row as the idle panel (Priya is told when her job is paused), added to 03.1 to 03.4 in Figma. Raising the budget moves a rule's trigger whether the rule is proposed or approved. 03.2's no-checkpoint panel gets a scenario at Monday's spend, so "Nothing happens until spend reaches $9,500" stays true there.
**Why.** The edge-case map was decided with the owner's delegation and wins over draft screen copy. Whether a teammate's stop kept a snapshot matters to the person reading it, so it is real data, not decoration. Stopping or pausing anyone's work without telling them is the surprise the product exists to avoid, for budget actions as much as idle ones.

## 76. Guardrails saves as one draft; Activity filters live in the address

**Decision.** Everything changed on Guardrails, including protecting or removing a resource, hard stop (after its confirmation) and pausing Guardian, goes into one draft that Save sends together and Discard throws away; Save and Discard are off until something changes, an invalid field keeps Save off with its reason, and leaving with unsaved changes asks first. The save toast offers Undo. On Activity, the who-tab and the period are in the address (`?who=system&period=today`), so a filtered view can be linked; Export stays visibly off with its reason until a design says what it produces (superseded by decision 79). Deleting idle storage can only ever be set to Suggest, enforced in the data layer.
**Why.** Screen 04.1's notes list every change, including protection, under Save, and a settings page that saves some things instantly and others on Save is easy to misread. Undo after save matches the product's "nothing you can't take back" tone. Linkable filters let a teammate share exactly what they are looking at. The storage rule is the agent's own (deleting data cannot be undone, so Guardian only ever suggests it), so the data layer refuses anything else.

## 77. Quality Gate findings: what we fix and what we accept

**Decision.** The independent check (Phase 6, reports in `tests/reports/`) found three release blockers, all fixed before release: a waiting budget rule could pause a job protected after approval; the budget pause skipped the re-check; and the review panel's scrolling body could not be reached by keyboard. Protecting a resource now cancels every action on it that has not yet acted, and every action re-checks before acting (contract section 9). The "Ignore data older than" choices become 2, 5 or 10 minutes, never looser than the agent's own 10-minute rule. `?scenario=` works only where the scenario switcher does (development, or `NEXT_PUBLIC_DEMO_TOOLS=true` for a demo deployment). Security headers are added before any deployment. Accepted as they are: 02.14 shows "Busy since 08:03" until the first new reading arrives (decision in Phase 5d review); Figma 01.12's taller zone cards, the 1px list height and "around" instead of "near" (decisions 68, 70); Storybook's five moderate npm advisories, which affect developer tools only and have no fix yet.
**Why.** The agent's "must never" rules are the product's promise; a gap in one blocks release however rare. Letting a setting relax the stale-data rule would turn a promise into an option. Scenarios are a demo tool, so they follow the demo switch. The accepted items are either deliberate, recorded decisions or outside the shipped product.

## 78. Protection always wins, even mid-action

**Decision.** If a resource is protected while Guardian is working on it, every step that has not yet acted is cancelled: a waiting pause rule is turned off ("Pause rule turned off: the job was protected. Nothing was changed."), a stop in its re-check or snapshot is cancelled ("Protected during the snapshot. Nothing was stopped."), and the budget finding stays open with no rule. An action that has already started stopping finishes, and its undo stays available. The budget panel has a cancelled state built like the idle panel's cancelled re-check. The panel body is a named, focusable region ("Finding details") so keyboard users can scroll it. Production sends a Content-Security-Policy without nonces (the app loads no third-party scripts and renders no HTML from data); a nonce through `proxy.ts` is the step to take when real customer data arrives.
**Why.** Protection is the person saying "never touch this", and it must take effect the moment it is said, not after a step finishes. Stopping a half-done stop could leave a cluster in a worse state than finishing it, so an action that is already acting completes and can be undone. A nonce-based policy would make every page render on each request and give up the prerendered page shells, for little gain while all data is the mock.

## 79. Activity exports the current view as CSV

**Decision.** The Export button on Activity downloads a CSV of exactly the current view (who-tab and period, including rows not yet loaded), built in the browser: Date, Time (UTC, 24-hour), Actor, Event, Message, Detail, Amount and a Link to the finding, with standard quoting, a UTF-8 byte-order mark for Excel, and any cell starting with `=`, `+`, `-` or `@` prefixed with `'` so a spreadsheet cannot run it as a formula. The button keeps its drawn look; a toast reports the row count.
**Why.** The owner asked for it, 2026-11-29. An activity log is an audit trail, and the people who check one (finance, a team lead) work in spreadsheets. Building the file in the browser from data the page already reads needs no server and no package. Formula injection is a known risk with exported logs, because names and messages in the log are not ours to trust.

## 80. A busy button keeps keyboard focus

**Decision.** While a kit `Button` is `loading`, it is not natively disabled: it stays focusable, carries `aria-busy="true"` and `aria-disabled="true"`, and ignores clicks, Enter, Space and form submits. Focus stays on the pressed button while it works; when the button is replaced or the footer changes, focus moves to the first working button (never a busy one). A genuinely `disabled` button is still natively disabled.
**Why.** A natively disabled button drops keyboard focus to the top of the page, so pressing Export, Save or Snapshot & stop by keyboard lost the person's place (Quality Gate finding X1). Staying on the button the person pressed, announced as busy, is the most predictable behaviour, and fixing it in the kit fixes every loading button at once.

## 81. Before the first deployment: CI, fallback pages, noindex, preview CSP

**Decision.** Six additions before the code goes to GitHub and Vercel. (1) A GitHub Actions workflow (`.github/workflows/ci.yml`) runs `npm run check` and the build in one job and the end-to-end suite in another, on every push to `main` and every pull request. (2) A crash inside a page shows `PageError` (`(shell)/error.tsx`) with the sidebar still there and a Try again button; a crash in the root layout shows the same message in its own document (`global-error.tsx`); an unknown address shows `PageNotFound` inside the app frame (`not-found.tsx`). Both are built from State Message, and the crash page never shows the error's text. (3) Every page tells search engines not to list it (`robots: noindex`). (4) On Vercel preview links only, the Content-Security-Policy also allows Vercel's toolbar (`vercel.live` and the sources Vercel lists); production and local builds keep the strict policy, now with `frame-src 'none'`. (5) `.env.example` lists the three public settings. (6) `package.json` states the Node version (`engines`). The end-to-end job runs on macOS: on Linux the same, correct screens differ from Figma by about 2% more pixels, from text smoothing alone, which pushed two frames past the visual test's 8% limit measured on macOS. Running where the limit was measured keeps the test as strict as it is, instead of loosening it. The three developer-only audit warnings (ESLint's `cross-spawn`, `glob`, `minimatch`) are accepted until ESLint ships fixed versions; they never reach the browser, and `npm audit --omit=dev` is clean.
**Why.** Checks that only run when someone remembers are not checks; CI is what lets other developers change the code safely. Next's default error page is unstyled and leaves the person stranded, and an error's text can carry internal details. The prototype shows realistic made-up billing data that should not appear in search results. A strict policy that blocks Vercel's own preview toolbar fills the console with errors and breaks review comments, but loosening production for a preview feature would be the wrong trade. New developers look for `.env.example` and `engines` first. Forcing `npm audit fix` can upgrade packages across major versions and break the tooling for a risk that does not apply here.

## 82. The page stops at 1400px on wide screens

**Decision.** Above 1400px of page width, the page content stops growing and sits centered in the panel (`max-w-page`, a token in `src/styles/theme.css`, applied once in the app shell). The sidebar and the page header still fill the screen. At 1440 and 1024, the sizes Figma draws, nothing changes. Figma 01.1 carries a Dev Mode note with the rule.
**Why.** The owner saw the dashboard stretched on a 2000px screen: rows where a cluster's name sits far from its numbers, charts with gaps between the bars, and text that looks lost in wide cards. A maximum width is the common answer for data products. 1400 is close to the width the design was drawn for (about 1128px of content), so rows, charts and spacing keep their proportions; a larger cap would barely change a common 1920 screen. Putting it in the shell, once, keeps every page aligned.

## 83. GitHub runs the Figma comparison apart from the other end-to-end tests

**Decision.** On GitHub, the flows and accessibility tests (`npm run test:e2e:flows`, 236 tests) run on Linux in the CI workflow, and the 21 comparisons with Figma (`npm run test:e2e:visual`) run on macOS in their own workflow, `visual.yml`, which a newer push never cancels. Locally, `npm run test:e2e` still runs all 257.
**Why.** Decision 81 moved the whole suite to macOS so the visual allowance is measured where it was set. GitHub's Mac machines were then too busy to start the job at all: it waited about ten minutes each time until the next push cancelled it, so nothing was checked. Linux machines are always available, and only the visual comparison depends on how text is drawn. Keeping it on macOS, in a workflow that waits instead of being cancelled, means every test still runs with nothing loosened, and a slow Mac queue delays only that one result.
