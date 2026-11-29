"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { isApiError, type ActionType, type AutonomyLevel, type IdleRule } from "@/api";
import { showToast } from "@/components/guardian/toast/toast";

import { useDataLayer } from "../shared/data-layer";
import { refreshAfterChange } from "../shared/queries/refresh-after-change";
import { budgetScope } from "../shell/current-user";
import { listChanges, planSave, savedDetail, type Change, type SavePlan } from "./model/changes";
import { draftFromSaved, type GuardrailsDraft } from "./model/draft";
import { resourceName } from "./model/protected";
import { checkBudgetFields, type BudgetCheck } from "./model/validation";
import type { GuardrailsData } from "./use-guardrails-data";

/**
 * What the person changed, and nothing else. The draft is the saved
 * values with these laid over them, so a value saved elsewhere meanwhile
 * (the dashboard's "Raise budget", the 60-second refresh) is never shown
 * as a change nobody made, and typing a value back to what is saved makes
 * the change disappear.
 */
type Edits = Partial<Pick<GuardrailsDraft, "limit" | "warn" | "pause" | "hardStop" | "paused">> & {
  idleRule?: Partial<IdleRule>;
  autonomy?: Partial<Record<ActionType, AutonomyLevel>>;
  protectedIds?: string[];
};

function applyEdits(saved: GuardrailsDraft, edits: Edits): GuardrailsDraft {
  const { idleRule, autonomy, ...rest } = edits;
  return {
    ...saved,
    ...rest,
    idleRule: { ...saved.idleRule, ...idleRule },
    autonomy: saved.autonomy.map((entry) => ({
      ...entry,
      level: autonomy?.[entry.actionType] ?? entry.level,
    })),
  };
}

export type GuardrailsForm = {
  saved: GuardrailsDraft;
  draft: GuardrailsDraft;
  changes: Change[];
  check: BudgetCheck;
  /** True when there is something to save and every field is valid. */
  canSave: boolean;
  saving: boolean;
  /** What went wrong with the last save, in plain English, or null. */
  saveError: string | null;
  set: <K extends "limit" | "warn" | "pause" | "hardStop" | "paused">(
    key: K,
    value: GuardrailsDraft[K],
  ) => void;
  setIdleRule: (key: keyof IdleRule, value: number) => void;
  setAutonomy: (actionType: ActionType, level: AutonomyLevel) => void;
  setProtectedIds: (ids: string[]) => void;
  discard: () => void;
  save: () => void;
};

/** Runs a save plan's calls in order: budget, settings, autonomy, then protection. */
async function runPlan(api: ReturnType<typeof useDataLayer>["api"], scope: string, plan: SavePlan) {
  if (plan.budget) await api.updateBudget(scope, plan.budget);
  if (plan.settings) await api.updateGuardianSettings(plan.settings);
  for (const { actionType, level } of plan.autonomy) await api.updateAutonomy(actionType, level);
  for (const { id, protect } of plan.protection) await api.setProtected(id, protect);
}

/**
 * The Guardrails page's form (04.1 to 04.3): the draft, its changes and
 * their checks, and Save and Discard.
 *
 * Save sends only what changed, then reads everything again, so the
 * dashboard, the panels and the findings follow the new rules without a
 * reload. If one call is refused, the ones before it are saved; the draft
 * keeps the rest, which still show as unsaved, with the reason.
 *
 * After a save, the toast (04.3) offers Undo for its 5 seconds: it saves
 * the previous values back. Not offered when the save created the budget,
 * because a budget cannot be removed.
 */
export function useGuardrailsForm(data: GuardrailsData): GuardrailsForm {
  const { api } = useDataLayer();
  const queryClient = useQueryClient();
  const scope = budgetScope(data.project);
  const [edits, setEdits] = useState<Edits>({});
  const [saveError, setSaveError] = useState<string | null>(null);

  const saved = draftFromSaved(data.budget, data.settings);
  const draft = applyEdits(saved, edits);
  const names = (id: string) => resourceName(data.instances, id);
  const changes = listChanges(draft, saved, names);
  const thresholdsChanged = changes.some(({ key }) => key === "warn" || key === "pause");
  const check = checkBudgetFields(draft, { hasBudget: saved.limit !== "", thresholdsChanged });

  const undo = useMutation({
    mutationFn: async ({ target, from }: { target: GuardrailsDraft; from: GuardrailsDraft }) => {
      try {
        await runPlan(api, scope, planSave(target, from));
      } finally {
        await refreshAfterChange(queryClient);
      }
    },
    onSuccess: () => {
      setEdits({});
      showToast({ title: "Changes undone", detail: "Guardrails are back as they were." });
    },
    onError: (error) => setSaveError(isApiError(error) ? error.message : "Couldn’t undo the save."),
  });

  const save = useMutation({
    mutationFn: async (input: { draft: GuardrailsDraft; saved: GuardrailsDraft }) => {
      try {
        await runPlan(api, scope, planSave(input.draft, input.saved));
      } finally {
        // Whatever went through is read back, so the page shows what is really saved.
        await refreshAfterChange(queryClient);
      }
    },
    onMutate: () => setSaveError(null),
    onSuccess: (_result, input) => {
      setEdits({});
      const createdBudget = input.saved.limit === "";
      showToast({
        title: "Guardrails saved",
        detail: savedDetail(listChanges(input.draft, input.saved, names)),
        undo: createdBudget
          ? undefined
          : { onUndo: () => undo.mutate({ target: input.saved, from: input.draft }) },
      });
    },
    onError: (error) =>
      setSaveError(
        isApiError(error) ? error.message : "Couldn’t save. Nothing after the problem was saved.",
      ),
  });

  const saving = save.isPending || undo.isPending;
  return {
    saved,
    draft,
    changes,
    check,
    canSave: changes.length > 0 && check.values !== null && !saving,
    saving,
    saveError,
    set: (key, value) => setEdits((current) => ({ ...current, [key]: value })),
    setIdleRule: (key, value) =>
      setEdits((current) => ({ ...current, idleRule: { ...current.idleRule, [key]: value } })),
    setAutonomy: (actionType, level) =>
      setEdits((current) => ({
        ...current,
        autonomy: { ...current.autonomy, [actionType]: level },
      })),
    setProtectedIds: (ids) => setEdits((current) => ({ ...current, protectedIds: ids })),
    discard: () => {
      setEdits({});
      setSaveError(null);
    },
    save: () => {
      if (changes.length === 0 || check.values === null || saving) return;
      save.mutate({ draft, saved });
    },
  };
}
