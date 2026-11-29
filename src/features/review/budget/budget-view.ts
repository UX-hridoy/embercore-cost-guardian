/**
 * The whole budget review panel (Figma 03.1 to 03.4) as plain data. The
 * components only draw it.
 */
import type { MetricStripItem } from "@/components/guardian/metric-strip/metric-strip";

import type { FooterView } from "../model/review-footer";
import type { ReviewHeader } from "../model/review-header";
import type { StepsView } from "../model/review-steps";
import { budgetFooter, budgetSteps } from "./budget-footer";
import { budgetHeader, budgetMetrics } from "./budget-header";
import { budgetPhase, type BudgetPhase, type BudgetReviewInput } from "./budget-input";
import { budgetDrivers, budgetRule, type DriversView, type RuleView } from "./budget-sections";

export type BudgetReviewView = {
  phase: BudgetPhase;
  header: ReviewHeader;
  metrics: MetricStripItem[];
  drivers: DriversView;
  rule: RuleView | null;
  steps: StepsView | null;
  footer: FooterView;
};

export function budgetReviewView(input: BudgetReviewInput): BudgetReviewView {
  const phase = budgetPhase(input.insight, input.action);
  return {
    phase,
    header: budgetHeader(input, phase),
    metrics: budgetMetrics(input, phase),
    drivers: budgetDrivers(input, phase),
    rule: budgetRule(input, phase),
    steps: budgetSteps(input, phase),
    footer: budgetFooter(input, phase),
  };
}
