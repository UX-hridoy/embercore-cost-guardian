"use client";

import Link from "next/link";

import { Button } from "@/components/ui/button";

type ReviewButtonProps = {
  /** The address that opens the review panel (`?finding=…`). */
  href: string;
  label: string;
  variant?: "default" | "outline";
  size?: "default" | "sm";
  /** Accessible name when the visible label alone is not enough ("Review: 3 H100s look idle"). */
  ariaLabel?: string;
  /**
   * True while approving is refused (stale data, edge case A12): the button
   * is shown but disabled, and points screen readers at the reason.
   */
  blocked?: boolean;
  /** The id of the text that gives the reason (the stale-data banner). */
  blockedReasonId?: string;
};

/**
 * The button that opens a finding's review. A real link while it can be
 * used, so it can be opened in a new tab; a disabled button while approving
 * is refused, because a disabled link does not exist in HTML.
 */
export function ReviewButton({
  href,
  label,
  variant = "default",
  size = "default",
  ariaLabel,
  blocked = false,
  blockedReasonId,
}: ReviewButtonProps) {
  if (blocked) {
    return (
      <Button
        variant={variant}
        size={size}
        disabled
        aria-label={ariaLabel}
        aria-describedby={blockedReasonId}
      >
        {label}
      </Button>
    );
  }
  return (
    <Button asChild variant={variant} size={size}>
      <Link href={href} scroll={false} aria-label={ariaLabel}>
        {label}
      </Link>
    </Button>
  );
}
