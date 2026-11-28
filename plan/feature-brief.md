# Feature Brief: Cost Guardian

_Locked 2026-11-24. Research behind it: [feature-options.md](feature-options.md)_

## One-line summary
**Cost Guardian** is an AI agent inside a GPU cloud dashboard. It catches GPU money being wasted right now and stops future overspending. It explains its reasoning, asks before acting, and every action can be checked and, where possible, undone.

## The problem
- Rented GPUs cost the same whether they're working or idle, and most companies' GPUs are busy half the time or less.
- People forget running GPUs and storage, and overnight jobs run away. The bills are large and come as a surprise.
- Budget alerts fire after the money is spent and are easy to miss.
- No GPU cloud has a trusted agent built into its dashboard.

## Who it's for
| Persona | What they get from Cost Guardian |
|---|---|
| **Sam**, founder / CTO (primary) | No surprise bills, a forecast they can trust, a clear "money saved" number |
| **Maya**, ML engineer | Forgotten GPUs caught without losing work (snapshot first, undo after) |
| **Priya**, indie researcher | A hard spending limit that protects them overnight |
| **Dev**, platform engineer | Rules, protected resources and a full audit log |

## The feature: one agent, two capabilities
1. **Idle Watchdog (the hero flow):** detects idle or wasteful GPUs, shows the evidence and how confident it is, and proposes "snapshot, then stop" with the money saved. The user approves; undo is available for 10 minutes.
2. **Spend Guardrails (the second flow):** forecasts when a budget will run out, warns before it does, and proposes pausing work. The user sets the budget, the rules and the resources the agent must never touch.

Both use the same pattern: **Detect → Explain → Propose → Approve → Act → Undo → Log.**

Details: [agent-behavior.md](agent-behavior.md), [user-flows.md](user-flows.md), [data-contract.md](data-contract.md)

## Scope
### Must have
- Overview dashboard with a Cost Guardian summary: money at risk, money saved, open insights
- Idle Watchdog insight card: what it found, evidence, confidence, cost so far, savings per day
- "Why am I seeing this?" evidence view
- Review-and-approve panel: impact preview, a reversible / not reversible label, snapshot details
- Action progress, success, and a 10-minute undo window
- Dismiss or snooze an insight, with a reason ("it's actually busy")
- Spend forecast card ("You'll hit $500 at 2:40 AM")
- Budget-breach insight with an approval-based pause
- Guardrails settings: budget amount and period, warning and pause thresholds, protected resources
- Activity log: everything the agent saw, suggested and did, and who approved it
- Every state: loading, empty ("all clear"), error (e.g. the snapshot failed, so nothing was stopped)

### Should have (if time allows)
- An autonomy setting per action type: suggest only / ask first / act automatically
- The "You've approved this 5 times, automate it?" moment
- A savings scorecard: "Saved $X this month, 0 rollbacks"

### Not now
- Real backend or real GPUs (we use mock data built on real prices)
- A chat interface for the agent
- Other agent types (failed-job diagnosis, right-sizing at launch)
- Team roles and permissions, multi-cloud, mobile layout

### If Day 4 gets tight
Spend Guardrails shrinks to the forecast card plus an alert. The Idle Watchdog flow stays complete and polished.

## What success looks like at the demo
In under 2 minutes, someone watching should:
1. See money being wasted on the dashboard
2. Understand why the agent thinks so, and how sure it is
3. Approve a fix and see the savings
4. See that it can be undone and that everything is logged
5. See that a budget can't silently run away overnight

## Product name
**Embercore** (fictional, for the demo). Cost Guardian is its built-in agent. Locked 2026-11-24.
- Meaning: *ember* (GPUs run hot) + *core* (GPU cores), "the glowing heart of compute"
- Visual idea, to confirm with the moodboard: an ember-orange brand accent on the dark-first UI. Warning states then need their own distinct shade plus an icon.
- Checked by web search only (no exact match; "Ambercore Systems" is a small hardware firm). Do a trademark check before any public launch.

## Open questions for the owner
- **Moodboard:** visual direction for Day 2
