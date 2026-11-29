"use client";

import { Bell, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { LogoMark } from "@/components/ui/logo-mark";
import {
  Sidebar,
  SidebarActions,
  SidebarFooter,
  SidebarGroup,
  SidebarHeader,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarNav,
} from "@/components/ui/sidebar";

import { CURRENT_USER } from "./current-user";
import {
  ACCOUNT_NAV,
  FINDINGS_PATH,
  FOOTER_NAV,
  MAIN_NAV,
  navItemForPath,
  type NavItem,
} from "./nav-items";

function NavLinks({ items, current }: { items: readonly NavItem[]; current?: NavItem }) {
  return items.map((item) => (
    <SidebarMenuItem key={item.href}>
      <SidebarMenuButton asChild>
        <Link href={item.href} aria-current={item === current ? "page" : undefined}>
          <Icon icon={item.icon} />
          <span>{item.label}</span>
        </Link>
      </SidebarMenuButton>
    </SidebarMenuItem>
  ));
}

/**
 * The left column of every page (Figma 01.1): brand, the two quick
 * actions, the navigation with the current page marked, and the account.
 */
export function AppSidebar() {
  const current = navItemForPath(usePathname());

  return (
    <Sidebar className="h-full">
      <SidebarHeader>
        <LogoMark />
        Embercore
      </SidebarHeader>
      <SidebarActions>
        <Button asChild size="sm" className="flex-1">
          <Link href={FINDINGS_PATH}>
            <Icon icon={ShieldCheck} />
            Review findings
          </Link>
        </Button>
        {/* The notifications list (the bell's popover) is built in a later card. */}
        <Button variant="outline" size="icon" aria-label="Notifications" className="size-8">
          <Icon icon={Bell} />
        </Button>
      </SidebarActions>
      <SidebarNav aria-label="Main">
        <SidebarGroup>
          <NavLinks items={MAIN_NAV} current={current} />
        </SidebarGroup>
        <SidebarGroup label="Account">
          <NavLinks items={ACCOUNT_NAV} current={current} />
        </SidebarGroup>
        <SidebarGroup className="mt-auto">
          <NavLinks items={FOOTER_NAV} current={current} />
        </SidebarGroup>
      </SidebarNav>
      <SidebarFooter>
        <span
          aria-hidden="true"
          className="bg-sidebar-accent flex size-8 shrink-0 items-center justify-center rounded-md text-xs"
        >
          {CURRENT_USER.initials}
        </span>
        <span className="flex min-w-0 flex-col">
          <span className="truncate text-sm font-medium">{CURRENT_USER.name}</span>
          <span className="text-muted-foreground truncate text-xs">{CURRENT_USER.email}</span>
        </span>
      </SidebarFooter>
    </Sidebar>
  );
}
