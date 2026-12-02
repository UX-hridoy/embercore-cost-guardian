import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

/**
 * The merger has to know which of our own token names are what kind of
 * thing. Tailwind's `text-` prefix is used for both size and color, so
 * without this list `text-title-md` would be taken for a color and dropped
 * whenever a real color such as `text-foreground` followed it.
 *
 * Keep these lists in step with the files they come from. A missing name
 * does not break the build: the class is silently lost or not overridden,
 * which is much harder to notice.
 */
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      /* The text styles in src/styles/typography.css */
      text: [
        "label-caps",
        "axis",
        "caption",
        "mono-sm",
        "title-md",
        "title-lg",
        "figure-lg",
        "metric-xs",
        "metric-sm",
        "metric-md",
        "metric-lg",
        "metric-xl",
        "avatar",
      ],
      /* The named shadows and corner sizes in src/styles/theme.css */
      shadow: ["card", "overlay", "glow-primary", "glow-destructive"],
      "inset-shadow": ["raised", "raised-soft"],
      radius: ["checkbox", "skeleton", "status-badge", "bar"],
      /* The page width in src/styles/theme.css (`max-w-page`) */
      container: ["page"],
    },
    classGroups: {
      /*
       * The kit focus ring width in src/styles/theme.css (`ring-focus`).
       * Without this, the merger takes it for a ring color and drops the
       * real color (`ring-ring/55`) beside it.
       */
      "ring-w": [{ ring: ["focus"] }],
    },
  },
});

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
