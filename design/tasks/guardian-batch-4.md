# Task card: Guardian batch 4 (messages and dialogs)

_For the Design System Engineer. Written 2026-11-29 by the main session (Tech Lead)._

These are the components that speak to the person: banners, empty and error states, toasts and confirmations. Wording, announcements and keyboard focus matter as much as pixels here.

## Goal

Five components in `src/components/guardian/`, one folder each with the component, its stories and its test.

| # | Component | Figma node (file `yIa9KTivOAEPgLjszSBXwc`) | Built from |
| --- | --- | --- | --- |
| 20 | Page Banner | `28080:30840` | kit Button (its action is the **primary** button, an owner decision). Fading gradient fill and stroke like Callout |
| 21 | State Message | `28080:30880` | kit Button. Empty, error and first-use states of a card, table or page |
| 22 | Toast | `28080:30932` | kit Sonner (`toast`, `Toaster`), Tick Meter (the countdown), kit Button |
| 23 | Confirm Dialog | `28080:30901` | kit Dialog, Key Value List and Row, kit Button, Callout if drawn |
| — | Metric Strip | not a Figma component: the well that holds a row of Metrics (sunken surface, masked dot texture, indigo glow). Read it from the zone cards on `01.1` | Card (`surface="sunken"`), Metric |

Read each component's **description** in Figma, and each in use:
- Page Banner: the dashboard states in section `01` and Guardrails `04.x`
- State Message: `01.4` and the other empty, error and first-use screens in sections `01`, `02`, `05`
- Toast: `02.4`, `04.3`
- Confirm Dialog: `02.17`, the hard stop confirmation in section `04`, and board `06.1 · Menus and dialogs` (`28096:33673`)
- Metric Strip: `01.1 · Dashboard` (`28044:23129`)

Follow the screens where they disagree with the component, and report every disagreement.

## Read first

1. `CLAUDE.md`, `AGENTS.md`, `.claude/agents/design-system-engineer.md`
2. `docs/decisions.md`, all of it. Especially 32 (motion), 33 (Dialog and Sheet shells; no corner X on dialogs), 34 (Toaster defaults: one toast, about 5 seconds, `toast` imported from our kit file), 43 (finished text), 47 (lists), 48 (Callout fades: `fade-from-*`, `fade-fill`, `fade-outline`), 49 (Card surfaces), 53 (`TruncatedText`).
3. `design/tasks/guardian-batch-1.md` to `guardian-batch-3.md`: their build steps and rules apply unchanged.
4. `plan/agent-behavior.md`, `plan/user-flows.md`, `plan/edge-cases.md` for what each confirmation, banner and toast means, including: "Restartable", not "reversible"; "up to" for savings; undo is guaranteed for 10 minutes.
5. `src/components/ui/dialog.tsx`, `sonner.tsx`, `button.tsx`, and in `src/components/guardian/`: `callout/`, `key-value-row/`, `tick-meter/`, `card/`, `metric/`, `stat-card/` (for the texture utilities).
6. `src/styles/` (all four files) and `src/lib/utils.ts`.

## Rules specific to this batch

### Confirm Dialog

- Built on the kit `Dialog` parts. It is a composition with props for the title, description, the rows (what will change), an optional caution, and the two actions. Decide between props (`rows`, `confirmLabel`) and composition (children); prefer whatever keeps a wrong dialog hard to build, and say why.
- **Initial focus is decided here** (carried over from kit batch 3a). On open, focus goes to the **safe** action, Cancel, never to the confirming or destructive button, and never to a wrapper. Use `onOpenAutoFocus` on `DialogContent`. Test it. In kit batch 3a, focus in the "Dismiss with a reason" dialog landed on the radio group wrapper instead of the chosen radio; find the cause and say whether it is a kit problem or only how that story composes it. If the fix belongs in `dialog.tsx` or `radio-group.tsx`, report the exact change; do not edit the kit.
- The confirming button states the action in words ("Snapshot & stop"), never just "OK" or "Confirm". A destructive confirmation uses the destructive variant. The confirm button has a `loading` state while the action runs (the kit Button already has it); the dialog cannot be dismissed by Escape or an outside click while loading.
- It is `role="alertdialog"` when it confirms something that cannot be undone or that needs an answer, and a plain dialog otherwise; follow the Figma notes and say what you chose.
- Controlled from outside (`open`, `onOpenChange`, `onConfirm`). No business logic.

### Toast

- A custom toast rendered through Sonner (`toast.custom` or the documented equivalent), keeping the kit `Toaster` and its defaults. Export a small typed helper so app code calls one function with meaningful arguments (title, detail, tone, optional undo) and can never build an off-design toast. App code must not import from `sonner`.
- The undo countdown (Tick Meter) shows the time left. It is decoration for screen readers; the words carry it. The timer logic must be correct when the toast is paused on hover or focus (Sonner pauses dismissal; the meter must not drift from the real time left). Put the timing in a small testable unit with fake timers in the test. Under `prefers-reduced-motion` the meter may step instead of animating smoothly.
- "Undo" is a real button reachable by keyboard; activating it calls the handler once and dismisses the toast. A toast must not be the only way to learn something important: document that on the helper.
- Announcement: polite for confirmations; an error toast may be assertive. Follow the Figma notes and say what you chose.

### Page Banner

- The page-level message under the header. Tones as Figma has them. The fading fill and outline reuse the `fade-*` utilities (decision 48); do not write new gradients unless the stops differ, and then explain.
- The action is the primary button (owner decision). An optional dismiss button, if drawn, is an icon button named "Dismiss".
- Role: `role="status"` for information that appears, `role="alert"` only for something urgent; static banners that are part of the page when it loads have no live role. Take this from the Figma notes and expose it as a meaningful prop (for example `announce="polite" | "assertive" | "off"`), not a raw role string.
- Never color alone: icon and words carry the tone.

### State Message

- Variants as Figma has them (empty, error, first use, and so on), each with its icon, a title, a line of explanation, and an optional action. The title is a real heading with a `level` prop like `ZoneHeader`.
- An error state says what happened and what to do next, in the product's words from the screens. Do not invent copy; stories use the text from the screens.
- It fills its container and stays centered; show it inside a card, inside `TableEmpty`, and full page.

### Metric Strip

- A row of `Metric`s inside the sunken well. Decide how the strip and its Metrics form one description list (batch 1 noted that each Metric is its own one-entry `dl`). If the clean answer needs a change to `Metric` (for example a prop to render as list entries inside a parent `dl`), report the exact change; do not edit it. If a clean answer exists without touching `Metric`, use it.
- Dividers between metrics and wrapping at narrow widths as the screens have them. Batch 1 measured that three long metrics do not fit a 506px card; say what the strip does then.

### All

- Compose, do not copy. If an existing component cannot do what a design needs, stop on that point and report the exact need.
- Borders stay as soft as designed. Icons through `Icon`. Motion per decision 32, off under `prefers-reduced-motion`.
- New tokens or utilities go in `src/styles/` with their Figma source in a comment. Report any new text, shadow or radius name for `src/lib/utils.ts`.
- If a jsdom feature is missing for a test, report it for `vitest.setup.ts`; do not patch locally and never skip a test.
- **Storybook note:** if new utility classes look unstyled, re-save `src/styles/utilities.css` unchanged. Do not restart the server.

## Definition of done

- Each component matches Figma on size, padding, gap, radius, type, fills, strokes and effects, in every variant and state. Say how you checked, with numbers, and compare at least one variant of each with a Figma screenshot by eye.
- `npm run check` passes.
- No package added.
- Props documented.

## Do not

- Do not commit, push or deploy.
- Do not edit `src/app/`, `src/features/`, `src/api/`, `src/lib/`, `src/components/ui/`, components from Guardian batches 1 to 3, `tests/`, `e2e/`, `.storybook/`, `vitest.setup.ts`.
- Do not start or stop the dev servers (Storybook on 6006, the app on 3000).
- Do not change anything in the Figma file.
- Do not build the charts (Idle Timeline Chart, Spend Chart, Chart Tooltip); they are the next batch.

## Report back

In plain English, for an owner who is a product designer learning frontend. Lead with anything that needs a decision.

1. What you built, per component, with the files and the props.
2. Each decision you made and why.
3. Every place the component and the screens disagreed, and which you followed.
4. Anything that looks tight or awkward with real content, with measurements.
5. Accessibility or contrast problems the tests found.
6. Tokens or utilities added, and any name I must register in `src/lib/utils.ts`.
7. Anything an existing component could not do, with the exact change you would make.
8. The final output of `npm run check`.
9. What you did not do or could not verify.
