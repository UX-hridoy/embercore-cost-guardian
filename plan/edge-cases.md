# Cost Guardian: Edge Case Map

_Written 2026-11-26. Status: **final.** The owner delegated these decisions on 2026-11-26._
_Every case has one decision. How the agent works is explained in [agent-how-it-works.md](agent-how-it-works.md)._

**The "Build" column**
- **Design** = gets its own state or screen in Figma and in the prototype
- **Mock** = no new design; shown through a mock data scenario using existing components
- **Doc** = decided and written down, but not built in these 3 days

---

## A. Is it really idle? (Idle Watchdog, detection)

| # | Case | What the agent does | What the user sees | Build |
|---|---|---|---|---|
| A1 | All 5 signals idle for 2+ hours | Proposes snapshot & stop | High confidence finding in "Needs you" | Done |
| A2 | 3–4 signals agree | Proposes, and names the signal that disagrees | Medium badge plus a caution line: "Network is not quiet: 4 MB/s" | **Design** |
| A3 | Only GPU utilization is low | No proposal | Low badge, in "Watching": "GPU is quiet but CPU is busy. Probably preparing data." | **Design** |
| A4 | Quiet GPU, but a job is queued or scheduled on it | Blocked | Watching: "Waiting for a queued job" | Mock |
| A5 | Serving endpoint, quiet at night | Blocked. Never proposes a stop | Watching: "Serving endpoint. Low traffic is normal." | Mock |
| A6 | Someone logged in or ran notebook code in the last 30 min | Blocked | Watching: "Maya was active 12 minutes ago" | Mock |
| A7 | A notebook holds GPU memory but has run nothing for hours | Counts as idle (this is the classic forgotten notebook) | Evidence row: "1 notebook holding 12 GB, last ran code 9 hours ago" | **Design** (evidence row) |
| A8 | Multi-machine job, only some machines quiet | Blocked | Watching: "2 of 4 nodes are quiet. Part of a running job." | Mock |
| A9 | Whole multi-machine cluster idle | Proposes for the whole cluster as one action | One finding, not four | Done |
| A10 | Machine started under 30 minutes ago | Blocked | Nothing yet | Doc |
| A11 | Helper program (guest agent) missing | Confidence capped at Medium | "Limited signals: login activity unavailable" in the evidence table | **Design** |
| A12 | Data older than 10 minutes | No new proposals; existing ones lose their action button | Amber "Data is 12 minutes old" banner; primary button disabled with the reason | **Design** |
| A13 | No data at all for a machine | Not judged | Watching: "No measurements received" | Doc |
| A14 | Idle on a schedule (every night 8 PM to 8 AM) | Treated like any idle finding; the pattern is mentioned | Extra line: "Idle most nights. Consider a schedule." (text only, no schedule feature) | Doc |
| A15 | User dismissed as "actually busy" | Muted for that resource for 7 days | Row moves to Done: "Muted until 3 Dec". Can be un-muted | Mock |
| A16 | Snoozed finding becomes busy again | The finding closes itself | Done: "Resolved on its own: became busy" | Mock |
| A17 | Protected resource is idle | Reports, never proposes | Watching, with a shield icon: "Protected. Guardian will not act." | **Design** |

## B. Stopping safely (Idle Watchdog, action)

| # | Case | What the agent does | What the user sees | Build |
|---|---|---|---|---|
| B1 | Machine became busy between review and approval | Re-check fails; action cancelled; nothing touched | Step 1 "Re-check" fails: "It became busy 40 seconds ago. Nothing was changed." | **Design** |
| B2 | A teammate already stopped it | Action cancelled | "Already stopped by Priya 4 minutes ago" | Mock |
| B3 | Two people approve at once | First wins; second gets B2 | Same as B2 | Doc |
| B4 | Snapshot fails | Nothing stopped | Built ("Snapshot Failed" screen) | Done |
| B5 | User picks "Stop without snapshot" | Requires a second, explicit confirmation | Dialog: the disk stays attached, but there is no safety copy if it is damaged later. Red confirm button. No typing: the disk is not deleted, so a typed confirmation would overstate the risk | **Design** |
| B6 | Large disk, snapshot will take long | Estimates from the amount of changed data | Step shows "about 8 minutes"; the panel can be closed, progress continues in the toast | Mock |
| B7 | Scratch disk with data on it | Warns before approval | "What will change" row in amber: "340 GB on the scratch disk will be erased" | **Design** |
| B8 | Stop fails after a good snapshot | Machine keeps running; snapshot kept | "Couldn't stop. Still running and still billing." Retry | **Design** |
| B9 | Undo within 10 minutes | Restarts on the held GPUs | "Restarting…" then "Running again". Note: "Programs were not restored" | **Design** |
| B10 | Undo fails | Snapshot kept safe | "Couldn't restart. Your snapshot is safe." Retry | Mock |
| B11 | Restart after the 10-minute hold | Depends on availability | Done row says: "Restart from snapshot when H100s are available" | Mock |
| B12 | User closes the browser mid-action | The action continues on the server | On return, the dashboard shows the result and the log has every step | Doc |
| B13 | Reserved (prepaid) capacity is idle | No stop proposed; nothing would be saved | Different finding type: "Unused commitment: 3 H100s idle for 24 h" with no dollar saving | **Design** |
| B14 | Spot capacity is idle | Proposes with a caution | "Spot price may be different when you restart" | Mock |
| B15 | Owner is someone else | Owner is notified when the action completes | "What will change" row: "Maya will be notified". Logged | Mock |
| B16 | User has no permission to stop this resource | No approve button | "Ask an admin" (roles are out of scope) | Doc |

## C. Money and forecast (Spend Guardrails)

| # | Case | What the agent does | What the user sees | Build |
|---|---|---|---|---|
| C1 | No budget set | No forecast | Empty state in the Spend card: "Set a budget to get a forecast" | **Design** |
| C2 | Under 80% and not forecast to reach the limit | Nothing | "On track" with the current pace | **Design** |
| C3 | 80% reached | Warning finding | Built on the dashboard | Done |
| C4 | 95% reached | Proposes a graceful stop of the most expensive unprotected job | Budget version of the review panel: cost drivers, last checkpoint, what is lost | **Design** |
| C5 | Checkpoint location unknown | Still proposes, with a strong caution | "Guardian can't see this job's save points" | **Design** (inside C4) |
| C6 | 100% reached, hard stop off | Keeps warning; never stops by itself | Red banner: "Over budget by $12. Nothing was stopped." | **Design** |
| C7 | 100% reached, hard stop on | Gracefully stops unprotected resources, reports, offers resume | Done row plus notification. Resume needs a raised budget | Mock |
| C8 | Everything expensive is protected | Can only warn | "Only protected resources are running. Guardian can't act." | Mock |
| C9 | Sudden jump (a teammate starts 8 GPUs) | Forecast recalculated within 5 minutes | Forecast time moves; the reason is shown: "8 GPUs started by Dev at 14:02" | Mock |
| C10 | Burn rate is zero | No forecast time | "Nothing is running" | Doc |
| C11 | Budget raised or period resets | Open budget findings close themselves | Done: "Resolved: budget raised to $800" | Mock |
| C12 | Stopping idle GPUs would also fix the forecast | The two zones connect | Spend card line: "Stopping the idle cluster moves this to Thursday" | **Design** |

## D. The agent itself

| # | Case | What the agent does | What the user sees | Build |
|---|---|---|---|---|
| D1 | Nothing wrong anywhere | Keeps watching | "All clear" empty state with the last check time and what is being watched | **Design** |
| D2 | First load | n/a | Skeleton loading state for cards, charts and table | **Design** |
| D3 | The dashboard can't load data | n/a | Error state with retry; no stale numbers shown as if fresh | **Design** |
| D4 | User pauses the agent | Stops creating findings; nothing else changes | Header status: "Guardian is paused" with Resume | **Design** |
| D5 | Automatic mode acted while the user was away | Acts on high confidence only; undo hold still applies | Done row: "Stopped automatically at 03:12" plus a notification | Mock |
| D6 | Many findings at once | Sorted by money wasted | Table pagination (already designed) | Done |

---

## Totals
- **Design:** 22 cases. Many share one screen, so this is about **9 pieces of Figma work** (list below).
- **Mock:** 17 cases, covered by extra mock data scenarios.
- **Doc:** 7 cases, written down only.
- **Done:** 5.

## Figma work this creates, in order
1. **Review panel wording and steps** (changes 1, 2, 6 from the explainer; A7, A11, B7 rows)
2. **Confidence states** of the review panel: Medium (A2), Low and blocked rows in Watching (A3, A17)
3. **Re-check failed, Stop failed, Undo in progress** (B1, B8, B9): three small variations of existing state screens
4. **"Stop without snapshot" confirmation dialog** (B5)
5. **Budget review panel** with checkpoint information (C4, C5)
6. **Spend card states**: no budget, on track, over budget, linked saving (C1, C2, C6, C12)
7. **Unused commitment finding** (B13)
8. **Dashboard states**: all clear, loading, error, stale data, paused (D1–D4, A12)
9. Guardrails settings and activity log (already owed from the brief)

## New mock data scenarios (added to the 4 in the data contract)
5. **Blocked findings:** queued job, serving endpoint, recent login, partial cluster
6. **Raced:** the machine wakes up during review
7. **Reserved and spot:** one idle of each
8. **Budget day:** 95% with a known checkpoint, and one without
9. **Limited signals:** a machine without the helper program
