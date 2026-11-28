# Cost Guardian: User Flows and Screens

## Screens
| # | Screen | Purpose | Designed in Figma? |
|---|---|---|---|
| 1 | **Overview dashboard** | Running GPUs, spend today, burn rate, the Cost Guardian summary and open insights | **Yes (key screen)** |
| 2 | **Insight review panel** (a side panel over screen 1) | Evidence, confidence, impact preview, approve | **Yes (key screen: the hero moment)** |
| 3 | **Activity log** | Timeline of everything the agent saw, suggested and did | Built in code from components |
| 4 | **Guardrails settings** | Budget, thresholds, protected resources, autonomy levels | **Yes (key screen)** |
| 5 | **Instances list** | All running GPU instances, with Guardian badges | Built in code from components |

---

## Flow 1: Idle Watchdog (the hero flow)

**Starting point:** Sam opens the dashboard on Monday morning.

1. **Dashboard:** the Cost Guardian summary shows "**$214 wasted since Friday · 1 action ready**"
2. **Insight card:** "3 H100s in `training-cluster-2` look idle · High confidence · $214 so far · save up to $215.28/day" with buttons **[Review]**, **[Snooze]**, **[Dismiss]**
3. **Review panel** (slides in from the right):
   - **Evidence:** small charts for GPU 4%, CPU 2%, network 0.1 MB/s, last login 9 hours ago
   - **Confidence:** High, because all 5 signals have agreed for 24 hours
   - **Impact preview:** what stops (3 GPUs), what's kept (an 80 GB snapshot, costing $0.40/day to store), money saved (up to $215.28/day if it stays idle), what is not kept (programs in memory; scratch disk data if any)
   - **Label:** "Restartable. Files are kept; running programs are not. Undo is guaranteed for 10 minutes; after that, restart when GPUs are available"
   - Buttons: **[Snapshot & stop]**, **[Cancel]**
4. **Progress:** Re-checking… → Snapshotting… → Stopping… → Done (each step visible)
5. **Success:** "Stopped. Saving up to $215.28/day." A toast offers **[Undo · 9:58 left]**
6. **Activity log:** a new entry: "Guardian proposed · Sam approved · Snapshot created · 3 instances stopped"
7. **Dashboard updates:** money at risk goes down and money saved goes up

**Other paths:**
- **Dismiss → "It's actually busy"** → the card disappears, the log records it, and the resource is muted for 7 days
- **Snooze** → choose 1 hour, 1 day or 1 week → the card hides until then
- **Mark as protected** → the agent never flags this resource again; this is shown in Guardrails
- **Medium confidence** → the card shows a caution note: "Network activity is low but not zero. Check before stopping."
- **Snapshot fails** → "Nothing was stopped" → **[Retry]**, or **[Stop without snapshot]** with a second confirmation
- **Undo** → "Restarting from snapshot…" → "Restored." Logged.
- **Empty state** → "All clear. Guardian is watching 12 instances." The last check time is shown.

---

## Flow 2: Spend Guardrails

**Part A: Setup** (first time, or from Settings)
1. Guardrails settings → **Set a budget**: amount ($10,000), period (monthly), scope (project)
2. **Rules:** warn at 80%, propose a pause at 95%, hard stop at 100% (off by default; turning it on shows an explanation)
3. **Protected resources:** pick instances the agent must never touch (e.g. `prod-inference`)
4. Save → confirmation, and the dashboard shows a new forecast card

**Part B: In action**
1. **Forecast card** on the dashboard: "$8,240 of $10,000 used · At the current rate you'll reach $10,000 **around Wednesday 4:30 PM**" (based on 4 instances at $31.20/hour)
2. At 80% → a warning insight: "You'll reach your budget in about 2 days" → **[Review]**
3. **Review panel:** which jobs are driving the cost, the proposed action ("Gracefully stop `finetune-llama-70b` at $9,500"), and the impact ("Keeps you under budget · Resumes from its last checkpoint, saved 12 min ago")
4. **[Approve pause rule]** → confirmation → logged
5. When the rule triggers → the job is paused → a notification and an **[Resume]** option → logged
6. **Other paths:** raise the budget instead; dismiss; the job is protected, so the agent can only warn

---

## Flow 3: Building trust (Should have)
1. After Sam has approved "snapshot & stop idle GPUs" 5 times → a prompt: "**You've approved this 5 times. Let Guardian do it automatically?**" with conditions (high confidence only, never protected resources, always with undo)
2. Turn it on → the autonomy setting changes to "Act automatically" for that action → logged
3. **Scorecard** on the dashboard: "Saved $1,240 this month · 14 actions · 0 undone"

---

## Components these flows need (input for the design system)
Insight card · Confidence badge · Evidence metric with a small chart · Impact preview · Reversible / not reversible label · Approval panel (side sheet) · Progress steps · Toast with an undo timer · Activity log item · Forecast card with a progress bar · Budget input · Threshold slider · Toggle · Resource picker · Status badge · Stat tile · Data table · Empty state · Error banner · Button · Navigation sidebar · Top bar
