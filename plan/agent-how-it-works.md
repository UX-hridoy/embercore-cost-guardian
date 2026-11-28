# Cost Guardian: How the Agent Really Works

_For the team. Plain English. Written 2026-11-26. Status: **final.** The owner delegated these decisions on 2026-11-26._
_It explains what is under the hood, proves each behavior is buildable with today's technology, and lists what the agent cannot do._

Related: [agent-behavior.md](agent-behavior.md) (the rules) · [edge-cases.md](edge-cases.md) (what happens when things are not simple) · [data-contract.md](data-contract.md)

---

## 1. The honest one-line description

Cost Guardian is **a rules engine with an approval step and a safe executor**. It is not a mind that "understands" your work.

- **Rules engine:** a program that checks measurements against written rules ("GPU under 10% for 2 hours").
- **Approval step:** a person clicks before anything is changed.
- **Executor:** a program that runs a fixed list of steps (snapshot, stop) and checks each one worked.

Why we still call it an agent: it watches on its own, decides when to speak, prepares the action, and (if the user allows) acts within limits. That loop is what "agentic" means. The intelligence is in good rules and honest explanations, not in a mysterious model.

### Where a language model is used, and where it is not
| Job | Done by | Why |
|---|---|---|
| Deciding if something is idle | **Rules and arithmetic** | Must be repeatable and explainable. The same inputs always give the same answer |
| Confidence (high / medium / low) | **Rules** (counting which signals agree) | It is a level, not a percentage. We never show "94% sure" because no honest number like that exists |
| Money figures and forecast | **Arithmetic** on metering data | A language model must never produce a dollar amount |
| Running the action | **Fixed workflow** | Never improvised |
| The plain-English headline and explanation | **Templates** filled with facts. A language model is optional, only to make wording smoother | If used, it may only rephrase facts it was given; numbers are inserted by code |

So the product works with **no language model at all**. This is the safest claim we can make to engineers, and it is true.

---

## 2. The pipeline, step by step

```
Collect → Store → Evaluate → Explain → Propose → Approve → Re-check → Act → Verify → Log
```

| Step | What happens | How often |
|---|---|---|
| **Collect** | Measurements are read from each machine and from Embercore's own systems | Every 30–60 seconds |
| **Store** | Saved in a time-series database (a database built for "value at time" data) | Continuous |
| **Evaluate** | Rules run over the last hours of data for every resource | Every 5 minutes |
| **Explain** | A finding is created with its evidence and a confidence level | When a rule matches |
| **Propose** | An action is attached, if the rules allow one | Same moment |
| **Approve** | A person reviews and clicks | Human speed |
| **Re-check** | Just before acting, the rules run once more on fresh data. If the machine became busy, the action is cancelled | 1–2 seconds |
| **Act** | The fixed steps run, one at a time | Minutes |
| **Verify** | Each step is confirmed before the next starts | During the action |
| **Log** | Every step above is written to the activity log | Always |

---

## 3. Where the data comes from

Embercore is the cloud provider, so it owns the machines and the billing system. That is what makes this feasible.

| Signal | Real source | Notes |
|---|---|---|
| GPU utilization (% of time the GPU is computing) | NVIDIA's own monitoring tool (DCGM, the standard in data centers) | Industry standard |
| GPU memory in use (VRAM) | Same tool | Memory can stay "full" while nothing is happening, so we look at whether it **changes** |
| GPU power draw (watts) | Same tool | A strong cross-check: an idle H100 draws a fraction of its working power |
| CPU, network, disk activity | The machine's operating system, or the host it runs on | Standard |
| Which programs hold the GPU | Same NVIDIA tool lists the processes | Tells us "a notebook is holding 12 GB and doing nothing" |
| Last login (SSH session) | A small helper program inside the machine (a "guest agent"), pre-installed in Embercore images | See limit below |
| Notebook activity | Jupyter (the common notebook tool) reports when a notebook last ran code | Real, used by existing auto-shutdown tools |
| Job status (queued, running, finished) | Embercore's job system, if the user launched the work as a job | Unknown if they started it by hand |
| Console and API calls | Embercore's own audit log | Exact |
| Price, capacity type, spend so far | Embercore's metering and billing system | Exact and near real time, because we are the provider |

### The important limit: the guest agent
Some signals (login, notebook activity, process list) need a small helper program running **inside** the customer's machine. Customers using their own custom image may not have it.

**Rule:** when the helper is missing, the agent says so ("Limited signals: login activity unavailable") and confidence can never be higher than **Medium**. This becomes a visible state in the UI.

---

## 4. How "idle" is decided

### The five signals (unchanged)
GPU utilization under 10% · VRAM not changing · CPU under 5% · network under 1 MB/s · no user activity for 2+ hours.

Power draw and the process list are **supporting evidence** shown in the details, not extra votes.

### New: blockers (things that stop a proposal no matter what the signals say)
The agent **never proposes a stop** when any of these is true:

| Blocker | Why |
|---|---|
| The resource is protected | Existing rule |
| It is a serving endpoint (an app answering live requests) | Quiet at night is normal. Stopping it breaks a product |
| A job is queued or scheduled to run on it | It is waiting, not forgotten |
| Someone is logged in or ran notebook code in the last 30 minutes | A person is there |
| Only some machines of a multi-machine job are quiet | Stopping one can kill the whole job |
| The data is older than 10 minutes | Existing rule |
| The machine started less than 30 minutes ago | It may still be loading data or a model |

Blocked findings appear under **Watching** with the reason, never under **Needs you**.

### Thresholds are starting values
The numbers (10%, 2 hours, 1 MB/s) are sensible defaults based on how existing idle shutdown tools work. A real product would tune them on real customer data and let teams change them. We say this openly.

### "Learning" from the user, stated honestly
When a user dismisses a finding as "actually busy", nothing is trained. The agent simply **mutes idle findings for that resource for 7 days** and records it. That is real, simple and predictable.

---

## 5. What "Snapshot & stop" really does

| Step | What really happens | Realistic time |
|---|---|---|
| 1. Re-check | Rules run on fresh data | Seconds |
| 2. Snapshot | A copy of the machine's **persistent disk** is saved | From under a minute to 10+ minutes, depending on how much data changed |
| 3. Stop | Programs get a stop signal and a short grace period, then the machine shuts down and billing for GPUs ends | 1–2 minutes |
| 4. Hold | Embercore keeps the same GPUs reserved for the customer for 10 minutes | 10 minutes |
| 5. Release | The GPUs go back to the shared pool | Instant |

### Three truths the UI must not hide
1. **A snapshot saves files, not running programs.** Anything held only in memory (a loaded model, an unsaved notebook variable) is gone after a restart. For a truly idle machine this is usually nothing, but we must say it.
2. **Undo is only guaranteed for 10 minutes**, because that is how long we hold the GPUs. After that, a restart depends on GPUs being available, and popular types sell out.
3. **Scratch disks are not kept.** Some machines have a fast temporary disk that is erased on stop. The agent can see whether one is attached and how much is on it, and must warn.

Storage is not free either: the snapshot and the stopped disk keep costing a small amount per day. The saving we show is **net** of that.

---

## 6. How the money is calculated

| Figure | Formula | Honesty rule |
|---|---|---|
| Wasted so far | idle time × GPUs × price per GPU hour | Exact, from metering |
| Saving per day | hourly price × 24, minus storage cost | Labelled "**if it stays idle**". It is a ceiling, not a promise |
| Burn rate | Sum of hourly prices of everything running now | Exact |
| Forecast | budget left ÷ burn rate = hours until the limit | Shown as "**around 2:40 AM at the current rate**", with what it is based on |

Capacity type changes the answer:
- **On-demand** (pay as you go): stopping saves the full price.
- **Reserved** (prepaid): stopping saves **nothing**. The agent reports the idle time as unused commitment and proposes no stop.
- **Spot** (cheap, can be taken back): stopping saves money, but the same price is not guaranteed on restart. Shown as a caution.

The forecast is a straight line, on purpose. It is simple, explainable, and what most budget tools do. It gets recalculated every 5 minutes, and it also uses known job end times when the job system has them.

---

## 7. How "Pause a job" really works (budget flow)

There is no magic pause button for a GPU program. A real pause is a **graceful stop**:

1. The job gets a stop signal and a grace period (for example 5 minutes) to save its progress. Spot machines on every cloud work this way.
2. The machine stops. Billing for GPUs ends.
3. On resume, the job restarts **from its last checkpoint** (a save point the user's own code writes).

So progress since the last checkpoint is lost. The agent shows the last checkpoint time **only if the user told Embercore where checkpoints are saved**. If not, it says: "Guardian can't see this job's save points. Work since its last save will be lost."

---

## 8. What the agent cannot do (say this to the team clearly)

- It cannot know **why** a GPU is quiet or whether the work matters. It sees measurements, not intent.
- It cannot save a running program's memory.
- It cannot guarantee a restart after the 10-minute hold.
- It cannot see inside machines without the helper program.
- It cannot predict spend changes it has no data for (a teammate about to launch 8 GPUs).
- It does not improve itself. Rules change only when people change them.

---

## 9. Feasibility verdict

| Behavior | Buildable today? | Depends on |
|---|---|---|
| Collecting the signals | **Yes**, standard tooling | Guest agent for 3 of them |
| Idle rules, blockers, confidence | **Yes**, plain logic | Tuning thresholds on real data |
| Exact waste and burn rate | **Yes** | Provider metering (we are the provider) |
| Straight-line forecast | **Yes** | Nothing special |
| Snapshot, stop, restart | **Yes**, every cloud has these | Snapshot time varies |
| 10-minute undo guarantee | **Yes, as a business decision** | Embercore accepts holding GPUs unpaid for 10 minutes |
| Graceful job pause | **Yes** | The user's code saving checkpoints |
| Automatic mode | **Yes** | Same pipeline without the click; high confidence only |
| "Understanding" the workload | **No**, and we don't claim it | n/a |

Confidence in this document: these are well-established mechanisms in cloud infrastructure. Exact thresholds and timings are starting values that a backend engineer should confirm against the real platform.

---

## 10. Changes this causes (approved 2026-11-26)

| # | Today | Proposed | Why |
|---|---|---|---|
| 1 | Label "Reversible" | "**Restartable.** Files are kept. Running programs are not." plus the 10-minute hold | Truth 1 and 2 above |
| 2 | "Saves $215.28/day" | "Saves up to $215.28/day if it stays idle" | It is a ceiling |
| 3 | "You'll reach $500 at 2:40 AM" | "Around 2:40 AM at the current rate" | No false precision |
| 4 | "Pause job · Job progress is saved" | "Stops the job gracefully. Resumes from its last checkpoint" | Section 7 |
| 5 | The agent "learns" from dismissals | "Muted for 7 days" | Section 4 |
| 6 | Three steps in the panel | Add "Re-check it's still idle" as step 1 | Prevents stopping a machine that just woke up |
| 7 | Five signals only | Add the blockers list | Removes the worst false alarms |
