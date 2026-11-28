# Cost Guardian: Data Contract

_The exact shape of every piece of data. The mock data follows it, the screens read it through `src/api/`, and a real backend would send the same shape. In code, each item becomes a Zod schema (the "security checkpoint"). Money is in US dollars; times are ISO dates in UTC._

## 1. Instance (a rented GPU machine)
| Field | Example | Notes |
|---|---|---|
| id | `inst_7f3a` | |
| name | `training-cluster-2` | |
| project | `llm-research` | |
| owner | `maya@acme.ai` | |
| gpuType | `H100` | One of: B200, H200, H100, A100-80GB, L40S, RTX4090 |
| gpuCount | `3` | 1–8 |
| capacityType | `on-demand` | on-demand / spot / reserved. Reserved is never proposed for a stop |
| workloadType | `training` | training / notebook / serving / batch-job / unknown. Serving is never proposed for a stop |
| clusterId | `clu_02` | null for a single machine. Idle is judged per cluster |
| guestAgent | `true` | false = login, notebook and process signals are unavailable; confidence capped at medium |
| scratchDiskUsedGb | `0` | Data on the temporary disk, erased on stop |
| jobState | `none` | none / queued / running / finished. From Embercore's job system |
| checkpointPath / lastCheckpointAt | null / null | Only known if the user set where checkpoints are saved |
| region | `us-east` | |
| status | `running` | provisioning / running / stopping / stopped / snapshotting / restarting / error |
| pricePerGpuHour | `2.99` | Within the real ranges from research |
| startedAt | `2026-11-21T18:04:00Z` | |
| protected | `false` | true = the agent must never touch it |
| tags | `["fine-tune"]` | |

## 2. Metrics (one reading per instance, over time)
| Field | Example | Notes |
|---|---|---|
| instanceId | `inst_7f3a` | |
| timestamp | `2026-11-24T08:00:00Z` | |
| gpuUtilization | `4` | % (0–100) |
| vramUsedGb / vramTotalGb | `12` / `80` | |
| cpuUtilization | `2` | % |
| networkMbps | `0.1` | |
| powerWatts | `68` | Supporting evidence |
| gpuProcesses | `[{ name: "jupyter", vramGb: 12 }]` | Supporting evidence. null without the guest agent |
| lastActivityAt | `2026-11-23T23:10:00Z` | Last login, notebook run or API call. Login and notebook need the guest agent |

## 3. Budget
| Field | Example | Notes |
|---|---|---|
| id | `bud_01` | |
| scope | `project:llm-research` | |
| limit | `10000` | $ |
| period | `monthly` | daily / weekly / monthly |
| spentToDate | `8240` | $ |
| burnRatePerHour | `31.20` | $ per hour for everything running |
| forecastLimitReachedAt | `2026-11-26T16:30:00Z` | null if it won't be reached this period |
| warnAtPercent | `80` | |
| proposePauseAtPercent | `95` | |
| hardStopEnabled | `false` | |

## 4. Insight (something the agent noticed)
| Field | Example | Notes |
|---|---|---|
| id | `ins_19c` | |
| type | `idle` | idle / unused-commitment / budget-forecast / idle-storage |
| status | `open` | open / watching / snoozed / muted / dismissed / resolved |
| resourceIds | `["inst_7f3a"]` | |
| headline | "3 H100s in training-cluster-2 look idle" | Plain English |
| confidence | `high` | high / medium / low |
| confidenceReason | "All 5 signals agree for 24 hours" | |
| blockedBy | null | protected / serving / job-queued / recent-activity / partial-cluster / just-started / stale-data. When set, there is no proposed action |
| limitedSignals | `false` | true when the guest agent is missing |
| mutedUntil | null | Set by "dismiss: actually busy" (7 days) |
| resolvedReason | null | e.g. became-busy, stopped-by-other, budget-raised |
| evidence | list of signals | Each: signal name, value, threshold, time range, passes yes/no |
| costSoFar | `214.20` | $ |
| savingsPerDay | `215.28` | $, net of storage. Always shown as "up to … if it stays idle". 0 for reserved capacity |
| proposedActionId | `act_55` | null when the agent only mentions it (low confidence) |
| detectedAt | `2026-11-21T19:10:00Z` | |
| snoozedUntil | null | |
| dismissReason | null | e.g. "actually-busy" |

## 5. Agent action (something the agent proposes or does)
| Field | Example | Notes |
|---|---|---|
| id | `act_55` | |
| insightId | `ins_19c` | |
| type | `snapshot-and-stop` | notify / snapshot-and-stop / graceful-stop-job / hard-stop / delete-storage |
| status | `proposed` | proposed / approved / running / completed / failed / undone / cancelled |
| restartable | `true` | Files are kept; running programs are not restored |
| lostOnStop | `["Programs in memory"]` | Plain-English list; includes scratch disk data when present |
| notifies | `maya@acme.ai` | The owner, told when the action completes |
| impact | "Stops 3 GPUs · keeps an 80 GB snapshot · saves up to $215.28/day" | Plain English, plus the numbers below |
| savingsPerDay | `215.28` | |
| snapshotSizeGb | `80` | |
| steps | list of steps | Each: label, status, time. Re-check → Snapshot → Stop. Each has an estimated duration |
| approvedBy | `sam@acme.ai` | null if automatic |
| executedAt | null | |
| undoExpiresAt | null | executedAt + 10 minutes: how long Embercore holds the same GPUs |
| error | null | A plain-English message on failure |

## 6. Activity event (one row in the log)
| Field | Example | Notes |
|---|---|---|
| id | `evt_301` | |
| timestamp | `2026-11-24T08:14:00Z` | |
| actor | `guardian` | guardian / a user's email / system |
| kind | `action-approved` | insight-created / action-proposed / action-approved / action-completed / action-failed / action-undone / insight-dismissed / setting-changed |
| message | "Sam approved: snapshot & stop 3 H100s" | |
| refs | insight, action and resource ids | Links to the related items |

## 7. Autonomy setting
| Field | Example |
|---|---|
| actionType | `snapshot-and-stop` |
| level | `ask-first` (suggest-only / ask-first / automatic) |
| conditions | high confidence only; never protected resources |
| approvalCount | `5` (drives the "automate it?" prompt) |

## API layer functions (what screens call; mocked for now)
`getInstances()` · `getInstanceMetrics(id)` · `getBudget(scope)` · `getInsights(filter)` · `getInsight(id)` · `approveAction(id)` · `undoAction(id)` · `cancelAction(id)` · `snoozeInsight(id, until)` · `dismissInsight(id, reason)` · `getActivity(filter)` · `updateBudget(...)` · `setProtected(id, bool)` · `updateAutonomy(...)`

## Mock data scenarios (so every state can be demoed)
1. **Monday morning:** 12 instances; 1 high-confidence idle cluster (the hero); 1 medium-confidence idle instance; a budget at 82% with a forecast to reach it tonight; 1 protected `prod-inference` instance
2. **All clear:** nothing wasted (the empty state)
3. **Snapshot failure:** the action fails safely (the error state)
4. **Busy GPU:** low GPU % but high network traffic (a low-confidence example, so no action is proposed)
