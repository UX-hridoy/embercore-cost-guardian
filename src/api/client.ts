/**
 * The API functions of the data contract. Each one sends a request through
 * a Transport and parses the answer with its Zod schema before returning
 * it. A response that does not match the contract becomes an `ApiError`
 * of kind "invalid-response"; the raw data is never passed on.
 *
 * `createApiClient(transport)` builds the functions over any transport, so
 * tests can feed it a broken backend. Screens use the ready-made `api`
 * from `src/api/index.ts`.
 */
import type { z } from "zod";

import { ApiError, kindFromStatus, API_ERROR_KINDS, type ApiErrorKind } from "./errors";
import {
  actionSchema,
  activityFilterSchema,
  activityListSchema,
  activitySummarySchema,
  autonomySettingSchema,
  budgetSchema,
  dismissRequestSchema,
  guardianSettingsSchema,
  guardianStatusSchema,
  insightDetailSchema,
  insightFilterSchema,
  insightListSchema,
  insightSchema,
  instanceListSchema,
  instanceMetricsSchema,
  instanceSchema,
  readingsWindowSchema,
  resourceReadingsSchema,
  runActionRequestSchema,
  setProtectedRequestSchema,
  snoozeRequestSchema,
  updateAutonomyRequestSchema,
  updateBudgetRequestSchema,
  updateGuardianSettingsRequestSchema,
  type Action,
  type ActionType,
  type ActivityEvent,
  type ActivityFilter,
  type ActivitySummary,
  type AutonomyLevel,
  type AutonomySetting,
  type Budget,
  type DismissReason,
  type GuardianSettings,
  type GuardianStatus,
  type Insight,
  type InsightDetail,
  type InsightFilter,
  type Instance,
  type InstanceMetrics,
  type ReadingsWindow,
  type ResourceReadings,
  type RunActionRequest,
  type UpdateBudgetRequest,
  type UpdateGuardianSettingsRequest,
} from "./schemas";
import type { Transport, TransportRequest, TransportResponse } from "./transport";

/** The readings window used when a screen does not say: 48 hours, one reading per 40 minutes. */
const DEFAULT_WINDOW: ReadingsWindow = { hours: 48 };

/** Turns a schema's issues into one line for developers. */
function describeIssues(error: z.ZodError): string {
  return error.issues
    .slice(0, 5)
    .map((issue) => `${issue.path.join(".") || "(root)"}: ${issue.message}`)
    .join("; ");
}

/** Checks what a screen sends before it leaves. */
function validateRequest<T>(schema: z.ZodType<T>, value: unknown): T {
  const parsed = schema.safeParse(value);
  if (!parsed.success) {
    throw new ApiError(
      "invalid-request",
      parsed.error.issues[0]?.message,
      describeIssues(parsed.error),
    );
  }
  return parsed.data;
}

/** Turns a failed transport response into an `ApiError`. */
function errorFromFailure(response: Extract<TransportResponse, { ok: false }>): ApiError {
  const claimed = response.error?.kind;
  const kind: ApiErrorKind =
    claimed && (API_ERROR_KINDS as readonly string[]).includes(claimed)
      ? (claimed as ApiErrorKind)
      : kindFromStatus(response.status);
  return new ApiError(kind, response.error?.message, response.detail ?? `HTTP ${response.status}`);
}

/** Encodes an id for use inside a path. */
const segment = (value: string) => encodeURIComponent(value);

/** Builds the API functions over a transport. */
export function createApiClient(transport: Transport) {
  /** Sends a request and returns the response parsed with `schema`. */
  async function send<T>(request: TransportRequest, schema: z.ZodType<T>): Promise<T> {
    const response = await transport.request(request);
    if (!response.ok) throw errorFromFailure(response);
    const parsed = schema.safeParse(response.data);
    if (!parsed.success) {
      throw new ApiError(
        "invalid-response",
        undefined,
        `${request.method} ${request.path}: ${describeIssues(parsed.error)}`,
      );
    }
    return parsed.data;
  }

  return {
    /** Every instance in the project. */
    async getInstances(): Promise<Instance[]> {
      return send({ method: "GET", path: "/instances" }, instanceListSchema);
    },

    /**
     * One machine's readings, oldest first (contract section 2). Pass
     * `points` for fewer, averaged readings: `{ hours: 48, points: 18 }`
     * gives the 18 values an evidence sparkline draws.
     */
    async getInstanceMetrics(
      id: string,
      window: ReadingsWindow = DEFAULT_WINDOW,
    ): Promise<InstanceMetrics> {
      const { hours, points } = validateRequest(readingsWindowSchema, window);
      return send(
        {
          method: "GET",
          path: `/instances/${segment(id)}/metrics`,
          query: { hours: String(hours), ...(points ? { points: String(points) } : {}) },
        },
        instanceMetricsSchema,
      );
    },

    /**
     * The combined readings of a cluster or a single machine (contract
     * section 2a). The default, 48 hours, is 72 readings for the Idle
     * Timeline; `{ hours: 48, points: 18 }` gives 18 averaged readings for a
     * sparkline.
     */
    async getResourceReadings(
      resourceId: string,
      window: ReadingsWindow = DEFAULT_WINDOW,
    ): Promise<ResourceReadings> {
      const { hours, points } = validateRequest(readingsWindowSchema, window);
      return send(
        {
          method: "GET",
          path: `/resources/${segment(resourceId)}/readings`,
          query: { hours: String(hours), ...(points ? { points: String(points) } : {}) },
        },
        resourceReadingsSchema,
      );
    },

    /** The budget for a scope: "project:llm-research". */
    async getBudget(scope: string): Promise<Budget> {
      return send({ method: "GET", path: `/budgets/${segment(scope)}` }, budgetSchema);
    },

    /** Findings, filtered by status and type. */
    async getInsights(filter: InsightFilter = {}): Promise<Insight[]> {
      const { status, type } = validateRequest(insightFilterSchema, filter);
      const query: Record<string, string> = {};
      if (status?.length) query.status = status.join(",");
      if (type?.length) query.type = type.join(",");
      return send({ method: "GET", path: "/insights", query }, insightListSchema);
    },

    /** One finding with the action it proposes, for the review panel. */
    async getInsight(id: string): Promise<InsightDetail> {
      return send({ method: "GET", path: `/insights/${segment(id)}` }, insightDetailSchema);
    },

    /** One action. Poll it while it runs: its steps advance with time. */
    async getAction(id: string): Promise<Action> {
      return send({ method: "GET", path: `/actions/${segment(id)}` }, actionSchema);
    },

    /**
     * Approves a proposed action. The agent re-checks before it acts.
     * `{ withoutSnapshot: true }` runs a snapshot & stop without its
     * snapshot, after the person confirmed it a second time (edge case B5).
     */
    async approveAction(id: string, options: RunActionRequest = {}): Promise<Action> {
      const body = validateRequest(runActionRequestSchema, options);
      return send({ method: "POST", path: `/actions/${segment(id)}/approve`, body }, actionSchema);
    },

    /**
     * Runs a failed action again. It starts again at the re-check; after a
     * failed stop the snapshot step is skipped, because the snapshot exists.
     * `{ withoutSnapshot: true }` retries a failed snapshot as a stop
     * without one (B5). A failed restart is retried with `undoAction` instead.
     */
    async retryAction(id: string, options: RunActionRequest = {}): Promise<Action> {
      const body = validateRequest(runActionRequestSchema, options);
      return send({ method: "POST", path: `/actions/${segment(id)}/retry`, body }, actionSchema);
    },

    /**
     * Undoes a completed stop, only before `undoExpiresAt`. Call it again to
     * retry a restart that failed, while the window is open.
     */
    async undoAction(id: string): Promise<Action> {
      return send({ method: "POST", path: `/actions/${segment(id)}/undo` }, actionSchema);
    },

    /** Withdraws a proposal that has not been approved, or a budget rule still waiting for its trigger. */
    async cancelAction(id: string): Promise<Action> {
      return send({ method: "POST", path: `/actions/${segment(id)}/cancel` }, actionSchema);
    },

    /** Hides a finding until a time. */
    async snoozeInsight(id: string, until: string): Promise<Insight> {
      const body = validateRequest(snoozeRequestSchema, { until });
      return send({ method: "POST", path: `/insights/${segment(id)}/snooze`, body }, insightSchema);
    },

    /** Dismisses a finding. "actually-busy" mutes that resource's idle findings for 7 days. */
    async dismissInsight(id: string, reason: DismissReason): Promise<Insight> {
      const body = validateRequest(dismissRequestSchema, { reason });
      return send(
        { method: "POST", path: `/insights/${segment(id)}/dismiss`, body },
        insightSchema,
      );
    },

    /**
     * The activity log, newest first. Filter by kind, by who acted
     * (`actor`: guardian, people or system), from a moment (`since`), and
     * page back with `before` (the id of the last row already shown).
     */
    async getActivity(filter: ActivityFilter = {}): Promise<ActivityEvent[]> {
      const { kinds, actor, since, before, limit } = validateRequest(activityFilterSchema, filter);
      const query: Record<string, string> = {};
      if (kinds?.length) query.kinds = kinds.join(",");
      if (actor) query.actor = actor;
      if (since) query.since = since;
      if (before) query.before = before;
      if (limit) query.limit = String(limit);
      return send({ method: "GET", path: "/activity", query }, activityListSchema);
    },

    /**
     * Changes a budget's limit or thresholds. Warn must stay below the pause
     * point. With no budget set, send a `limit` to create one.
     */
    async updateBudget(scope: string, change: UpdateBudgetRequest): Promise<Budget> {
      const body = validateRequest(updateBudgetRequestSchema, change);
      return send({ method: "PATCH", path: `/budgets/${segment(scope)}`, body }, budgetSchema);
    },

    /** The "This month" card of the Activity page: money saved per week and what Guardian did. */
    async getActivitySummary(): Promise<ActivitySummary> {
      return send({ method: "GET", path: "/activity/summary" }, activitySummarySchema);
    },

    /** The header's Agent Status: live, stale or paused, with when data and the agent last updated. */
    async getGuardianStatus(): Promise<GuardianStatus> {
      return send({ method: "GET", path: "/status" }, guardianStatusSchema);
    },

    /** Guardian's settings: paused or not, the idle rule, autonomy, protected resources. */
    async getGuardianSettings(): Promise<GuardianSettings> {
      return send({ method: "GET", path: "/settings" }, guardianSettingsSchema);
    },

    /**
     * Pauses or resumes Guardian, or changes the idle rule. Send only what
     * changes. Autonomy and protection have their own functions.
     */
    async updateGuardianSettings(change: UpdateGuardianSettingsRequest): Promise<GuardianSettings> {
      const body = validateRequest(updateGuardianSettingsRequestSchema, change);
      return send({ method: "PATCH", path: "/settings", body }, guardianSettingsSchema);
    },

    /**
     * Marks a resource protected (the agent never touches it) or not: an
     * instance id, or a cluster id for every machine in the cluster.
     */
    async setProtected(id: string, isProtected: boolean): Promise<Instance> {
      const body = validateRequest(setProtectedRequestSchema, { protected: isProtected });
      return send(
        { method: "PUT", path: `/instances/${segment(id)}/protected`, body },
        instanceSchema,
      );
    },

    /** Changes how much the agent may do on its own for one kind of action. */
    async updateAutonomy(actionType: ActionType, level: AutonomyLevel): Promise<AutonomySetting> {
      const body = validateRequest(updateAutonomyRequestSchema, { level });
      return send(
        { method: "PUT", path: `/autonomy/${segment(actionType)}`, body },
        autonomySettingSchema,
      );
    },
  };
}

/** The API functions, as built by `createApiClient`. */
export type ApiClient = ReturnType<typeof createApiClient>;
