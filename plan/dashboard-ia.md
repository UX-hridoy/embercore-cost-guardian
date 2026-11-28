# Cost Guardian Dashboard: Information Architecture

_**Approved by the owner on 2026-11-25.** This defines what is on the main dashboard and in what order. It says nothing about the look; the look comes from the moodboard._

## The idea in one line
One agent, one dashboard, two jobs: **Idle Watchdog** catches waste happening now, and **Spend Guardrails** prevents overspending in the future. Both feed one shared decision queue and one shared trust layer.

## The five questions the dashboard answers, in this order
| # | The user's question | Answered by | Which problem |
|---|---|---|---|
| 1 | Am I losing money right now? | Summary strip, Idle Watchdog zone | Idle Watchdog |
| 2 | Will I overspend? | Summary strip, Spend Guardrails zone | Spend Guardrails |
| 3 | What should I do about it? | Decision queue | Both |
| 4 | Can I trust the agent? | Evidence, confidence, reversibility, guardrails | Both |
| 5 | What has it already done? | Activity and savings | Both |

## Structure

### 0. Frame (always visible)
- **Navigation:** Overview, Instances, **Cost Guardian** (this dashboard), Guardrails, Activity, Billing, Settings
- **Scope:** project switcher (for example `llm-research`) and time range (24 h, 7 d, this month)
- **Agent status:** on or paused, how many instances it watches, time of last check, data freshness

### 1. Summary strip: "Am I OK?" at a glance
| Metric | Source |
|---|---|
| Wasted right now (amount so far, rate per hour, number of idle GPUs) | Idle Watchdog |
| Budget status (spent of limit, % used, forecast time it runs out) | Spend Guardrails |
| Saved this month (amount, actions taken, actions undone) | Both |
| Burn rate (cost per hour, instances running) | Context |

### 2. Decision queue: "Needs your decision"
One list for findings from both problems, sorted by money at stake. Each item shows:
- What was found, in one plain sentence
- Which problem it belongs to (idle or budget)
- Confidence (high, medium, low)
- Money: cost so far and saving, or the forecast
- Recommended action and whether it is reversible
- Actions: **Review** (primary), Snooze, Dismiss with a reason

Filters: Needs you · Watching (low confidence, no action proposed) · Done

### 3. Idle Watchdog zone: waste happening NOW
- **Fleet view:** every GPU as one unit, by state: idle, light, busy, stopped, protected. The idle ones stand out.
- **Idle finding detail** (for the selected cluster):
  - Resource: cluster, GPU type and count, project, region, owner, price per hour
  - Timeline: when work stopped, how long it has been idle
  - Evidence: the 5 signals (GPU utilization, GPU memory, CPU, network, last activity), each with value, threshold and verdict
  - Money: wasted so far, saving per day
- **Actions:** Snapshot and stop · Snooze · Dismiss ("it's actually busy") · Mark as protected

### 4. Spend Guardrails zone: overspending in the FUTURE
- **Budget meter:** spent, limit, forecast for the rest of the period, threshold marks (warn 80%, pause 95%, cap 100%)
- **Forecast:** "At this rate you reach the limit at [time]", with the basis (burn rate, number of instances)
- **Cost drivers:** the top jobs or instances pushing spend, with their share
- **Active rules:** warn, propose pause, hard stop (on or off), and the protected resources
- **Actions:** Review pause rule · Raise budget · Edit guardrails

### 5. Trust layer (shared by both)
- **Review panel** (opens from any finding): evidence → impact preview (stops, keeps, saves) → steps → approve
- **Undo window:** 10-minute countdown after an action
- **Activity:** recent entries (who, what, when, effect), link to the full log
- **Autonomy:** per action type: suggest only, ask first, act automatically
- **Savings scorecard:** saved, actions, undone

### 6. States every zone must handle
All clear (nothing found) · Loading · Stale data (the agent proposes nothing) · Error (for example, snapshot failed and nothing was stopped) · Medium and low confidence · Agent paused

## Screens this IA produces
| Screen | Type | Contains |
|---|---|---|
| **Cost Guardian dashboard** | Main page | Sections 0 to 4, plus recent activity |
| **Review panel** | Side panel over the dashboard | Section 5: evidence, impact, steps, approve |
| **Action in progress and done** | States of the panel, plus the undo toast | Steps, result, undo |
| **Guardrails settings** | Page | Budget, thresholds, protected resources, autonomy |
| **Activity log** | Page | Full audit trail with filters |

## Layout priority (for the designer)
1. The hero is whichever problem is most urgent right now. With an idle cluster burning money, that is the Idle Watchdog finding.
2. The summary strip and the decision queue sit above the fold.
3. The two zones sit side by side or stacked, each clearly labeled as NOW or FUTURE.
4. The trust layer is never hidden: confidence and reversibility appear wherever an action is offered.

## Layout decisions (approved 2026-11-25)
1. The two zones sit **side by side** on one page, labeled NOW and FUTURE.
2. The **fleet view** is the hero, with the top finding pinned to it.
3. **Guardrails settings** is a separate page; the dashboard shows a short summary of the active rules.

## Mind map
FigJam board (Design Monks team): https://www.figma.com/board/hVpLfi0Q4BXlijV7JwCiDm
