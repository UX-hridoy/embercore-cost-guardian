/**
 * The mock backend. It answers the same requests a real server would, over
 * the in-memory state of the chosen scenario, and enforces the agent's
 * rules where a real backend would: here, not in the screens.
 *
 * `handle` is synchronous and pure apart from the state it is given, so
 * tests call it directly with a fake clock.
 */
import { statusFromKind } from "../errors";
import {
  dismissRequestSchema,
  runActionRequestSchema,
  setProtectedRequestSchema,
  snoozeRequestSchema,
  updateAutonomyRequestSchema,
  updateBudgetRequestSchema,
  updateGuardianSettingsRequestSchema,
  type ActionType,
} from "../schemas";
import type { TransportRequest, TransportResponse } from "../transport";
import { approve, cancel, retry, undo } from "./actions";
import type { Clock } from "./clock";
import {
  guardianSettingsView,
  guardianStatusView,
  updateGuardianSettings,
} from "./guardian-settings";
import { readingWindow, instanceMetrics, combinedReadings } from "./readings";
import { MockRefusal, refuse } from "./refusal";
import type { MockState } from "./state";
import { actionView, dataAgeMinutes, insightView, instanceView } from "./views";
import { activitySummary } from "./summary";
import { budgetView } from "./budget-view";
import { settle } from "./world";
import { dismiss, setProtected, snooze, updateAutonomy, updateBudget } from "./settings";

const ok = (data: unknown): TransportResponse => ({ ok: true, status: 200, data });

/** Parses a request body; a bad one is an invalid request. */
function body<T>(
  schema: {
    safeParse(
      value: unknown,
    ): { success: true; data: T } | { success: false; error: { issues: { message: string }[] } };
  },
  value: unknown,
): T {
  const parsed = schema.safeParse(value);
  if (!parsed.success)
    refuse("invalid-request", parsed.error.issues[0]?.message ?? "Invalid request.");
  return parsed.data;
}

/** Reads the readings window from the query. */
function windowQuery(query: Record<string, string>) {
  const hours = Number(query.hours ?? 48);
  const points = query.points === undefined ? undefined : Number(query.points);
  const valid =
    Number.isInteger(hours) &&
    hours >= 1 &&
    hours <= 744 &&
    (points === undefined ||
      (Number.isInteger(points) && points >= 1 && (hours * 60) % points === 0));
  if (!valid) refuse("invalid-request", "That time window isn’t valid.");
  return { hours, points };
}

/** The Activity page's tab a row belongs to: Guardian, people (an email) or the system. */
const actorGroup = (actor: string) =>
  actor === "guardian" || actor === "system" ? actor : "people";

const list = (value: string | undefined) => (value ? value.split(",").filter(Boolean) : []);

type Route = {
  method: TransportRequest["method"];
  pattern: RegExp;
  run: (state: MockState, now: number, params: string[], request: TransportRequest) => unknown;
};

/** Every endpoint, matched in order. */
const routes: Route[] = [
  {
    method: "GET",
    pattern: /^\/instances$/,
    run: (state, now) =>
      [...state.instances.values()].map((record) => instanceView(state, record, now)),
  },
  {
    method: "GET",
    pattern: /^\/instances\/([^/]+)\/metrics$/,
    run: (state, now, [id], request) => {
      const record =
        state.instances.get(id ?? "") ?? refuse("not-found", "This instance no longer exists.");
      const { hours, points } = windowQuery(request.query ?? {});
      const window = readingWindow(now, dataAgeMinutes(state, now), hours, points);
      return {
        instanceId: record.instance.id,
        stepMinutes: window.stepMinutes,
        readings: instanceMetrics(record, window),
      };
    },
  },
  {
    method: "GET",
    pattern: /^\/resources\/([^/]+)\/readings$/,
    run: (state, now, [resourceId], request) => {
      const machines = [...state.instances.values()].filter(
        (record) => record.instance.clusterId === resourceId || record.instance.id === resourceId,
      );
      if (!machines.length) refuse("not-found", "This resource no longer exists.");
      const { hours, points } = windowQuery(request.query ?? {});
      const window = readingWindow(now, dataAgeMinutes(state, now), hours, points);
      return {
        resourceId,
        stepMinutes: window.stepMinutes,
        readings: combinedReadings(machines, window),
      };
    },
  },
  {
    method: "GET",
    pattern: /^\/budgets\/([^/]+)$/,
    run: (state, now, [scope]) => {
      const record =
        state.budgets.get(scope ?? "") ?? refuse("not-found", "No budget is set for this project.");
      return budgetView(state, record, now);
    },
  },
  {
    method: "PATCH",
    pattern: /^\/budgets\/([^/]+)$/,
    run: (state, now, [scope], request) =>
      updateBudget(state, now, scope ?? "", body(updateBudgetRequestSchema, request.body)),
  },
  {
    method: "GET",
    pattern: /^\/insights$/,
    run: (state, now, _params, request) => {
      const statuses = list(request.query?.status);
      const types = list(request.query?.type);
      return [...state.insights.values()]
        .map((record) => insightView(state, record, now))
        .filter((insight) => !statuses.length || statuses.includes(insight.status))
        .filter((insight) => !types.length || types.includes(insight.type));
    },
  },
  {
    method: "GET",
    pattern: /^\/insights\/([^/]+)$/,
    run: (state, now, [id]) => {
      const record =
        state.insights.get(id ?? "") ?? refuse("not-found", "This finding no longer exists.");
      const actionId = record.insight.proposedActionId;
      const action = actionId ? state.actions.get(actionId) : undefined;
      return {
        insight: insightView(state, record, now),
        action: action ? actionView(state, action, now) : null,
      };
    },
  },
  {
    method: "POST",
    pattern: /^\/insights\/([^/]+)\/snooze$/,
    run: (state, now, [id], request) =>
      snooze(state, now, id ?? "", body(snoozeRequestSchema, request.body).until),
  },
  {
    method: "POST",
    pattern: /^\/insights\/([^/]+)\/dismiss$/,
    run: (state, now, [id], request) =>
      dismiss(state, now, id ?? "", body(dismissRequestSchema, request.body).reason),
  },
  {
    method: "GET",
    pattern: /^\/actions\/([^/]+)$/,
    run: (state, now, [id]) => {
      const record =
        state.actions.get(id ?? "") ?? refuse("not-found", "This action no longer exists.");
      return actionView(state, record, now);
    },
  },
  {
    method: "POST",
    pattern: /^\/actions\/([^/]+)\/approve$/,
    run: (state, now, [id], request) =>
      approve(state, now, id ?? "", body(runActionRequestSchema, request.body ?? {})),
  },
  {
    method: "POST",
    pattern: /^\/actions\/([^/]+)\/retry$/,
    run: (state, now, [id], request) =>
      retry(state, now, id ?? "", body(runActionRequestSchema, request.body ?? {})),
  },
  {
    method: "POST",
    pattern: /^\/actions\/([^/]+)\/undo$/,
    run: (state, now, [id]) => undo(state, now, id ?? ""),
  },
  {
    method: "POST",
    pattern: /^\/actions\/([^/]+)\/cancel$/,
    run: (state, now, [id]) => cancel(state, now, id ?? ""),
  },
  {
    method: "GET",
    pattern: /^\/activity\/summary$/,
    run: (state, now) => activitySummary(state, now),
  },
  {
    method: "GET",
    pattern: /^\/activity$/,
    run: (state, _now, _params, request) => {
      const kinds = list(request.query?.kinds);
      const since = request.query?.since
        ? Date.parse(request.query.since)
        : Number.NEGATIVE_INFINITY;
      const limit = Number(request.query?.limit ?? 100);
      const actor = request.query?.actor;
      // Newest first; rows of the same moment keep the order they were written in, reversed.
      const ordered = state.activity
        .map((event, index) => ({ event, index }))
        .sort((a, b) => b.event.timestamp.localeCompare(a.event.timestamp) || b.index - a.index)
        .map(({ event }) => event);
      const before = request.query?.before;
      const start = before ? ordered.findIndex((event) => event.id === before) + 1 : 0;
      if (before && start === 0) refuse("not-found", "That activity row no longer exists.");
      return ordered
        .slice(start)
        .filter((event) => !kinds.length || kinds.includes(event.kind))
        .filter((event) => !actor || actorGroup(event.actor) === actor)
        .filter((event) => Date.parse(event.timestamp) >= since)
        .slice(0, Number.isFinite(limit) && limit > 0 ? limit : 100);
    },
  },
  {
    method: "PUT",
    pattern: /^\/instances\/([^/]+)\/protected$/,
    run: (state, now, [id], request) =>
      setProtected(state, now, id ?? "", body(setProtectedRequestSchema, request.body).protected),
  },
  {
    method: "GET",
    pattern: /^\/settings$/,
    run: (state) => guardianSettingsView(state),
  },
  {
    method: "GET",
    pattern: /^\/status$/,
    run: (state, now) => guardianStatusView(state, now),
  },
  {
    method: "PATCH",
    pattern: /^\/settings$/,
    run: (state, now, _params, request) =>
      updateGuardianSettings(state, now, body(updateGuardianSettingsRequestSchema, request.body)),
  },
  {
    method: "PUT",
    pattern: /^\/autonomy\/([^/]+)$/,
    run: (state, now, [actionType], request) =>
      updateAutonomy(
        state,
        now,
        actionType as ActionType,
        body(updateAutonomyRequestSchema, request.body).level,
      ),
  },
];

/** Answers one request against the state at the clock's time. */
export function handle(
  state: MockState,
  clock: Clock,
  request: TransportRequest,
): TransportResponse {
  const now = clock.now();
  if (state.failReads && request.method === "GET") {
    return { ok: false, status: 0, error: null, detail: "Mock scenario: every read fails." };
  }
  try {
    settle(state, now);
    for (const route of routes) {
      if (route.method !== request.method) continue;
      const match = route.pattern.exec(request.path);
      if (!match) continue;
      const params = match.slice(1).map((part) => decodeURIComponent(part));
      return ok(route.run(state, now, params, request));
    }
    return refuse("not-found", "Not found.");
  } catch (error) {
    if (error instanceof MockRefusal) {
      return {
        ok: false,
        status: statusFromKind(error.kind),
        error: { kind: error.kind, message: error.message },
        detail: `${request.method} ${request.path}`,
      };
    }
    return {
      ok: false,
      status: 500,
      error: { kind: "server", message: undefined },
      detail: error instanceof Error ? error.message : String(error),
    };
  }
}
