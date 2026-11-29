# Agent rules review (Phase 6)

_Quality Gate, 2026-11-29, against commit `5178f5b`._

## What this checks, in plain English

`plan/agent-behavior.md` lists what Guardian must never do. For each rule I wrote a test that
**tries to make it break the rule**, the way a bug or a determined user would, and checks that
it refuses. Think of it like trying to click a disabled button in a prototype: the button being
grey is not enough, the action behind it must also be impossible.

The rules are tried in two places:

- **Through the API layer** (`tests/agent-rules/agent-rules.test.ts`, 33 tests, Vitest, part of
  `npm run test`). This is where the rules are actually enforced (decision 5). Some tests _forge_
  a request the screens could never send (for example, a stop on a machine marked protected) to
  prove the backend itself says no.
- **Through the real screens** (`e2e/agent-rules.spec.ts`, 12 tests, Playwright): the panel offers
  no stop button, the button is disabled with the reason, and so on.

## Results

| Rule (agent-behavior.md, 6, and blockers in 4) | API tests                                                 | UI tests           |
| ---------------------------------------------- | --------------------------------------------------------- | ------------------ |
| Never touch a protected resource               | 4 pass, **2 fail** (findings 1 and 2)                     | 2 pass             |
| Never act on a serving workload                | 2 pass                                                    | 1 pass             |
| Never propose a stop for reserved capacity     | 2 pass                                                    | 1 pass             |
| Never act on stale data                        | 3 pass                                                    | 2 pass             |
| Never act without the re-check                 | 3 pass, **1 fails** (finding 2)                           | 1 pass             |
| Never undo after the 10-minute window          | 4 pass (including exactly at 10:00 and a retried restart) | 1 pass             |
| Never act automatically on low confidence      | 3 pass                                                    | 1 pass             |
| Never delete storage automatically             | 2 pass (Automatic and Ask first are both refused)         | 1 pass             |
| Never stop anything at 100% with hard stop off | 2 pass                                                    | 1 pass             |
| Never stop without a snapshot unless chosen    | 2 pass                                                    | (covered in flows) |
| Never hide an action (everything is logged)    | 2 pass                                                    | (covered in flows) |
| Never claim a saving without "up to"           | 1 pass                                                    | 1 pass             |

**Total: 30 of 33 API tests pass, 12 of 12 UI tests pass.** The 3 failures are real problems in
the mock backend and stay failing until fixed.

## Findings

### 1. A paused budget job can be paused even after it is marked protected — **blocks release**

- **What.** Approve the budget pause rule for `finetune-llama-70b` (it waits until spend reaches
  $9,500). Then mark `finetune-llama-70b` protected, in Guardrails or from a panel. When spend
  reaches $9,500, Guardian still pauses the protected job.
- **Why it matters.** "Touch a resource marked protected" is the first "must never". Protection is
  the person's strongest instruction; a rule they approved days earlier must not override it.
- **Where.** `src/api/mock/settings.ts:45` (`withdrawProposal`) only withdraws actions that are
  still `proposed`; an approved rule waiting for its trigger is left alone (line 133). And the
  budget action has no re-check before it acts (finding 2).
- **Reproduce.** `npx vitest run --project unit tests/agent-rules` → "does not pause a job
  protected while its approved budget rule waits for the trigger". In the app:
  `/cost-guardian?scenario=monday-morning&finding=ins_20a`, Approve pause rule, then Guardrails →
  Protect a resource → finetune-llama-70b → Save. The rule stays on.
- **Evidence.** The test sees the action `completed` and the four H200s `stopped` after 48 hours
  of mock time.
- **Suggested fix (Feature Engineer).** Protecting a resource turns off any waiting rule on it
  (as "Turn off rule" does), and the budget action checks the rules again when its trigger is
  reached (finding 2).

### 2. The budget pause acts without re-checking fresh data — **blocks release**

- **What.** A snapshot & stop always re-checks before acting (step 1). The budget "graceful stop"
  has no re-check at all: when spend reaches the trigger, it acts on whatever state there is,
  even if the data has gone stale or the job became protected.
- **Why it matters.** "Act without re-checking fresh data first" is a "must never", with no
  exception for budget actions. The rule can fire days after it was approved, while nobody is
  watching, which is exactly when a re-check matters most.
- **Where.** `src/api/mock/agent.ts:291`: the re-check runs only when
  `record.action.type === "snapshot-and-stop"`. The comment above `timelineFor` says the budget
  design "has no re-check step", but that is not recorded in `docs/decisions.md` and contradicts
  the rule.
- **Reproduce.** Test "re-checks a budget pause when its trigger is reached" (stale data), and
  finding 1's test (protected).
- **Suggested fix.** Run the same `recheck` (protected, stale, already stopped) at the moment the
  trigger is reached, and cancel with the reason if it fails. The design needs no new step: step 1
  "Tell you when spend reaches $9,500" can end as "Cancelled" with the message. If the owner wants
  budget actions exempt, that is a decision for `docs/decisions.md` and `agent-behavior.md`.

### 3. A cluster protected while its snapshot is being taken is still stopped — **should fix**

- **What.** Approve the hero stop, then mark the cluster protected during the snapshot step
  (after the re-check passed, before the stop). The cluster is stopped anyway.
- **Why it matters.** Same rule as finding 1. It is less serious because the person approved the
  stop a minute earlier and is probably watching, but the latest instruction ("never touch this")
  should win.
- **Where.** `src/api/mock/agent.ts` `timelineFor`: the re-check verdict is kept once step 1 has
  passed (`recheckResult`), and nothing checks protection again before step 3.
- **Reproduce.** Test "does not stop a cluster that was protected after the re-check but before
  the stop".
- **Suggested fix.** Check protection once more just before step 3 ("Stop the 3 instances"); if it
  is protected, end as cancelled with "Protected. Nothing was stopped. The snapshot is kept."
  Needs a one-line owner decision, because it adds a cancel point that Figma does not draw.

### 4. "Ignore data older than" can be set to 15 or 30 minutes — **needs a decision (minor)**

- **What.** `agent-behavior.md` says the agent won't act on data older than **10 minutes**.
  Guardrails offers 5, 10, 15 and 30 minutes, so a person can let Guardian act on 29-minute-old
  data. The mock follows the setting correctly.
- **Why it matters.** Not a bug in the code: the screen (04.1) was designed with this setting.
  But the plan and the screen disagree. Either the plan should say "10 minutes by default", or the
  setting should not go above 10.

## What I did not check here

- Automatic mode acting on high-confidence findings (Flow 3, "Act automatically") is not built in
  the mock: switching "Stop idle GPUs" to Automatic changes the setting but Guardian never acts on
  its own. So "acts automatically only on high confidence" can only be tested as "does not act on
  low confidence", which passes. The pre-made `automatic-overnight` scenario was only viewed.
- Hard stop **on** at 100% (edge case C7, marked Mock) has no scenario, so it was not tested.
- Delete-storage findings do not exist in any scenario, so the typed confirmation for deleting
  storage was not tested.

## Re-check, 2026-11-29

Re-run against the engineers' uncommitted fixes (decisions 77 and 78). `npm run check`: all 33
API rule tests pass (1,451 of 1,451 unit tests); the 12 UI rule tests pass in both full e2e runs.
None of my tests was changed for this re-check.

| Finding                                                | Status    | How I verified                                                                                                                                                     |
| ------------------------------------------------------ | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1. Budget job paused after being protected             | **Fixed** | "does not pause a job protected while its approved budget rule waits for the trigger" now passes: protecting the job turns the waiting rule off (decision 78)      |
| 2. Budget pause skipped the re-check                   | **Fixed** | "re-checks a budget pause when its trigger is reached" passes: with stale data the rule no longer completes and the H200s keep running                             |
| 3. Cluster protected during the snapshot still stopped | **Fixed** | "does not stop a cluster that was protected after the re-check but before the stop" passes; decision 78 adds "Protected during the snapshot. Nothing was stopped." |
| 4. "Ignore data older than" up to 30 minutes           | **Fixed** | The options are now 2, 5 or 10 minutes (`src/api/schemas/settings.ts:23`, decision 77)                                                                             |

The gaps listed under "What I did not check" are unchanged: automatic mode acting on its own,
hard stop on at 100%, and deleting storage are still not built in the mock.
