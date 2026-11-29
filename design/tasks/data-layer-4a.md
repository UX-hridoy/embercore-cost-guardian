# Task card: Phase 4a, the data layer core

_For the Feature Engineer. Written 2026-11-29 by the main session (Tech Lead)._

Your first task on this project. Phases 0 to 3 built the design tokens and every component; nothing yet supplies them with data. This card builds the layer that does: schemas, the API layer, a mock backend with a simulated agent, the first scenarios, and the one formatting module. No screens yet; those are Phase 5.

Phase 4 is split in two. **4a (this card)** builds the architecture and the four core scenarios. **4b** adds the remaining edge-case scenarios once 4a is reviewed.

## Read first

1. `CLAUDE.md`, `AGENTS.md`, `.claude/agents/feature-engineer.md`
2. `plan/data-contract.md`, all of it. **Updated today**: section 0 (the demo clock: Monday 24 November **2025**, 08:04 UTC), section 2a (combined resource readings), the new Budget fields (`periodStart`, `periodDays`, `dailySpend`) and forecast rule, `idleSince` on Insight, `snapshotStoragePerDay` on Action, and `savingsPerDay` = 214.88 (net).
3. `plan/agent-behavior.md`, `plan/agent-how-it-works.md`, `plan/edge-cases.md`, `plan/user-flows.md`: what the agent may and may not do, step by step.
4. `design/figma-component-plan.md`, the section **"One consistent set of mock numbers"** (search for it). Every figure in the Monday scenario must reproduce that table exactly.
5. `docs/decisions.md`, especially 43 (components take finished text; one formatting module), 46 (sparkline: about 18 readings), 57 (toast undo window follows the real clock), 60 to 63 (charts and what the data layer must add).
6. The component props you are feeding, so the data has what they need: `src/components/guardian/idle-timeline-chart/idle-timeline-chart.tsx`, `spend-chart/spend-chart.tsx`, `signal-sparkline/`, `evidence-row/`, `resource-row/`, `confidence/`, `toast/`. Read the prop types and comments only; you do not edit components.
7. `eslint.config.mjs`: `fetch` is forbidden outside `src/api/`.

## Architecture (decided; build it this way)

The idea in one sentence: **the screens talk to a typed API client, the client talks to a backend through one narrow door, and for now the backend behind that door is a mock that lives in the browser.** Replacing the mock with a real server later changes one file.

```
src/api/
  index.ts            the only import path for screens: the API functions and types
  client.ts           the API functions from the data contract; each one validates with Zod
  errors.ts           ApiError and its kinds
  transport.ts        the Transport interface (the "door"), and the mock/http switch
  http-transport.ts   a real fetch-based transport, written now, unused until a backend exists
  schemas/            one Zod schema per contract item, plus the inferred TypeScript types
  mock/
    server.ts         the mock backend: routes requests to handlers over an in-memory state
    clock.ts          the one clock: demo start time plus real elapsed time; controllable in tests
    agent.ts          the simulated agent: rules, re-check, step progress, failures, undo window
    readings.ts       deterministic generation of resource readings and daily spend
    scenarios/        one file per scenario, each building a full state; plus an index
src/features/shared/
  format.ts           the one formatting module (money, percent, multiplier, times, durations)
```

- **Transport.** An interface with one method shaped like HTTP: method, path, optional body, returning raw `unknown` JSON or a typed failure. `client.ts` never knows whether it is talking to the mock. `transport.ts` picks the mock unless `NEXT_PUBLIC_API_MODE` is `"http"`; the HTTP transport takes its base URL from `NEXT_PUBLIC_API_BASE_URL`. No secrets, tokens or keys anywhere in client code; the HTTP transport sends cookies with `credentials: "include"` and nothing else.
- **Validation at the door.** Every response, including the mock's, is parsed with its Zod schema in `client.ts` before it is returned. A parse failure becomes an `ApiError` of kind `"invalid-response"`; the raw data is never passed on. Request bodies for mutations are also validated before sending. This is what catches a mock that drifts from the contract.
- **Errors.** `ApiError` has a `kind` (`network`, `invalid-response`, `not-found`, `conflict`, `blocked-by-rule`, `server`) and a plain-English `message` fit to show a user, plus a `detail` for developers. Mutations that the agent's rules refuse return `blocked-by-rule` with the reason (for example "Data is 12 minutes old. Guardian won't act until it is fresh.").
- **The mock backend is a backend.** The agent's rules are enforced in `mock/server.ts` and `mock/agent.ts`, where a real backend would enforce them, never only in the UI. At least: no new proposals and no approval when data is older than 10 minutes; never act on a protected resource or a serving workload; never propose a stop for reserved capacity; re-check immediately before acting, and cancel with nothing changed if the resource became busy; undo only before `undoExpiresAt` (executed + 10 minutes); a second approval of the same action gets `conflict`.
- **State from time, not timers.** An action's progress (re-check, snapshot, stop) is derived from the clock and the time it was approved: no `setInterval` inside the mock. Polling `getInsight` or a new `getAction(id)` shows the steps advancing. Durations come from the contract's step estimates. This keeps the agent deterministic and testable with a fake clock.
- **Where it runs.** The mock lives in the browser's memory, per tab; a reload restarts the chosen scenario (good for demos). So everything under `src/api/` must be browser-safe: no Node APIs, no file system. Screens will fetch on the client in Phase 5; do not add a data-fetching library now. `src/api/` is plain TypeScript with no React.
- **Latency.** The mock waits a configurable time per request (default about 300 ms, 0 in tests) so loading states are real.
- **Scenarios.** `listScenarios()` returns id, name and one-line description for each; `selectScenario(id)` resets the mock to that scenario. How a screen chooses one (a URL parameter, a dev-only switcher) is Phase 5. Scenario ids are kebab-case (`monday-morning`).

## Scenarios in this card

Build these four, plus the two network states:

1. **`monday-morning`** (the hero). 12 instances; the high-confidence idle cluster `training-cluster-2` (3 × H100, `clu_02`, idle since Sun 08:10, detected Sun 10:10); one medium-confidence idle instance; the budget at 82% with the forecast reaching the limit Wednesday about 16:30; the protected `prod-inference`. Every number must equal the build-log table: spent $8,240.00, per-cluster spend $3,049.17 / $2,665.93 / $1,656.79 / $868.11, left $1,760.00, burn $31.20/hr, pace $333.33/day, today $251.68 (2.2× pace), wasted $214.20, saves up to $214.88/day, pause trigger $9,500. "Saved this month $1,240.00" is a given figure.
2. **`all-clear`**. Nothing wasted: $25,000 budget, $17,800.00 spent (71%), ends near $22,790, 0.9× pace.
3. **`snapshot-failure`**. Monday morning, but approving the hero action fails at the snapshot step; nothing is stopped; the action ends `failed` with the plain-English error from the screens.
4. **`busy-gpu`**. Low GPU %, high network: a low-confidence finding with no proposed action (edge case A3).
5. **`loading-slow`**: Monday morning with a long latency (about 3 s), for skeletons (edge case D2).
6. **`load-error`**: every read fails with a `network` error, for the error state with retry (D3).

Copy (headlines, confidence reasons, step labels, error messages) comes from the screens and plan documents. Do not invent wording; if a scenario needs text no screen has, write it in the same voice and list it in your report.

## Readings and daily spend

- `getResourceReadings(resourceId, hours)` returns the combined series of section 2a: one reading every 40 minutes, so 48 hours is 72 readings (the Idle Timeline's design). For the hero: about 91% GPU while the job ran, about 4% after Sun 08:10, as the chart stories show. Generate readings with a deterministic function (no `Math.random`; a small seeded generator is fine) so every load and every test sees the same numbers.
- Evidence sparklines want about 18 values (decision 46). Provide a way to get them: either a downsampled series from the same function or a `points` argument. Say which.
- `dailySpend` for Monday morning must add up to exactly $8,240.00 over 24 days, with today at $251.68 and `complete: false`, and its shape should look like the over-pace Spend Chart (most days since the 13th above the $333.33 pace). Work in cents internally so sums are exact.
- The forecast days are derived as the contract says, not stored.

## Formatting module

`src/features/shared/format.ts`, with unit tests. Pure functions, `Intl` APIs, locale `en-US`, timezone UTC (the screens show UTC). It covers what the screens show, for example:

- money: `$8,240.00`, `$214.20`; rates `$8.97/hr`, `$214.88/day`; with cents below $100,000 and whole dollars at or above it (the Metric note), and a `$0.00` that never prints `-$0.00`
- `up to $214.88/day` and `around $558` helpers that put the honest words in, so no screen can drop them
- percent `82%`, multiplier `2.2×`
- clock time `08:10`, day `Mon 24 Nov`, day and time `Sun 08:10`, the forecast phrase `Wednesday afternoon`
- durations `24 h`, `1 min 52 s`, and the undo countdown `9:58`
- relative times `12 minutes ago`, taking "now" from an argument, never from `Date.now()` directly

Read the screens and component stories for the exact forms. Each function has a short comment and tests, including edge values (0, negative, very large, non-finite). Decide what a non-finite input returns and document it.

## Tests

Vitest unit tests beside the code:

- every schema accepts every scenario's data (this is the drift guard) and rejects a broken example
- every API function: success, `invalid-response` (feed the client a bad mock response), and the error kinds it can return
- the agent's rules, one test each, with a fake clock: stale data refuses; protected refuses; serving never proposed; reserved never proposed; re-check failure cancels with nothing changed; snapshot failure stops nothing; steps advance with time; undo works before expiry and is refused after; double approval conflicts
- the Monday numbers reproduce the build-log table to the cent
- the format module, every function and its edges

## Definition of done

- The structure above exists, every file small and readable, every exported function and type documented.
- The six scenarios work through the API functions, and every number matches the build log.
- `npm run check` passes. (This also runs the component story tests; you do not need to touch them.)
- No package added. `zod` is already installed.
- A short note in `src/api/README.md` for a developer: how the layers fit, how to add a scenario, how to switch to a real backend.

## Do not

- Do not commit, push or deploy.
- Do not edit `src/components/`, `src/styles/`, `src/lib/`, `.storybook/`, `vitest.setup.ts`, `tests/`, `e2e/`, `plan/`, `docs/`, `design/`. If the contract is missing something or contradicts a screen, stop on that point and report it; do not change the contract yourself.
- Do not build screens or routes; leave `src/app/` as it is.
- Do not add a data-fetching, state or date library.
- Do not start or stop the dev servers (Storybook on 6006, the app on 3000).
- Do not invent agent behavior. If the plan documents do not answer a question, report it.

## Report back

In plain English, for an owner who is a product designer learning frontend. Lead with anything that needs a decision.

1. What you built, file by file, in a few words each.
2. Each decision you made and why.
3. Anything in the contract, plans or screens that disagreed, and what you did.
4. Wording you had to write that no screen has.
5. How each scenario can be seen once screens exist (what to select, what changes).
6. The final output of `npm run check`.
7. What you did not do or could not verify.
