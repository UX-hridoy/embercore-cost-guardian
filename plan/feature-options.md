# Day 1: Research Summary and Feature Options

_2026-11-23. Sources: [domain-basics](../research/domain-basics.md), [users-and-pain-points](../research/users-and-pain-points.md), [competitors](../research/competitors.md)_

## What we learned, in five points
1. **Idle GPUs are the biggest money leak.** A rented GPU costs the same whether it's working or not. About 79% of companies running AI say their GPUs are busy half the time or less. One 8× H100 machine left on overnight costs about $260–470.
2. **Bills arrive too late.** Budget alerts fire after the money is spent. Real stories include an £11,550 overnight bill despite a £5 alert, and $840 of "zombie" A100 time despite a sleep timer.
3. **Users want help from an agent, but with control.** In Pulumi's survey of 510 engineers, 62% require approval before an agent changes anything, and only 19% let agents act on their own. Trust comes from explanations, approvals, undo, limits and a record of everything done.
4. **Nobody has built this yet.** No GPU cloud (RunPod, Lambda, CoreWeave and others) has a trusted AI agent inside its own dashboard. Undo and "build trust over time" are almost missing across infrastructure tools.
5. **"% busy" can lie.** A GPU can show 100% busy while doing about 39% of its real work. A good agent must look at several signals and say how confident it is.

## Feature options

### Option A: Cost Guardian (recommended)
An agent that watches running GPUs and spending. It spots waste (idle GPUs, oversized GPUs, forgotten storage, runaway spend), explains why with evidence and a confidence level, and proposes a fix with the money saved. The user approves, and the fix can be undone.
- **For:** Sam (founder watching the budget), Maya (ML engineer), Priya (indie researcher)
- **Evidence:** strongest of all the options
- **Mock-friendly:** very. Costs and utilization are easy to simulate convincingly.
- **Whitespace:** hits 4 of the 6 gaps (an agent in the dashboard, cost shown at decision time, undo, trust that grows over time)
- **Risk:** stopping a GPU that was actually busy. We handle that with confidence levels, "snapshot, then stop", and undo.

### Option B: Failed-Job Investigator
When a training job fails, the agent reads the logs and metrics, explains the likely cause in plain English and suggests a fix.
- **For:** Maya, Dev (platform engineer)
- **Evidence:** medium
- **Risk:** a confident but wrong diagnosis (the research shows errors are often "symptoms, not causes"). Realistic logs are also harder to mock, and the value is harder to show in a demo.

### Option C: GPU Right-Sizing Advisor
Before launch, the agent recommends the right GPU and size for the job, with a cost estimate and a check that it will fit in memory.
- **For:** Maya, Priya
- **Evidence:** medium
- **Risk:** it's closer to a smart form than an agent: one-time advice, not ongoing action. It's less impressive as an "agentic" feature.

## Recommendation: Option A, Cost Guardian
It has the strongest evidence, the clearest value ($ saved), the biggest whitespace, and works best with mock data. Option C's estimate can become a small "nice to have" inside it later.

### Draft scope (to confirm)
**Must have (the hero flow):**
1. The agent detects an idle or wasteful cluster and shows an insight card: what it found, the evidence (GPU, CPU, network, last activity), a confidence level, and $ wasted so far plus $ saved per day
2. "Snapshot, then stop" with a preview of the impact and an approval step
3. An undo window after the action, with a clear "reversible / not reversible" label
4. An activity log: everything the agent saw, suggested and did, and who approved it
5. Guardrails: a spending cap and protected resources the agent must never touch

**Should have:**
- An autonomy setting per action type: suggest only, ask for approval, or act automatically
- A "you've approved this 5 times, automate it?" moment
- A savings scorecard ("saved $X this month, 0 rollbacks")

**Not now:** real backend, other agent types, team permissions, multi-cloud, chat interface
