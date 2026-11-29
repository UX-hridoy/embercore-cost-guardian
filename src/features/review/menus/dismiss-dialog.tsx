"use client";

import { useId, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";

import { formatCount } from "../../shared/format";
import { useDismissInsight, useSetProtected } from "../../shared/queries/use-insight-mutations";

/** The three answers of "Why dismiss this finding?" (board 06.1). */
type DismissChoice = "actually-busy" | "protect" | "not-now";

type DismissDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  insightId: string;
  /** The resource the answer applies to: its cluster id (for protecting) and name. */
  resource: { id: string; name: string };
  /** The "After “actually busy”" setting: how many days a busy answer mutes the resource. */
  muteDays: number;
  /** Called once the finding is dismissed, muted or its resource protected. */
  onDone: () => void;
};

/**
 * "Dismiss with a reason" (board 06.1): a radio choice of why, then
 * Dismiss. "It is actually busy" mutes idle findings for that resource for
 * the setting's days (`dismissInsight` with "actually-busy"); "Protect it"
 * marks the resource protected (`setProtected`); "Not now" dismisses this
 * finding only. A refusal is shown in the dialog in plain words.
 */
export function DismissDialog({
  open,
  onOpenChange,
  insightId,
  resource,
  muteDays,
  onDone,
}: DismissDialogProps) {
  const [choice, setChoice] = useState<DismissChoice>("actually-busy");
  const dismiss = useDismissInsight();
  const protect = useSetProtected();
  const errorId = useId();
  const pending = dismiss.isPending || protect.isPending;
  const error = dismiss.error ?? protect.error;

  const submit = () => {
    const finish = { onSuccess: onDone };
    if (choice === "protect") protect.mutate(resource.id, finish);
    else dismiss.mutate({ id: insightId, reason: choice }, finish);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (pending) return;
        if (!next) {
          dismiss.reset();
          protect.reset();
        }
        onOpenChange(next);
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Why dismiss this finding?</DialogTitle>
          <DialogDescription>Your answer applies to {resource.name} only.</DialogDescription>
        </DialogHeader>
        <RadioGroup
          aria-label="Reason"
          value={choice}
          onValueChange={(value) => setChoice(value as DismissChoice)}
          aria-describedby={error ? errorId : undefined}
          className="gap-4"
        >
          <RadioGroupItem
            value="actually-busy"
            label="It is actually busy"
            description={`Mutes idle findings here for ${formatCount(muteDays, "day")}.`}
          />
          <RadioGroupItem
            value="protect"
            label="Protect it"
            description="Guardian never flags or touches it again."
          />
          <RadioGroupItem
            value="not-now"
            label="Not now"
            description="Hides this finding. It can come back."
          />
        </RadioGroup>
        {error ? (
          <p id={errorId} role="alert" className="text-destructive text-sm">
            {error.message}
          </p>
        ) : null}
        <DialogFooter>
          <Button variant="outline" disabled={pending} onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button loading={pending} onClick={submit}>
            Dismiss
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
