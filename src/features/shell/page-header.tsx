"use client";

import { PanelLeft, SlidersHorizontal } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";

import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";

import { BrowserOnly } from "../shared/browser-only";
import { HeaderStatus, HeaderStatusFallback } from "./header-status";
import { GUARDRAILS_PATH, navItemForPath } from "./nav-items";
import { ProjectSelect } from "./project-select";

type PageHeaderProps = {
  /** Whether the sidebar is showing, announced by the toggle. */
  sidebarOpen: boolean;
  onToggleSidebar: () => void;
};

/**
 * The bar at the top of every page (Figma 01.1): the sidebar toggle, the
 * page title (the page's only h1), Guardian's status, the project and a
 * shortcut to Guardrails.
 */
export function PageHeader({ sidebarOpen, onToggleSidebar }: PageHeaderProps) {
  const title = navItemForPath(usePathname())?.label ?? "Embercore";

  return (
    <header className="border-border-subtle flex items-center gap-2 border-b px-6 py-1.5">
      <Button
        variant="ghost"
        size="icon"
        className="size-7"
        aria-label="Toggle sidebar"
        aria-expanded={sidebarOpen}
        aria-controls="app-sidebar"
        onClick={onToggleSidebar}
      >
        <Icon icon={PanelLeft} />
      </Button>
      <span aria-hidden="true" className="bg-border-subtle h-3.75 w-px" />
      <h1 className="text-foreground text-sm font-medium">{title}</h1>
      <span className="min-w-0 flex-1" />
      <Suspense fallback={<HeaderStatusFallback />}>
        <BrowserOnly>
          <HeaderStatus />
        </BrowserOnly>
      </Suspense>
      <ProjectSelect />
      <Button asChild variant="secondary" size="icon">
        <Link href={GUARDRAILS_PATH} aria-label="Guardrails">
          <Icon icon={SlidersHorizontal} />
        </Link>
      </Button>
    </header>
  );
}
