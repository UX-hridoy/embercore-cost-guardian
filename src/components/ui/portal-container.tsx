"use client";

import { createContext, useContext, type ReactNode } from "react";

/**
 * Where floating content (menus, popovers, select lists, tooltips) is
 * placed in the page.
 *
 * Floating content is drawn in a "portal": React renders it inside the
 * component that opens it, but the browser places it elsewhere in the
 * page so no card's `overflow-hidden` can clip it. By default that is the
 * end of `<body>`, which sits outside every landmark, so screen reader
 * users who move by landmark never find an open menu (axe rule `region`).
 *
 * A provider names a better place: the app shell gives the `main`
 * element, and the Sheet gives its own panel, so a menu opened in the
 * panel stays inside the panel's dialog. Without a provider, or before
 * the element exists, content goes to `<body>` as before.
 *
 * The element must not have `transform`, `filter` or `contain` set: those
 * would trap the floating content's fixed position and let the element's
 * overflow clip it. `main` and the Sheet panel have none.
 */
const PortalContainerContext = createContext<HTMLElement | null>(null);

type PortalContainerProviderProps = {
  /** The element floating content is placed in. `null` means `<body>`. */
  container: HTMLElement | null;
  /** The part of the page whose floating content goes there. */
  children: ReactNode;
};

/** Sends the floating content of everything inside it to `container`. */
function PortalContainerProvider({ container, children }: PortalContainerProviderProps) {
  return <PortalContainerContext value={container}>{children}</PortalContainerContext>;
}

/**
 * The element the nearest provider names, or `null` for `<body>`. Kit
 * content components pass it to their Radix `Portal` as `container`.
 */
function usePortalContainer(): HTMLElement | null {
  return useContext(PortalContainerContext);
}

export { PortalContainerProvider, usePortalContainer };
