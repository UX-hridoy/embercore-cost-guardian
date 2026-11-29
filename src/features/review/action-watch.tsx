"use client";

/**
 * Keeps an eye on the actions a person started in this tab, wherever they
 * are in the app. The review panel can be closed while a stop runs (edge
 * case B6); the action goes on, and this is what notices it finished.
 *
 * - It polls each watched action until it ends (the query library's
 *   interval, shared with the panel's own read of the same action).
 * - When an action ends or an undo finishes, it reads again the findings,
 *   machines, budget and log, so the dashboard and findings page update.
 * - When a stop completes while its panel is closed, or the panel is closed
 *   while the undo window is still open, it shows the undo toast (02.4).
 *
 * It also remembers which action belongs to which finding: after an undo
 * the finding no longer points at its action (contract section 9), but
 * the panel still shows how the undo went (02.6).
 */
import { useQueries, useQueryClient } from "@tanstack/react-query";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useEffectEvent,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import type { Action } from "@/api";
import { showToast } from "@/components/guardian/toast/toast";

import { useDataLayer } from "../shared/data-layer";
import { queryKeys } from "../shared/queries/query-keys";
import { refreshAfterChange } from "../shared/queries/refresh-after-change";
import { ACTION_POLL_MS, isActionMoving } from "../shared/queries/use-action";
import { FINDING_PARAM } from "../dashboard/review-link";
import { stopToast, toastOffersUndo } from "./model/stop-toast";

/** What the toast needs to know about a watched stop besides its action. */
export type WatchedStop = {
  insightId: string;
  actionId: string;
  /** What stopped, as the toast's title says it: "3 H100s stopped". */
  stoppedTitle: string;
};

type ActionWatch = {
  /** Starts watching an action the person approved or undid. */
  watch: (stop: WatchedStop) => void;
  /** The action last watched for a finding, if any. */
  actionIdFor: (insightId: string) => string | null;
  /** The panel says which finding it shows, or null when it closes. */
  setOpenFinding: (insightId: string | null) => void;
};

const ActionWatchContext = createContext<ActionWatch | null>(null);

/** The watch, for the review panel. */
export function useActionWatch(): ActionWatch {
  const watch = useContext(ActionWatchContext);
  if (!watch) throw new Error("useActionWatch must be used inside <ActionWatchProvider>.");
  return watch;
}

export function ActionWatchProvider({ children }: { children: ReactNode }) {
  const [stops, setStops] = useState<WatchedStop[]>([]);
  const openFinding = useRef<string | null>(null);
  const [closedFinding, setClosedFinding] = useState<{ id: string } | null>(null);

  const watch = useCallback((stop: WatchedStop) => {
    setStops((current) => [...current.filter((s) => s.insightId !== stop.insightId), stop]);
  }, []);
  const actionIdFor = useCallback(
    (insightId: string) => stops.find((stop) => stop.insightId === insightId)?.actionId ?? null,
    [stops],
  );
  const setOpenFinding = useCallback((insightId: string | null) => {
    const previous = openFinding.current;
    openFinding.current = insightId;
    if (previous && previous !== insightId) setClosedFinding({ id: previous });
  }, []);

  const value = useMemo(
    () => ({ watch, actionIdFor, setOpenFinding }),
    [watch, actionIdFor, setOpenFinding],
  );

  return (
    <ActionWatchContext.Provider value={value}>
      {children}
      <ActionWatcher stops={stops} openFinding={openFinding} closedFinding={closedFinding} />
    </ActionWatchContext.Provider>
  );
}

type ActionWatcherProps = {
  stops: readonly WatchedStop[];
  openFinding: { readonly current: string | null };
  /** The finding whose panel was just closed: its toast may be due. */
  closedFinding: { id: string } | null;
};

/** The part that polls and reacts. It draws nothing. */
function ActionWatcher({ stops, openFinding, closedFinding }: ActionWatcherProps) {
  const { api, now } = useDataLayer();
  const queryClient = useQueryClient();
  const queries = useQueries({
    queries: stops.map((stop) => ({
      queryKey: queryKeys.actions.detail(stop.actionId),
      queryFn: () => api.getAction(stop.actionId),
      refetchInterval: (query: { state: { data?: Action } }) =>
        isActionMoving(query.state.data) ? ACTION_POLL_MS : false,
    })),
  });
  const statuses = useRef(new Map<string, Action["status"]>());
  const toasted = useRef(new Set<string>());

  /** Shows the undo toast for a completed stop, once. */
  const toastFor = useCallback(
    (stop: WatchedStop, action: Action) => {
      if (toasted.current.has(action.id) || !action.executedAt || !action.undoExpiresAt) return;
      const toast = stopToast(stop, action);
      if (Date.parse(action.undoExpiresAt) <= now()) return;
      toasted.current.add(action.id);
      if (!toastOffersUndo(action)) {
        // A budget pause cannot be undone (03.4); its toast says so instead of offering Undo.
        showToast({ title: toast.title, detail: toast.detail });
        return;
      }
      showToast({
        title: toast.title,
        detail: toast.detail,
        // The window's dates are on the data layer's clock; the toast counts down on it.
        now,
        undo: {
          window: {
            startedAt: new Date(action.executedAt),
            expiresAt: new Date(action.undoExpiresAt),
          },
          onUndo: () => {
            void api.undoAction(action.id).then(
              (undone) => {
                queryClient.setQueryData(queryKeys.actions.detail(undone.id), undone);
                void refreshAfterChange(queryClient);
                openPanel(stop.insightId);
              },
              // A refusal (the window closed a moment ago) is shown where the stop is: the panel.
              () => openPanel(stop.insightId),
            );
          },
        },
      });
    },
    [api, now, queryClient],
  );

  // React to every change of a watched action's status.
  useEffect(() => {
    queries.forEach((query, index) => {
      const stop = stops[index];
      const action = query.data;
      if (!stop || !action) return;
      const before = statuses.current.get(action.id);
      statuses.current.set(action.id, action.status);
      if (before === undefined || before === action.status) return;
      void refreshAfterChange(queryClient);
      if (action.status === "completed" && openFinding.current !== stop.insightId) {
        toastFor(stop, action);
      }
    });
  }, [queries, stops, openFinding, queryClient, toastFor]);

  // Closing the panel on a finished stop leaves the toast to carry the undo (02.4).
  // Only a new closing shows it, not every poll, so the latest data is read as an event.
  const onPanelClosed = useEffectEvent((insightId: string) => {
    const index = stops.findIndex((stop) => stop.insightId === insightId);
    const action = queries[index]?.data;
    const stop = stops[index];
    // Only the undo needs carrying; a budget pause was already shown in the panel.
    if (stop && action?.status === "completed" && toastOffersUndo(action)) toastFor(stop, action);
  });
  useEffect(() => {
    if (closedFinding) onPanelClosed(closedFinding.id);
  }, [closedFinding]);

  return null;
}

/** Opens the review panel for a finding on the current page. */
function openPanel(insightId: string): void {
  const url = new URL(window.location.href);
  url.searchParams.set(FINDING_PARAM, insightId);
  window.history.pushState(null, "", url);
}
