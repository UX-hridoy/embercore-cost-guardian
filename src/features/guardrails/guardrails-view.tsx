"use client";

import { CircleAlert } from "lucide-react";
import { useId, useRef, useState } from "react";

import { ConfirmDialog } from "@/components/guardian/confirm-dialog/confirm-dialog";
import { PageBanner } from "@/components/guardian/page-banner/page-banner";
import { Button } from "@/components/ui/button";

import { formatClock, formatFirstName } from "../shared/format";
import { budgetCardView } from "./model/budget-card";
import { unsavedMessage } from "./model/changes";
import { protectedRows, protectOptions } from "./model/protected";
import { BudgetCard } from "./parts/budget-card";
import { ProtectDialog } from "./parts/protect-dialog";
import { ProtectedCard } from "./parts/protected-card";
import { AutonomyCard, IdleRuleCard } from "./parts/rule-cards";
import type { GuardrailsData } from "./use-guardrails-data";
import { useGuardrailsForm } from "./use-guardrails-form";
import { useLeaveGuard } from "./use-leave-guard";

/** How many changes the "Leave without saving?" dialog lists before it sums up the rest. */
const LISTED_CHANGES = 3;

/**
 * The Guardrails page with its data (Figma 04.1 to 04.3): the heading
 * with Discard and Save changes, the unsaved-changes banner, and the four
 * cards, which all edit one draft. Switching hard stop on, protecting a
 * resource and leaving with unsaved changes each open their dialog.
 */
export function GuardrailsView({ data }: { data: GuardrailsData }) {
  const headingId = useId();
  const pageRef = useRef<HTMLElement>(null);
  const form = useGuardrailsForm(data);
  const [confirmingHardStop, setConfirmingHardStop] = useState(false);
  const [protecting, setProtecting] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const dirty = form.changes.length > 0;
  // While Save is sending, the changes are on their way: leaving loses nothing, so nothing is asked.
  const guard = useLeaveGuard(dirty && !form.saving);

  const invalid = Object.keys(form.check.errors).length;
  const rows = protectedRows(data.instances, form.draft.protectedIds, form.saved.protectedIds);
  const { settings } = data;
  const pausedNote =
    settings.paused && form.draft.paused && settings.pausedBy && settings.pausedAt
      ? `Paused by ${formatFirstName(settings.pausedBy)} at ${formatClock(settings.pausedAt)}. No new findings until you resume.`
      : null;
  const neverTouched = rows[0]?.name;

  /** "Show me" (04.2): focus the first field that needs fixing. */
  const showFirstError = () =>
    pageRef.current?.querySelector<HTMLElement>("[aria-invalid='true']")?.focus();

  /**
   * Save and Discard turn off once pressed, which would drop keyboard focus
   * to the page. Focus moves to the page heading first, so the next Tab
   * continues from the top of the form; the toast announces the result.
   */
  const keepFocus = (run: () => void) => () => {
    headingRef.current?.focus();
    run();
  };

  const listed = form.changes.slice(0, LISTED_CHANGES);
  const rest = form.changes.length - listed.length;

  return (
    <section ref={pageRef} aria-labelledby={headingId} className="flex flex-col gap-6 p-6">
      <div className="flex items-center gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h2
            id={headingId}
            ref={headingRef}
            tabIndex={-1}
            className="text-title-lg text-foreground outline-none"
          >
            Guardrails
          </h2>
          <p className="text-muted-foreground text-sm">
            The limits Guardian works inside. It never crosses them.
          </p>
        </div>
        <Button
          variant="outline"
          disabled={!dirty || form.saving}
          onClick={keepFocus(form.discard)}
        >
          Discard
        </Button>
        <Button disabled={!form.canSave} loading={form.saving} onClick={keepFocus(form.save)}>
          Save changes
        </Button>
      </div>

      {form.saveError ? (
        <PageBanner
          tone="danger"
          icon={CircleAlert}
          message={`Couldn’t save everything. ${form.saveError}`}
        />
      ) : dirty ? (
        <PageBanner
          tone="info"
          icon={CircleAlert}
          message={unsavedMessage(form.changes.length, invalid)}
          action={invalid ? { label: "Show me", onClick: showFirstError } : undefined}
        />
      ) : null}

      <BudgetCard
        view={budgetCardView(data.budget, data.project, data.now)}
        form={form}
        onHardStopOn={() => setConfirmingHardStop(true)}
      />
      <div className="flex items-start gap-4">
        <AutonomyCard form={form} />
        <IdleRuleCard form={form} pausedNote={pausedNote} />
      </div>
      <ProtectedCard
        rows={rows}
        onRemove={(id) =>
          form.setProtectedIds(form.draft.protectedIds.filter((entry) => entry !== id))
        }
        onProtect={() => setProtecting(true)}
      />

      <ProtectDialog
        open={protecting}
        onOpenChange={setProtecting}
        options={protectOptions(
          data.instances,
          data.insights,
          data.readings,
          form.draft.protectedIds,
          data.now,
        )}
        onProtect={(ids) => form.setProtectedIds([...form.draft.protectedIds, ...ids])}
      />
      <ConfirmDialog
        open={confirmingHardStop}
        onOpenChange={setConfirmingHardStop}
        title="Turn on hard stop?"
        description="At 100% Guardian stops jobs without asking first."
        rows={[
          { icon: "stop", label: "Stops", value: "Every unprotected job, gracefully" },
          { icon: "keep", label: "Kept", value: "Disks, and each job’s last checkpoint" },
          {
            icon: "lock",
            label: "Never",
            value: neverTouched
              ? `Protected resources, such as ${neverTouched}`
              : "Protected resources. None is protected yet",
          },
        ]}
        confirmLabel="Turn on hard stop"
        onConfirm={() => {
          form.set("hardStop", true);
          setConfirmingHardStop(false);
        }}
      />
      <ConfirmDialog
        open={guard.pending !== null}
        onOpenChange={(open) => (open ? undefined : guard.stay())}
        title="Leave without saving?"
        description={`${unsavedMessage(form.changes.length, 0).replace(/\.$/, "")} will be lost.`}
        rows={[
          ...listed.map((change) => ({
            icon: "lose" as const,
            label: change.label,
            value: change.value,
          })),
          ...(rest > 0
            ? [
                {
                  icon: "info" as const,
                  label: "And more",
                  value: `${rest} more ${rest === 1 ? "change" : "changes"}`,
                },
              ]
            : []),
        ]}
        cancelLabel="Keep editing"
        confirmLabel="Discard changes"
        onConfirm={guard.leave}
      />
    </section>
  );
}
