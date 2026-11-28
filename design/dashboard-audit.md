# Dashboard Audit (2026-11-25)

Checked by rendering the dashboard locally at 1440px wide and comparing it with [plan/dashboard-ia.md](../plan/dashboard-ia.md).

## Fixed in this pass
| Problem | Fix |
|---|---|
| **The numbers contradicted each other.** 61 idle hours at $8.97/hr is $547, not $214.20; savings per day was $86.11 but should be 24 × $8.97; the idle cluster's monthly spend ($123.60) was lower than the amount it had wasted. | Idle period is now 24 hours (job ended Sunday 08:10): $214.20 wasted, $215.28 saved per day. Cost drivers re-balanced and sorted: $236.90, $98.90, $53.60, $22.60 = $412.00. |
| "71% of GPUs working" did not match 9 of 12 | Now "9 of 12 GPUs working" (75%) |
| Idle GPU bars were almost invisible (4% fill on a dark track) | Idle bars have an ember-tinted track and a minimum visible fill |
| The findings table still had icons and green bars in its badges | Plain text badges, matching the two section cards |

## Coverage against the IA
| IA item | On the dashboard? |
|---|---|
| Navigation, project, agent status | Yes |
| Time range | Yes. Toggle next to "Overview": 24 hours, 7 days, This month (closed in the follow-up pass) |
| Summary: wasted, budget, saved, burn rate | Yes |
| Decision queue | Yes, as "Guardian findings", but it sits **below** the two zones; the IA put it above the fold. The sidebar's "Review findings 2" button compensates |
| Fleet view by GPU state | Yes (GPU bars per cluster) |
| Idle finding: resource, timeline, money | Yes. Owner, region and pricing type now sit in one small line under the headline; the budget card shows project, reset date and who set it |
| Evidence: the 5 signals | Only the count ("5 of 5 signals"). The detail belongs to the review panel, which is not designed yet |
| Idle actions | Review & fix, Snooze, and a "More" menu for Dismiss and Mark as protected. **The open menu itself is not drawn yet** |
| Budget meter, forecast, cost drivers, rules, protected | Yes |
| Spend actions | Yes |
| Trust: confidence, reversibility | Yes, as text |
| Trust: activity | Partly: "Done" rows in the table and the Activity nav item |
| Trust: autonomy settings | No. Belongs to Guardrails settings |
| States (all clear, loading, stale, error, low confidence, paused) | Not designed. Low confidence appears as one table row only |

## Follow-up pass: gaps closed (2026-11-25)
The owner approved closing the three gaps marked above: time range, owner and region, and the two missing idle actions. Still open by choice: the findings table stays below the two zones, the 5-signal evidence detail waits for the review panel, autonomy settings wait for the Guardrails page, and the states are not designed.

## Known limits
- The time range toggle is drawn in one position only (This month); the numbers do not change for 24 hours or 7 days.
- Verified in a local preview, not inside the canvas viewer itself.
- Checked at 1440px only; narrower widths and real scrolling with many rows were not tested.
- The spend chart bars are illustrative; they are not computed from the daily totals.
- `#0C0E22` and `#20254F` (overview card surface and border) are not design-system tokens yet.
