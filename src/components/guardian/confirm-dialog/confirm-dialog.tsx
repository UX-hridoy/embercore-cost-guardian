"use client";

import { TriangleAlert } from "lucide-react";
import { useRef } from "react";

import {
  KeyValueList,
  KeyValueRow,
  type KeyValueIcon,
} from "@/components/guardian/key-value-row/key-value-row";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Icon } from "@/components/ui/icon";

/** One line of "what will change": an icon tile, a small caps label and the fact. */
type ConfirmDialogRow = {
  /** "stop", "keep", "lose", "save", "lock", "time", "restart" or "info". Picks the icon and its color. */
  icon: KeyValueIcon;
  /** The small caps word that names the fact: "Kept", "Missing", "Saves". Each row needs a different one. */
  label: string;
  /** The fact itself: "The 80 GB disk stays attached". It wraps when it is long. */
  value: string;
  /** A figure that goes with the fact, already formatted: "up to $215.28/day". */
  amount?: string;
};

type ConfirmDialogProps = {
  /** Whether the dialog is showing. The screen owns this. */
  open: boolean;
  /** Called with `false` when the person cancels: the Cancel button, Escape, or a click on the dimmed page. */
  onOpenChange: (open: boolean) => void;
  /** The question, in the product's words: "Stop without a safety copy?" */
  title: string;
  /** One line under the title that says what happens: "The cluster stops now and no snapshot is taken." */
  description: string;
  /** What will change, top to bottom: what stops, what is kept, what is missing, what it saves. */
  rows: readonly ConfirmDialogRow[];
  /**
   * The red button's text. It states the action in words, "Stop without
   * snapshot", never just "OK" or "Confirm".
   */
  confirmLabel: string;
  /** The safe button's text. "Cancel" unless the screen needs another word. */
  cancelLabel?: string;
  /**
   * Set it while the action runs. The red button shows a spinner, Cancel
   * is switched off, and Escape or a click outside no longer closes the
   * dialog, so it cannot vanish in the middle of the work.
   */
  loading?: boolean;
  /** The red button's text while loading, saying what is happening: "Stopping". Left out, `confirmLabel` stays. */
  loadingLabel?: string;
  /** Called when the red button is pressed. The screen runs the action and then closes the dialog. */
  onConfirm: () => void;
};

/**
 * A second, explicit confirmation before a risky action: "Stop without a
 * safety copy?", "Turn on hard stop?". It states what is kept and what is
 * missing, then offers Cancel and one red button.
 *
 * It is the kit `Dialog` put together one fixed way: a red warning badge,
 * the title and description, a `KeyValueList` of icon rows, and the two
 * buttons. The screen passes text and handlers; it cannot rearrange the
 * parts.
 *
 * Behavior, from the design notes:
 * - Focus starts on Cancel, the safe choice, so Enter or Space right after
 *   it opens never confirms.
 * - Escape and a click on the dimmed page cancel, except while `loading`.
 * - When it closes, focus returns to whatever had focus when it opened,
 *   usually the button that asked for it.
 *
 * To a screen reader it is an alert dialog (`role="alertdialog"`): a
 * dialog that interrupts to ask for an answer. The title and description
 * are read when it opens.
 *
 * It holds no state and runs no action of its own.
 */
function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  rows,
  confirmLabel,
  cancelLabel = "Cancel",
  loading = false,
  loadingLabel,
  onConfirm,
}: ConfirmDialogProps) {
  const cancelRef = useRef<HTMLButtonElement>(null);
  /** Whatever had focus when the dialog opened: the button or menu that asked for it. */

  /** Stops Escape and outside clicks from closing the dialog while the action runs. */
  const stayOpenWhileLoading = (event: Event) => {
    if (loading) event.preventDefault();
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (loading && !next) return;
        onOpenChange(next);
      }}
    >
      <DialogContent
        role="alertdialog"
        onOpenAutoFocus={(event) => {
          /* Focus starts on the safe choice, so a reflex Enter cancels and never confirms. */
          event.preventDefault();
          cancelRef.current?.focus();
        }}
        onEscapeKeyDown={stayOpenWhileLoading}
        onInteractOutside={stayOpenWhileLoading}
      >
        <div className="flex items-start gap-3.5">
          <span
            data-slot="confirm-dialog-icon"
            aria-hidden="true"
            className="border-status-danger-border bg-status-danger-subtle text-status-danger flex size-9 shrink-0 items-center justify-center rounded-full border"
          >
            <Icon icon={TriangleAlert} />
          </span>
          <DialogHeader className="min-w-0 flex-1">
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>{description}</DialogDescription>
          </DialogHeader>
        </div>
        {rows.length > 0 ? (
          /* Figma draws a line above the first row here too, unlike the panel's list. */
          <KeyValueList className="border-border-subtle border-t">
            {rows.map((row) => (
              <KeyValueRow
                key={row.label}
                layout="icon"
                icon={row.icon}
                label={row.label}
                value={row.value}
                amount={row.amount}
              />
            ))}
          </KeyValueList>
        ) : null}
        <DialogFooter>
          <DialogClose asChild>
            <Button ref={cancelRef} variant="outline" disabled={loading}>
              {cancelLabel}
            </Button>
          </DialogClose>
          <Button variant="destructive" loading={loading} onClick={onConfirm}>
            {loading && loadingLabel ? loadingLabel : confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export { ConfirmDialog };
export type { ConfirmDialogProps, ConfirmDialogRow };
