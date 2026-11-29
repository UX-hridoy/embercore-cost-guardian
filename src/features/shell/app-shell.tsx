"use client";

import { useState, type ReactNode } from "react";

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
 * The sidebar shows from 1280px wide and hides behind the header's toggle
 * below that (Figma 01.12). Until someone presses the toggle the width
 * decides, in CSS alone, so the first paint is right at any width; after
 * that the toggle decides at every width.
 */
export function AppShell({ children }: { children: ReactNode }) {
  /** null: follow the width. true or false: the person chose. */
  const [chosen, setChosen] = useState<boolean | null>(null);
  const [busy, setBusy] = useBusyState();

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
          aria-busy={busy || undefined}
          className="bg-background flex min-w-0 flex-1 flex-col rounded-xl"
        >
          <PageHeader sidebarOpen={showing} onToggleSidebar={() => setChosen(!showing)} />
          <BusyProvider setBusy={setBusy}>
            <ActionWatchProvider>{children}</ActionWatchProvider>
          </BusyProvider>
        </main>
      </div>
      <ScenarioSwitcher />
    </div>
  );
}
