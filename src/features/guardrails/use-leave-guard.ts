"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

/** The in-app address a click on this element would open, or null when it leaves the app or the page. */
function internalHref(target: EventTarget | null): string | null {
  if (!(target instanceof Element)) return null;
  const anchor = target.closest("a[href]");
  if (!(anchor instanceof HTMLAnchorElement)) return null;
  if (anchor.target && anchor.target !== "_self") return null;
  if (anchor.hasAttribute("download")) return null;
  const url = new URL(anchor.href, window.location.href);
  if (url.origin !== window.location.origin) return null;
  if (url.pathname === window.location.pathname) return null;
  return `${url.pathname}${url.search}${url.hash}`;
}

/**
 * Asks before leaving a page with unsaved changes (04.2's annotation),
 * with the app's own Confirm Dialog rather than the browser's prompt.
 *
 * While `active`, a click on any link to another page of the app is held
 * back (the click is caught on its way down, before the link's own
 * handler runs) and its address kept as `pending`. `leave()` goes there;
 * `stay()` forgets it. A click with a modifier key (open in a new tab) is
 * left alone, because it does not leave this page.
 *
 * Not covered: the browser's back button and closing or reloading the
 * tab. Both would need the browser's own prompt; a reload also restarts
 * the demo data, so there is nothing kept to lose.
 */
export function useLeaveGuard(active: boolean) {
  const router = useRouter();
  const [pending, setPending] = useState<string | null>(null);

  useEffect(() => {
    if (!active) return;
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const href = internalHref(event.target);
      if (!href) return;
      event.preventDefault();
      event.stopPropagation();
      setPending(href);
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [active]);

  return {
    pending,
    leave: () => {
      if (pending) router.push(pending);
      setPending(null);
    },
    stay: () => setPending(null),
  };
}
