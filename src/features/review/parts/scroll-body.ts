/**
 * Makes the panel's scrolling middle a keyboard stop with a name (WCAG
 * 2.1.1): its content is often taller than the window and holds nothing
 * focusable, so without it "What will change" could not be reached by
 * keyboard. A named region, because a plain `div` may not carry a label.
 * The kit's `SheetBody` draws the focus ring.
 */
export const SCROLL_BODY = {
  tabIndex: 0,
  role: "region",
  "aria-label": "Finding details",
} as const;
