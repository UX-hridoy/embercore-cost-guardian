import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Joins class names and resolves Tailwind conflicts, keeping the last one.
 *
 * `cn("px-2", isWide && "px-4")` returns `"px-4"` when `isWide` is true.
 * Every component uses this so a caller can pass `className` and safely
 * override a default.
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
