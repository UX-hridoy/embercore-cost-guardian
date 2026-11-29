# Task card: Phase 6, the Quality Gate

_For the Quality Gate. Written 2026-11-29 by the main session (Tech Lead)._

The product is built: every Figma screen and flow, committed up to `5178f5b`. Your job is to check it independently, with evidence, and report. You do not fix application code; the owning engineer does, from your report. This is your first task on the project.

## Read first

1. `CLAUDE.md`, `AGENTS.md`, `.claude/agents/quality-gate.md` (your role and report format).
2. `plan/user-flows.md`, `plan/edge-cases.md` (rows marked Design or Mock), `plan/agent-behavior.md` (every "must never"), `plan/data-contract.md`.
3. `docs/decisions.md`, all 76 entries. They record what was chosen on purpose, so you do not report a deliberate choice as a bug. In particular: borders are softer than 3:1 by the owner's decision (do not report them); text tooltips are brand indigo and chart tooltips dark; Figma's table rows and chart shapes are samples (73); Figma follows the data's figures (68).
4. `src/features/README.md` (how to open every state with `?scenario=` and `?finding=`), `src/api/README.md` (the mock, its clock and its rules).
5. Figma file `yIa9KTivOAEPgLjszSBXwc`, read-only, compact queries: sections `01` to `06` (screen list in `design/figma-component-plan.md`).

## Tooling you may add

- `@playwright/test` pinned at **1.65.1** (the same version as the `playwright` already installed) and `@axe-core/playwright` pinned at **4.14.0**, both as dev dependencies, exact versions. Nothing else.
- `playwright.config.ts` at the repo root and an npm script `test:e2e`. The config starts its own server so it never touches the running dev servers: `webServer` runs `npm run build && npx next start -p 3100` with `url: http://localhost:3100` and `reuseExistingServer: !process.env.CI`. Chromium only for now; say so in the report. Do not add e2e to `npm run check` (it is slow); it is run on its own.
- **Time.** The mock clock is the demo start plus real elapsed time (`src/api/mock/clock.ts`), and a stop takes 2 min 48 s. Use Playwright's clock API (`page.clock.install` before navigation, then `fastForward` or `runFor`) to move time, so flows finish in seconds. Read the Playwright docs for the installed version; do not add sleeps longer than needed.

## What to build and check

### 1. End-to-end flows (`e2e/`)

One spec file per area, each test starting from a `?scenario=` URL:

- Dashboard: every state loads (monday-morning, loading-slow, load-error with Retry, first-use, all-clear, stale-data, paused with Resume, no-budget, on-track, over-budget, stress-test), at 1440 and 1024 without sideways scroll.
- Findings page: tabs in the address, back button, Done newest first, Watching reasons.
- Review and stop: open from "Review & fix" and from a link; approve; steps advance; done; close; toast; Undo from the toast; undo steps; running again. Stop without snapshot (confirm with focus on Cancel). Snooze and Dismiss with a reason.
- Failures: raced, raced-teammate, snapshot-failure (with Retry succeeding), stop-failed (Retry), undo-failed (Retry restart).
- Budget: 03.1 approve rule, 03.3 turn off and the fresh proposal, 03.4 in budget-day, Raise budget dialog (validation, the finding closing).
- Guardrails: the 04.2 error, Save with the dashboard updating without a reload, Discard, Undo in the toast, hard stop confirmation, Protect a resource, leaving with unsaved changes.
- Activity: filters in the address, empty state, Load older, rows linking to their finding; the notifications popover.
- After every mutation, the dashboard and findings page agree with what happened.

### 2. Agent rules that must never break (`e2e/` or `tests/`)

For each "must never" in `plan/agent-behavior.md`, a test that tries to break it through the real UI or the API layer and shows it refuses: act on a protected resource, act on a serving workload, propose a stop for reserved capacity, act on stale data, act without the re-check (a resource that wakes during review), undo after the 10-minute window, act automatically on low confidence, delete storage automatically, stop anything at 100% with hard stop off. Name each test after the rule.

### 3. Accessibility (`tests/` or `e2e/`)

- axe on every screen state above and every open panel and dialog, failing on any violation except rules about border contrast (owner decision; list any you exclude and why).
- Keyboard-only runs of the main flows: review → approve → undo; the budget rule; Guardrails edit and save. Check focus order, focus moving into panels and dialogs and returning (including when the opener is gone or there was none), visible focus, Escape, and that destructive confirms start on Cancel.
- Live announcements: the steps list, toasts, the header status (decision 44: only state changes are announced).
- Text contrast AA everywhere, including text on the gradient callouts and banners.

### 4. Visual comparison with Figma (`tests/visual/`)

For each key frame (01.1, 01.2, 01.4, 01.5, 01.6, 01.7, 01.8, 01.9, 01.12 at 1024, 02.1, 02.2, 02.3, 02.9, 02.14, 02.16, 03.1, 03.3, 04.1, 04.2, 05.1, 05.2): export the Figma frame at 1x, screenshot the built state at the frame's size with the clock fixed so times match where possible, and compare. Report differences in position, size, spacing, color, radius and type larger than 1px, with both images and a diff image saved under `tests/visual/output/` (add that folder to `.gitignore`). Known, deliberate differences are listed in `docs/decisions.md` and the build log; do not report those, but do list any you skipped and why.

### 5. Security and code health review

- No secrets, tokens or keys in client code or in git history (`git log -p` scan for common key patterns); no `.env` committed.
- No raw HTML rendered from data (`dangerouslySetInnerHTML`, `innerHTML`); no `eval`-like code.
- `fetch` only in `src/api/`; every response parsed with Zod (spot-check the client).
- Sensitive values masked where shown (the contract has no API keys yet; say what you checked).
- `npm audit --omit=dev` and `npm audit`: report findings with severity; do not run `npm audit fix`.
- No raw colors or spacing outside the token files; no component fetching data; type check, lint and unit tests pass (`npm run check`).
- Security headers: note which a production deployment should add (a Content-Security-Policy compatible with Next's scripts, `X-Content-Type-Options`, `Referrer-Policy`, `frame-ancestors`), as a recommendation; do not edit `next.config.ts`.

## Report

One file per area in `tests/reports/` (flows, agent-rules, accessibility, visual, security), plus `tests/reports/summary.md`: what you ran, what passed, every finding with what, where, how to reproduce, evidence and severity (blocks release, should fix, minor), and what you did not check. Tests that fail because of a real bug stay failing and are listed; never weaken or skip a test to get a pass, and never mark something passing that you did not run.

## Do not

- Do not edit `src/`, `plan/`, `docs/`, `design/`, `.storybook/`, `next.config.ts`, or any component.
- Do not commit, push or deploy.
- Do not start or stop the dev servers on 3000 and 6006 (your Playwright server on 3100 is yours).
- No packages beyond the two named above.

## Report back

In plain English, for an owner who is a product designer learning frontend. Lead with anything that blocks release. Then: what you built (files), the test counts and results, the findings by severity with the report file for each, what you did not check, and the commands to run everything.
