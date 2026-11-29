/**
 * Where focus goes when the review panel closes and whatever opened it is
 * gone. After a stop, "Review & fix" leaves the page (the Idle Watchdog
 * zone turns "All clear"), so the kit cannot return focus to it and it
 * would fall to the top of the page. Instead it goes to the heading of the
 * section the opener was in: the zone, or the findings table.
 *
 * A section takes part by carrying `data-focus-home` with a name that stays
 * the same while its content changes ("Idle Watchdog", "findings").
 */
export const FOCUS_HOME_ATTRIBUTE = "data-focus-home";

/** The name of the section an element sits in, or null when it is in none. */
export function focusHomeOf(element: Element | null): string | null {
  return element?.closest(`[${FOCUS_HOME_ATTRIBUTE}]`)?.getAttribute(FOCUS_HOME_ATTRIBUTE) ?? null;
}

/**
 * Focuses the heading of the named section, if it is on the page. The
 * heading is made focusable by script only (`tabindex="-1"`), so it does
 * not join the Tab order. Returns whether it found one.
 */
export function focusHomeHeading(home: string): boolean {
  const section = [...document.querySelectorAll(`[${FOCUS_HOME_ATTRIBUTE}]`)].find(
    (element) => element.getAttribute(FOCUS_HOME_ATTRIBUTE) === home,
  );
  const heading = section?.querySelector<HTMLElement>("h2, h3");
  if (!heading) return false;
  if (!heading.hasAttribute("tabindex")) heading.setAttribute("tabindex", "-1");
  heading.focus({ preventScroll: true });
  heading.scrollIntoView?.({ block: "nearest" });
  return true;
}

/** The sections an insight type belongs to, in the order to try them. */
export function focusHomesFor(type: string | undefined): string[] {
  if (type === "budget-forecast") return ["Spend Guardrails", "findings"];
  if (type) return ["Idle Watchdog", "findings"];
  return ["findings"];
}
