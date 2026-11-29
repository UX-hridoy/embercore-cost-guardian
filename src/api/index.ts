/**
 * The only import path for screens. Everything a screen needs from the
 * data layer comes from here:
 *
 *   import { api, isApiError, type Insight } from "@/api";
 *   const { insight, action } = await api.getInsight("ins_19c");
 *
 * Every function returns validated data or throws an `ApiError`.
 */
import { createApiClient } from "./client";
import { getTransport } from "./transport";

/** The API functions of the data contract, over the configured backend. */
export const api = createApiClient({
  // Resolved per request, so switching scenarios or modes takes effect at once.
  request: (request) => getTransport().request(request),
});

export type { ApiClient } from "./client";
export { currentTime } from "./clock";
export { ApiError, isApiError, type ApiErrorKind } from "./errors";
export {
  agreeingSignals,
  amountLeft,
  dailyPace,
  forecastDays,
  hasBudgetLimit,
  paceMultiple,
  percentUsed,
  projectedSpendAtPeriodEnd,
  todaySpend,
  type ForecastDay,
} from "./derive";
export { currentScenario, listScenarios, selectScenario } from "./scenarios";
export { IDLE_FOR_HOURS_OPTIONS, MUTE_DAYS_OPTIONS, STALE_AFTER_MINUTES_OPTIONS } from "./schemas";
export type * from "./schemas";
