# Task card: Phase 4b, contract answers and the edge-case scenarios

_For the Feature Engineer. Written 2026-11-29 by the main session (Tech Lead)._

4a built the data layer and was reviewed: the architecture stays as it is. This card applies the Tech Lead's answers to your eight questions and adds every remaining scenario, so that in Phase 5 each designed state can be reached by selecting a scenario.

## Read first

1. Your own 4a work in `src/api/` and `src/features/shared/`, and `src/api/README.md`.
2. `plan/data-contract.md`, again. **Changed after your report** (search for "New" and "Renamed"):
   - `networkMbps` is renamed `networkMBps` (megabytes per second, as the screens show), in Metrics and in the combined readings
   - combined readings (2a) now carry `cpuUtilization` and `vramUsedPercent` too; `getResourceReadings(id, { hours, points? })`
   - Budget gains `spendByResource` and `savedThisPeriod`
   - Insight `confidence` is `null` for `budget-forecast`
   - Action status gains `undoing` (the "Restarting…" of 02.5, about 30 s)
   - Activity kinds gain `action-cancelled` and `insight-resolved`
   - new section 8, **Guardian settings**, with `getGuardianSettings()` and `updateGuardianSettings(...)`
   - new section 9, **Lifecycle rules**: cancel, after a stop, after an undo, done findings
   - scenario 1 now matches 01.1 exactly (Needs you 2, Watching 1, Done 14)
3. `plan/edge-cases.md`: the "Mock" and "Design" rows and the scenario list at the end.
4. `docs/decisions.md` 64 to 66 (clock, savings figure, data layer architecture).
5. The Figma screens for every scenario you build (file `yIa9KTivOAEPgLjszSBXwc`, read-only, compact queries). Section `01` dashboard states, `02` idle review states, `03` budget review, `04` Guardrails, `05` Activity. Copy comes from them.

## Part 1: apply the contract answers

- Implement every change listed above in the schemas, the mock, the client and the tests.
- `spendByResource` returns the four figures you kept privately ($3,049.17 / $2,665.93 / $1,656.79 / $868.11) and they keep adding to `spentToDate` as the clock runs. `savedThisPeriod` returns $1,240.00 at 08:04 and grows when a stop completes.
- The budget finding's `confidence` becomes `null`, keeping its reason.
- Undo: `undoing` for about 30 s, then `undone`; the insight goes to `watching` blocked by `just-started`; billing resumes. Log `action-undone`. A re-check that finds the resource busy logs `action-cancelled`, not `action-failed`.
- **Guardian settings (section 8).** Read screen `04.1 · Guardrails` (`28084:30961`) for the exact `idleRule` fields and the values each select offers, and the autonomy rows. Build the schema and both functions. `paused: true` must stop the mock agent creating findings and proposals (existing ones stay); report the fields you chose so the contract can name them exactly.
- **Done findings.** Seed Monday morning with the 14 done findings that 01.1 counts ("Done · 14", "17 findings" in total). Take the five that screen 01.9 shows word for word, and write the other nine in the same voice from the edge-case outcomes (resolved on its own, muted until 3 Dec, stopped automatically at 03:12, already stopped by Priya, budget raised, and so on). They may refer to machines outside the running 12; add those as `status: "stopped"` instances that cost nothing now. "Pause rule set at 95%" is a `budget-forecast` insight resolved with `resolvedReason: "rule-set"`.

## Part 2: the remaining scenarios

Each is a full scenario in `mock/scenarios/` built from the Monday base with small overrides, with a test that it produces the state its screen draws. Names are suggestions; keep them kebab-case and descriptive.

| Scenario | Edge cases | What it must produce |
| --- | --- | --- |
| `medium-confidence` | A2 | The idle cluster at medium confidence, naming the signal that disagrees (screen 02.9) |
| `blocked-findings` | A4, A5, A6, A8, A17 | Watching rows: queued job, serving endpoint, recent login, partial cluster, protected and idle; no proposals |
| `limited-signals` | A11 | A machine without the guest agent; confidence capped at medium; the evidence marks unavailable signals |
| `stale-data` | A12 | Readings 12 minutes old: no new proposals, approval refused with the staleness reason; the "Data is 12 minutes old" banner state |
| `raced` | B1, B2 | The hero becomes busy during review: approval's re-check fails, nothing changed. A second variant or flag where a teammate already stopped it |
| `stop-failed` | B8 | Snapshot succeeds, stop fails: still running and still billing; snapshot kept; retry possible |
| `undo-failed` | B10 | Undo fails; the snapshot is safe |
| `reserved-and-spot` | B13, B14 | An unused-commitment finding with no dollar saving, and a spot instance with the price caution |
| `scratch-disk` | B7 | The hero has 340 GB on the scratch disk; the "will be erased" row |
| `budget-day` | C4, C5 | Spend at 95%: the budget finding proposes a graceful stop of the most expensive unprotected job, once with a known checkpoint and once without (two scenarios, or one with both jobs) |
| `no-budget` | C1 | No budget: no forecast |
| `on-track` | C2 | Under 80% and not forecast to reach the limit |
| `over-budget` | C6 | 100% reached, hard stop off: over by $12, nothing stopped |
| `paused` | D4 | Guardian paused |
| `automatic-overnight` | D5 | Automatic mode stopped the hero at 03:12; the undo window has passed; the done row and the notification |

Where a screen exists, its copy and numbers win. Where the edge-case map gives the text ("Over budget by $12. Nothing was stopped."), use it exactly. Every number must be consistent with the scenario's own budget and rates, derived the same way as Monday's.

## Open question you do not need to answer

Some screens show 12-hour times ("Wed 4:30 PM") and others 24-hour ("Wed 00:30"). The owner is deciding. Keep the format module 24-hour for now and do not add a 12-hour form.

## Definition of done

- Every contract change above is implemented and tested.
- Every scenario in the table exists, is listed by `listScenarios()`, and has a test for the state it produces.
- `npm run check` passes.
- No package added. Every file small and readable; `src/api/README.md` updated with the scenario list.

## Do not

- Do not commit, push or deploy.
- Do not edit anything outside `src/api/` and `src/features/`. In particular not `plan/`, `docs/`, `design/`, `src/components/`, `src/styles/`, `src/lib/`, `src/app/`. If the contract needs another change, stop on that point and report it.
- Do not build screens.
- Do not start or stop the dev servers.
- Do not invent agent behavior; report anything the plans do not answer.

## Report back

In plain English, for an owner who is a product designer learning frontend. Lead with anything that needs a decision.

1. What changed, and what you added, file by file in a few words.
2. Each decision you made and why.
3. Anything in the contract, plans or screens that disagreed, and what you did.
4. The Guardian settings fields you chose, for the contract.
5. Wording you had to write that no screen has.
6. For each scenario: its id, what it shows, and which screen it matches.
7. The final output of `npm run check`.
8. What you did not do or could not verify.
