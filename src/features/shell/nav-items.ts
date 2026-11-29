/**
 * The sidebar's links, in the order Figma 01.1 draws them. Pages outside
 * Cost Guardian are drawn in the product but are not part of this
 * prototype; they all lead to one "not part of this prototype" page.
 */
import {
  Activity,
  BarChart3,
  CircleHelp,
  CreditCard,
  LayoutDashboard,
  Search,
  Server,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Users,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  /** The link's words, also the page title. */
  label: string;
  icon: LucideIcon;
  href: string;
};

/** Where every page outside this prototype leads. */
export const NOT_IN_PROTOTYPE_PATH = "/not-in-prototype";

/** Pages that exist in the product but not in this prototype, by the last part of their address. */
export const OUTSIDE_PAGES = {
  overview: "Overview",
  instances: "Instances",
  billing: "Billing",
  "usage-reports": "Usage reports",
  team: "Team",
  settings: "Settings",
  "get-help": "Get help",
  search: "Search",
} as const;

export type OutsidePage = keyof typeof OUTSIDE_PAGES;

const outside = (page: OutsidePage, icon: LucideIcon): NavItem => ({
  label: OUTSIDE_PAGES[page],
  icon,
  href: `${NOT_IN_PROTOTYPE_PATH}/${page}`,
});

export const COST_GUARDIAN_PATH = "/cost-guardian";
export const FINDINGS_PATH = "/cost-guardian/findings";
export const GUARDRAILS_PATH = "/guardrails";
export const ACTIVITY_PATH = "/activity";

export const MAIN_NAV: readonly NavItem[] = [
  outside("overview", LayoutDashboard),
  outside("instances", Server),
  { label: "Cost Guardian", icon: ShieldCheck, href: COST_GUARDIAN_PATH },
  { label: "Guardrails", icon: SlidersHorizontal, href: GUARDRAILS_PATH },
  { label: "Activity", icon: Activity, href: ACTIVITY_PATH },
];

export const ACCOUNT_NAV: readonly NavItem[] = [
  outside("billing", CreditCard),
  outside("usage-reports", BarChart3),
  outside("team", Users),
];

export const FOOTER_NAV: readonly NavItem[] = [
  outside("settings", Settings),
  outside("get-help", CircleHelp),
  outside("search", Search),
];

const ALL_NAV = [...MAIN_NAV, ...ACCOUNT_NAV, ...FOOTER_NAV];

/**
 * The nav item a path belongs to: the item whose address is the path, or
 * the start of it (the findings page belongs to Cost Guardian).
 */
export function navItemForPath(pathname: string): NavItem | undefined {
  return ALL_NAV.filter(
    (item) => pathname === item.href || pathname.startsWith(`${item.href}/`),
  ).sort((a, b) => b.href.length - a.href.length)[0];
}

/** True when `page` names one of the pages outside this prototype. */
export function isOutsidePage(page: string): page is OutsidePage {
  return Object.hasOwn(OUTSIDE_PAGES, page);
}
