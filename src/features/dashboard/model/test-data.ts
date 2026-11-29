/**
 * Builds the dashboard's data for a scenario straight from the test API,
 * for the model tests. Used only by tests.
 */
import { createTestApi, type TestApi } from "@/api/mock/testing";

import type { DashboardData } from "./dashboard-data";
import { openBudgetProposal, runningResources, topIdleFinding } from "./fleet";

export async function loadDashboardData(
  scenarioId = "monday-morning",
  test: TestApi = createTestApi(scenarioId),
): Promise<DashboardData> {
  const { api, clock } = test;
  const [instances, budget, insights, summary, settings, status, settingChanges] =
    await Promise.all([
      api.getInstances(),
      api.getBudget("project:llm-research"),
      api.getInsights(),
      api.getActivitySummary(),
      api.getGuardianSettings(),
      api.getGuardianStatus(),
      api.getActivity({ kinds: ["setting-changed"], limit: 50 }),
    ]);
  const top = topIdleFinding(insights);
  const budgetFinding = openBudgetProposal(insights);
  const resources = runningResources(instances);
  const readings = await Promise.all(resources.map((r) => api.getResourceReadings(r.id)));
  return {
    instances,
    budget,
    insights,
    summary,
    settings,
    status,
    settingChanges,
    topIdle: top ? await api.getInsight(top.id) : null,
    budgetAction: budgetFinding ? (await api.getInsight(budgetFinding.id)).action : null,
    readings: new Map(resources.map((r, index) => [r.id, readings[index]!])),
    project: "llm-research",
    now: clock.now(),
  };
}
