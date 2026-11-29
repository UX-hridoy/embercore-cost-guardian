"use client";

import { Ellipsis } from "lucide-react";
import Link from "next/link";

import { showToast } from "@/components/guardian/toast/toast";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Icon } from "@/components/ui/icon";

import { ACTIVITY_PATH } from "../../shell/nav-items";

type RowMenuProps = {
  title: string;
  /** The address that opens this finding's review panel (`?finding=…`). */
  reviewHref: string;
};

/**
 * The "…" menu of a findings row that has no Review button (board 06.1,
 * table row menu): View details opens the review panel, View in activity
 * goes to the log, Copy link copies the panel's address.
 */
export function RowMenu({ title, reviewHref }: RowMenuProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={`More actions: ${title}`}>
          <Icon icon={Ellipsis} />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuItem asChild>
          <Link href={reviewHref} scroll={false}>
            View details
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href={ACTIVITY_PATH}>View in activity</Link>
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => copyLink(reviewHref, title)}>Copy link</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Copies the full address of a finding's review, and says so. */
function copyLink(reviewHref: string, title: string): void {
  const url = new URL(reviewHref, window.location.href).toString();
  void navigator.clipboard.writeText(url).then(
    () => showToast({ title: "Link copied", detail: title }),
    () => showToast({ title: "Couldn’t copy the link", detail: url }),
  );
}
