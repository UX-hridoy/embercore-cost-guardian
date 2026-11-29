# Task card: Phase 5a, the app shell and the dashboard

_For the Feature Engineer. Written 2026-11-29 by the main session (Tech Lead)._

Phase 5 builds the screens. This first card builds the frame every page shares, the way pages get their data, and the main dashboard in its normal state, loading and error, at 1440 and 1024 wide. Later cards add the dashboard's other states and the findings page (5b), the review panel flows (5c), the budget panel (5d), and Guardrails and Activity (5e).

## Read first

1. `CLAUDE.md`, `AGENTS.md`, `.claude/agents/feature-engineer.md`. **This Next.js (16.4) differs from older versions.** Before writing framework code read, in `node_modules/next/dist/docs/01-app/`: `01-getting-started/02-project-structure.md`, `03-layouts-and-pages.md`, `04-linking-and-navigating.md`, `05-server-and-client-components.md`, `10-error-handling.md`, `02-guides/client-side-data-fetching/index.md` and `tanstack-query.md`, and `03-api-reference/04-functions/use-search-params.md`. `next.config.ts` has `cacheComponents: true`; read what that means for client pages.
2. `plan/dashboard-ia.md` (approved structure), `plan/user-flows.md`, `plan/data-contract.md`.
3. `docs/decisions.md`, all of it. In particular 27 and 30 (form rows), 33 and 55 (dialogs and focus), 36 and 37 (tables, rows are not buttons), 43 (components take finished text; format in `src/features/shared/format.ts`), 45 (data pictures), 57 (toast), 61 (charts), 64 to 68 (data layer, clock, 24-hour times, Figma follows data).
4. `src/api/README.md` and `src/api/index.ts`: the only import path for data.
5. The components you build from: every story in Storybook (`http://localhost:6006`, groups **Kit** and **Guardian**), and their prop comments in `src/components/ui/` and `src/components/guardian/`. **You do not edit components.** If one cannot do what a screen needs, stop on that point and write a change request in your report: the component, the exact need, and the screen.
6. Figma (file `yIa9KTivOAEPgLjszSBXwc`, read-only, compact queries): `01.1 · Dashboard` (`28044:23129`), `01.3 · Loading` (`28076:31100`), `01.7 · Load error` (`28076:31719`), `01.12 · Dashboard · 1024 wide` (`28110:38915`). **Screens carry Dev Mode annotations** (Development, Interaction, Accessibility, Content); through the connector they arrive as `data-*-annotations` attributes on elements in `get_design_context`. Read and follow them; if an annotation and a plan document disagree, the plan wins and you report the mismatch.

## Decisions already made (build it this way)

- **Routes** (App Router):
  - `/` redirects to `/cost-guardian`
  - `/cost-guardian`: the dashboard (this card)
  - `/cost-guardian/findings`: the findings page with tabs (5b); a link to it may exist now
  - `/guardrails` and `/activity`: later cards; create nothing for them yet
  - The review panel opens over the dashboard as a URL search parameter (`?finding=ins_19c`), so it can be linked to and the browser's back button closes it. Not in this card; leave room for it.
  - Sidebar items outside Cost Guardian (Overview, Instances, Billing, Usage reports, Team, Settings, Get help, Search) are shown as designed but are not part of this prototype. Make them links to one route that shows a `StateMessage` saying the page is not part of this prototype, built from existing components. Report the wording you use.
- **Data fetching: TanStack Query** (`@tanstack/react-query`, the 5.x line; install the current 5.x version and pin it exactly in `package.json`). It is the one package this card may add. The bundled guide `tanstack-query.md` is the reference. Pages fetch in the browser through hooks that call `src/api/`: one small hook per API function, in `src/features/<feature>/` or `src/features/shared/queries/`, with a typed query key factory so invalidation after a mutation is exact. One `QueryClient` per browser tab in a provider in the root layout. Polling (for example an action in progress, or the Guardian status) uses the library's interval option, not hand-written timers.
- **Server and client.** The root layout stays a Server Component (fonts, metadata). Pages that read data are Client Components under it. Keep the `"use client"` boundary as low as practical: a page file may be a Server Component that renders a client feature component.
- **Scenario switcher.** A small developer tool, not part of the product design: a floating button in the bottom-left corner that opens a kit `Popover` with a kit `Select` of `listScenarios()` and each scenario's one-line description. Choosing one calls `selectScenario(id)`, clears the query cache and refetches. The chosen scenario is also read from and written to a `?scenario=` URL parameter so a link opens straight into a state. It renders only when `process.env.NODE_ENV !== "production"` or `NEXT_PUBLIC_DEMO_TOOLS === "true"`. It must not shift the layout or cover designed content at 1440 or 1024.
- **Time.** The mock clock already runs from Monday 08:04. Screens never call `Date.now()`; anything relative ("Checked 40 s ago", "Undo · 9:58") reads "now" from one place you provide (a hook that ticks once a second off the API layer's clock) and formats with `format.ts`.

## What to build

1. **The root providers** (query client, toaster from `@/components/ui/sonner` mounted once, the tooltip provider if the kit needs one at the root) and the redirect from `/`.
2. **The app shell** for Cost Guardian pages, as 01.1 draws it: the kit `Sidebar` (brand, Review findings and the bell, the navigation with Cost Guardian current, the Account group, the footer items and the user), and the page header (sidebar toggle, page title, Agent Status from `getGuardianStatus()`, the project select). The bell's Notifications popover and the sidebar toggle's behavior at 1024 are part of later cards unless 01.12 requires them here; say what you did.
3. **The dashboard, `/cost-guardian`, in its normal state** (01.1, scenario `monday-morning`): the summary strip of four Stat Cards, the findings table (Needs you · Watching · Done tabs, as drawn; rows use the Table and Guardian parts; a row opens the review panel through its Review button or menu, which can be a no-op link to `?finding=…` for now), the Idle Watchdog zone (fleet view, the pinned top finding with Metric Strip or Metrics, the Idle Timeline Chart, the evidence and resource lists) and the Spend Guardrails zone (budget figures, Spend Chart, Driving spend, the active rules), and recent activity if 01.1 shows it. Every figure comes from the API and is formatted with `format.ts`; nothing is typed into the page.
4. **Loading** (01.3, scenario `loading-slow`): skeletons from `Skeleton`, shaped as drawn, with the loading region announced politely once.
5. **Load error** (01.7, scenario `load-error`): the error state with Retry, which refetches. No stale numbers are shown as if fresh.
6. **1024 wide** (01.12): the layout rules that screen shows (what stacks, what hides, the sidebar). The page must not scroll sideways at 1024.

Folder layout: `src/features/dashboard/` for the dashboard's parts (one small component per zone or card section, composing shared components), `src/features/shell/` for the shell, `src/features/shared/` for hooks used across features. Routes in `src/app/` stay thin: they render a feature component.

## Pixel-perfect check (required before you report)

- Run the app (it is already running on `http://localhost:3000`; do not start or stop it) and compare each built state with its Figma frame at 1440 × the frame's height, and 01.12 at 1024, using screenshots side by side and measured positions of the main blocks (sidebar width, header height, card positions and sizes, table row heights, chart sizes). Report the numbers and any difference larger than 1px, with its cause.
- Check keyboard order through the page, focus visibility, and that every table, chart and data picture has its accessible name or is hidden as decoration where the text says the same (decision 45).
- Check there is no console error or warning in the browser.

## Tests

- Unit tests for each hook (with the test API from `src/api/mock/testing.ts`) and for any logic in feature components (what is shown when, mapping data to component props).
- Component tests (Testing Library) for the dashboard in `monday-morning`, `loading-slow` and `load-error`: the right headings, figures and states appear. No snapshot tests.
- End-to-end tests belong to the Quality Gate in Phase 6; do not create `e2e/`.

## Definition of done

- The shell and the dashboard in the four states above match Figma, measured as described.
- Every figure on screen comes from the data layer, formatted in one place.
- `npm run check` passes and `npm run build` succeeds.
- One package added (`@tanstack/react-query`), pinned exactly. Nothing else.
- A short note in `src/features/README.md`: the folder layout, how data hooks work, how to open a state with `?scenario=`.

## Do not

- Do not commit, push or deploy.
- Do not edit `src/components/`, `src/styles/`, `src/lib/`, `src/api/` (report data layer problems instead), `.storybook/`, `vitest.setup.ts`, `tests/`, `e2e/`, `plan/`, `docs/`, `design/`.
- Do not use raw colors or one-off styled copies of shared components; layout uses token utilities only.
- Do not render HTML from data. No secrets in client code.
- Do not start or stop the dev servers.
- Do not build the review panel, the findings page, Guardrails or Activity yet.

## Report back

In plain English, for an owner who is a product designer learning frontend. Lead with anything that needs a decision.

1. What you built, file by file in a few words, and how to see each state in the browser (the URL with `?scenario=`).
2. Each decision you made and why.
3. The Figma comparison: measurements, differences over 1px and their causes, with screenshot paths.
4. Component change requests, if any (component, exact need, screen).
5. Data layer problems found, if any.
6. Annotations you followed, and any that disagreed with the plans.
7. Wording you wrote that no screen has.
8. The final output of `npm run check` and `npm run build`.
9. What you did not do or could not verify.
