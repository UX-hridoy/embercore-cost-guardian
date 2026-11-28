# Cost Guardian: Agent Behavior Rules

_What the agent may do, must ask about, and must never do. The design and the simulated agent both follow these rules._

## 1. The core loop
**Detect → Explain → Propose → Approve → Re-check → Act → Undo → Log**

_Updated 2026-11-26 to match what a real platform can do. The reasoning is in [agent-how-it-works.md](agent-how-it-works.md); the cases are in [edge-cases.md](edge-cases.md)._

Every step is visible to the user. Nothing happens silently.

## 2. Autonomy levels
The user chooses one level per action type.

| Level | What the agent does | Default for |
|---|---|---|
| **Suggest only** | Shows the insight; the user acts themselves | Deleting storage |
| **Ask first** (default) | Proposes an action and waits for approval | Snapshot-and-stop, pausing a job |
| **Act automatically** | Acts within limits the user set, then reports and offers undo | Nothing by default; the user must turn it on |

"Act automatically" is never allowed for actions that can't be undone.

## 3. Action rules
| Action | Default level | Reversible? | Undo |
|---|---|---|---|
| Send an alert or notification | Automatic | n/a | n/a |
| Snapshot, then stop a GPU instance | Ask first | **Restartable** (files kept, running programs not) | One click within 10 minutes, while Embercore holds the same GPUs. After that, restart from the snapshot when GPUs are available |
| Gracefully stop a running job (budget) | Ask first | **Restartable** from the job's last checkpoint | Resume. Work since the last checkpoint is lost |
| Hard stop at the budget cap | Off; the user turns it on with an explicit rule | **Restartable**, same as above | Resume, which needs budget headroom or a raised cap |
| Delete idle storage | Suggest only, always | **No** | None. A red "not reversible" label; the user must type to confirm |

## 4. When the agent calls something "idle"
"% busy" alone can lie, so the agent combines several signals:

| Signal | Idle when |
|---|---|
| GPU utilization | Under 10% |
| GPU memory (VRAM) activity | Flat; not changing |
| CPU | Under 5% |
| Network traffic | Under 1 MB/s |
| Last user activity (login or API call) | More than 2 hours ago |

Power draw and the list of programs holding the GPU are shown as supporting evidence. They are not extra votes.

**Confidence** is a level counted from the signals. It is never shown as a percentage.

- **High:** all 5 signals agree for 2+ hours → the agent proposes action
- **Medium:** 3–4 signals agree → the agent proposes action with a visible caution note
- **Low:** only GPU utilization is low → the agent only mentions it and never proposes stopping
- **Capped at Medium** when the helper program (guest agent) is missing, because login and notebook activity can't be read

**Blockers.** The agent never proposes a stop, whatever the signals say, when:
- the resource is protected
- it is a serving endpoint
- a job is queued or scheduled on it
- someone logged in or ran notebook code in the last 30 minutes
- only some machines of a multi-machine job are quiet
- the machine started less than 30 minutes ago
- the data is older than 10 minutes

Blocked findings go to **Watching** with the reason.

**Capacity type.** Reserved (prepaid) capacity is reported as an unused commitment with no stop proposal, because stopping saves nothing. Spot capacity gets a caution that the price may differ on restart.

## 5. Spend forecast rules
- The forecast is based on the current burn rate (cost per hour of everything running), shown as "around [time] at the current rate". It is a straight line, recalculated every 5 minutes, and uses known job end times when the job system has them.
- Default thresholds: **warn at 80%**; **propose a pause at 95%**; **hard stop at 100% only if the user turned it on**.
- Every forecast shows what it's based on ("4 instances, $31.20/hour").

## 6. The agent must never
- Touch a resource marked **protected**
- Stop anything without taking a snapshot first, unless the user explicitly chooses "stop without snapshot"
- Act automatically on low-confidence findings
- Act automatically on anything that can't be undone
- Hide an action: every action appears in the activity log
- Say "will" when it means "might": it always states its confidence
- Call an action "reversible" without saying what is not restored
- Show a saving without "up to … if it stays idle"
- Act without re-checking fresh data first

## 7. Every insight must show
1. **What:** a plain-English headline ("3 H100s in training-cluster-2 look idle")
2. **Evidence:** the signals behind it, with values and time ranges
3. **Confidence:** high / medium / low, with the reason
4. **Money:** cost so far plus savings per day (or, for budgets, the forecast)
5. **Proposed action** and whether it can be undone
6. **Options:** approve, review details, snooze, dismiss with a reason, mark as protected

## 8. Learning from the user (simulated in the prototype)
- "Dismiss: it's actually busy" → idle findings for that resource are muted for 7 days. Nothing is trained; the user can un-mute
- After the user approves the same kind of action 5 times → the agent offers to automate it (Should have)
- Scorecard: money saved, actions taken, actions undone (Should have)

## 9. When things go wrong
| Situation | What the user sees |
|---|---|
| The machine became busy before the action started | "It became busy 40 seconds ago. Nothing was changed." The action is cancelled |
| A teammate already stopped it | "Already stopped by Priya 4 minutes ago." |
| The snapshot fails | "Snapshot failed, so nothing was stopped." Retry, or stop without a snapshot (a second confirmation explains there will be no safety copy of the disk) |
| Stopping fails | "Couldn't stop. The instance is still running." Retry; the error is in the log |
| Undo fails | "Couldn't restart: capacity unavailable." The snapshot is kept safe; retry |
| Data is stale | "Last updated 12 minutes ago." The agent won't propose actions on data older than 10 minutes |
