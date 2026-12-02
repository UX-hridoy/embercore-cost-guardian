"use client";

import { useState, type ReactNode } from "react";

import { PortalContainerProvider } from "@/components/ui/portal-container";
import { cn } from "@/lib/utils";

import { ActionWatchProvider } from "../review/action-watch";
import { AppSidebar } from "./app-sidebar";
import { BusyProvider, useBusyState } from "./busy-context";
import { PageHeader } from "./page-header";
import { ScenarioSwitcher } from "./scenario-switcher";
import { useIsWide } from "./use-is-wide";

/**
 * The frame every page shares (Figma 01.1): the sidebar on the left and
 * the page on a rounded panel beside it, with the page header on top.
 *
 * On very wide screens the page content stops at the page width
 * (`max-w-page`, 1400px) and sits centered; the header still fills the panel.
 *
 * The sidebar shows from 1280px wide and hides behind the header's toggle
 * below that (Figma 01.12). Until someone presses the toggle the width
 * decides, in CSS alone, so the first paint is right at any width; after
 * that the toggle decides at every width.
 *
 * Menus, select lists and tooltips opened on the page are placed inside
 * `main` (the portal container), so they sit in a landmark and screen
 * reader users who move by landmark find them (axe rule `region`). The
 * review panel places its own inside the panel; dialogs use the body.
 */
export function AppShell({ children }: { children: ReactNode }) {
  /** null: follow the width. true or false: the person chose. */
  const [chosen, setChosen] = useState<boolean | null>(null);
  const [busy, setBusy] = useBusyState();
  // A state ref, so the provider updates once `main` exists; until then content goes to <body>.
  const [main, setMain] = useState<HTMLElement | null>(null);

  const isWide = useIsWide();
  const showing = chosen ?? isWide;

  return (
    <div className="bg-sidebar flex min-h-svh">
      <div
        id="app-sidebar"
        className={cn(
          "sticky top-0 h-svh shrink-0",
          chosen === null ? "hidden xl:block" : chosen ? "block" : "hidden",
        )}
      >
        <AppSidebar />
      </div>
      <div className="flex min-w-0 flex-1 flex-col py-2 pr-2">
        <main
          ref={setMain}
          aria-busy={busy || undefined}
          className="bg-background flex min-w-0 flex-1 flex-col rounded-xl"
        >
          <PortalContainerProvider container={main}>
            <PageHeader sidebarOpen={showing} onToggleSidebar={() => setChosen(!showing)} />
            <BusyProvider setBusy={setBusy}>
              <ActionWatchProvider>
                {/* On wide screens the page stops at the page width, centered under the full-width header. */}
                <div className="max-w-page mx-auto flex w-full min-w-0 flex-1 flex-col">
                  {children}
                </div>
              </ActionWatchProvider>
            </BusyProvider>
          </PortalContainerProvider>
        </main>
      </div>
      <ScenarioSwitcher />
    </div>
  );
}
