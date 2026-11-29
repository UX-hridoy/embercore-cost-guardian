"use client";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import { useSnoozeInsight } from "../../shared/queries/use-insight-mutations";
import { useNow } from "../../shared/use-now";
import { snoozeOptions } from "../model/snooze-options";

type SnoozeMenuProps = {
  insightId: string;
  /** Called once the finding is snoozed (it has moved to Watching). */
  onSnoozed?: () => void;
  /** Called with the plain-English reason when the snooze is refused. */
  onError: (message: string) => void;
};

/**
 * "Snooze" and its menu (board 06.1): hide the finding until a moment,
 * each choice showing exactly when it ends. Calls `snoozeInsight`.
 *
 * It sits on the page (the Idle Watchdog card), not in a panel, so the menu
 * is not modal: a modal menu hides the whole page from screen readers
 * while its links stay focusable (accessibility A5). Focus still moves into
 * the menu, arrow keys move through it, and Escape returns to Snooze.
 */
export function SnoozeMenu({ insightId, onSnoozed, onError }: SnoozeMenuProps) {
  const now = useNow();
  const snooze = useSnoozeInsight();
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" loading={snooze.isPending}>
          Snooze
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-56">
        <DropdownMenuGroup label="Hide until">
          {snoozeOptions(now).map((option) => (
            <DropdownMenuItem
              key={option.label}
              onSelect={() =>
                snooze.mutate(
                  { id: insightId, until: option.until },
                  { onSuccess: onSnoozed, onError: (error) => onError(error.message) },
                )
              }
            >
              {option.label}
              {/* Read as "In 1 hour 09:04"; a space between flex items takes no room. */}{" "}
              <DropdownMenuShortcut>{option.when}</DropdownMenuShortcut>
            </DropdownMenuItem>
          ))}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
