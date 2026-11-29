"use client";

import { useId, useState, type FormEvent } from "react";

import type { BudgetWithLimit } from "@/api";
import { KeyValueList, KeyValueRow } from "@/components/guardian/key-value-row/key-value-row";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { formatWholeMoney } from "../shared/format";
import { useUpdateBudget } from "../shared/queries/use-update-budget";
import { budgetScope } from "../shell/current-user";
import { parseLimit, raiseRows, suggestedLimit } from "./raise-budget";

type RaiseBudgetDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The budget as it is now. */
  budget: BudgetWithLimit;
  /** The project, for the description: "Project llm-research, this month and after." */
  project: string;
  /** "Now" on the data layer's clock, for the forecast. */
  now: number;
  /** Called once the new limit is saved. */
  onRaised?: () => void;
};

/**
 * "Raise the budget" (board 06.1): one field for the new monthly limit,
 * and what it changes, worked out as the person types. Raising calls
 * `updateBudget`; the data layer then moves a waiting rule's trigger with
 * the new limit and closes a budget finding the forecast no longer reaches.
 *
 * Focus starts in the field. A limit that cannot be used says why under
 * the field once the person leaves it or submits (`aria-invalid`, read with the field); a refusal from the data
 * layer is shown the same way. While saving, the dialog cannot be closed,
 * so nobody is left wondering whether the change went through.
 */
export function RaiseBudgetDialog(props: RaiseBudgetDialogProps) {
  return (
    <Dialog
      open={props.open}
      onOpenChange={(next) => (next ? props.onOpenChange(true) : undefined)}
    >
      {/* Remounted each time it opens, so it starts from the suggestion. */}
      {props.open ? <RaiseBudgetForm {...props} /> : null}
    </Dialog>
  );
}

function RaiseBudgetForm({ onOpenChange, budget, project, now, onRaised }: RaiseBudgetDialogProps) {
  const update = useUpdateBudget(budgetScope(project));
  const [text, setText] = useState(() => formatWholeMoney(suggestedLimit(budget, now)));
  const [touched, setTouched] = useState(false);
  const fieldId = useId();
  const errorId = useId();
  const parsed = parseLimit(text, budget.limit);
  const limit = parsed.ok ? parsed.limit : null;
  const error = touched && !parsed.ok ? parsed.error : (update.error?.message ?? null);

  const close = () => {
    if (update.isPending) return;
    onOpenChange(false);
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    setTouched(true);
    if (limit === null || update.isPending) return;
    update.mutate(
      { limit },
      {
        onSuccess: () => {
          onOpenChange(false);
          onRaised?.();
        },
      },
    );
  };

  return (
    <DialogContent
      onEscapeKeyDown={(event) => (update.isPending ? event.preventDefault() : close())}
      onPointerDownOutside={(event) => (update.isPending ? event.preventDefault() : close())}
    >
      <form onSubmit={submit} className="flex flex-col gap-5" noValidate>
        <DialogHeader>
          <DialogTitle>Raise the budget</DialogTitle>
          <DialogDescription>Project {project}, this month and after.</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor={fieldId}>New monthly limit</Label>
            <Input
              id={fieldId}
              inputMode="decimal"
              autoComplete="off"
              value={text}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? errorId : undefined}
              onChange={(event) => {
                setText(event.target.value);
                update.reset();
              }}
              // Checked when the person leaves the field or submits, not at every key.
              onBlur={() => setTouched(true)}
            />
            {error ? (
              <p id={errorId} role="alert" className="text-destructive text-sm">
                {error}
              </p>
            ) : null}
          </div>
          {limit !== null ? (
            <KeyValueList aria-live="polite">
              {raiseRows(budget, limit, now).map((row) => (
                <KeyValueRow
                  key={row.label}
                  layout="icon"
                  icon={row.icon}
                  label={row.label}
                  value={row.value}
                />
              ))}
            </KeyValueList>
          ) : null}
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" disabled={update.isPending} onClick={close}>
            Cancel
          </Button>
          <Button type="submit" loading={update.isPending}>
            {limit !== null ? `Raise to ${formatWholeMoney(limit)}` : "Raise budget"}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  );
}
