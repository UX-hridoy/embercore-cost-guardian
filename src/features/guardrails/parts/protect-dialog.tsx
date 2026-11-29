"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

import { formatCount } from "../../shared/format";
import { searchOptions, type ProtectOption } from "../model/protected";

type ProtectDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Every running resource; the protected ones are shown checked and disabled. */
  options: readonly ProtectOption[];
  /** Called with the ids the person chose. */
  onProtect: (ids: string[]) => void;
};

/**
 * "Protect a resource" (board 06.1): a search field, then a checkbox per
 * running resource. One already protected is checked and disabled, and
 * says so. The button counts what will be protected ("Protect 1
 * resource"); with nothing chosen it is switched off.
 *
 * Choosing adds to the page's draft, like every other change on
 * Guardrails; "Save changes" sends it (`setProtected`). Focus starts in
 * the search field and returns to "Protect a resource" when it closes.
 */
export function ProtectDialog(props: ProtectDialogProps) {
  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      {/* Remounted each time it opens, so it starts with nothing chosen. */}
      {props.open ? <ProtectForm {...props} /> : null}
    </Dialog>
  );
}

function ProtectForm({ onOpenChange, options, onProtect }: ProtectDialogProps) {
  const [search, setSearch] = useState("");
  const [chosen, setChosen] = useState<string[]>([]);
  const shown = searchOptions(options, search);

  return (
    <DialogContent>
      <DialogHeader>
        <DialogTitle>Protect a resource</DialogTitle>
        <DialogDescription>Guardian still reports on these, but never acts.</DialogDescription>
      </DialogHeader>
      <div className="flex flex-col gap-4">
        <Input
          type="search"
          aria-label="Search clusters"
          placeholder="Search clusters"
          autoComplete="off"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        {shown.length ? (
          <ul aria-label="Running resources" className="flex flex-col gap-4">
            {shown.map((option) => (
              <li key={option.id}>
                <Checkbox
                  label={option.name}
                  description={option.description}
                  checked={option.protected || chosen.includes(option.id)}
                  disabled={option.protected}
                  onCheckedChange={(checked) =>
                    setChosen((current) =>
                      checked === true
                        ? [...current, option.id]
                        : current.filter((id) => id !== option.id),
                    )
                  }
                />
              </li>
            ))}
          </ul>
        ) : (
          <p role="status" className="text-muted-foreground text-sm">
            No running resource matches “{search.trim()}”.
          </p>
        )}
      </div>
      <DialogFooter>
        <Button variant="outline" onClick={() => onOpenChange(false)}>
          Cancel
        </Button>
        <Button
          disabled={chosen.length === 0}
          onClick={() => {
            onProtect(chosen);
            onOpenChange(false);
          }}
        >
          {chosen.length ? `Protect ${formatCount(chosen.length, "resource")}` : "Protect"}
        </Button>
      </DialogFooter>
    </DialogContent>
  );
}
