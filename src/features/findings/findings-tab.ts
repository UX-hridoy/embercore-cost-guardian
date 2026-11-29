/**
 * The findings page keeps its tab in the address (`?tab=watching`), so a
 * tab can be linked to and the back button returns to the previous one.
 * No `tab` means All findings.
 */
import type { FindingTab } from "../dashboard/model/finding-rows";

export const TAB_PARAM = "tab";

const TABS: readonly FindingTab[] = ["all", "needs-you", "watching", "done"];

/** The tab named in the address; anything unknown is All findings. */
export function tabFromParam(value: string | null): FindingTab {
  return TABS.find((tab) => tab === value) ?? "all";
}

/** The address of a tab, keeping the rest of the query (`?scenario=`). */
export function tabHref(current: URLSearchParams, tab: FindingTab): string {
  const next = new URLSearchParams(current);
  if (tab === "all") next.delete(TAB_PARAM);
  else next.set(TAB_PARAM, tab);
  const query = next.toString();
  return query ? `?${query}` : "?";
}

/** The line under the page heading, per tab (01.8, 01.9). */
export const TAB_DESCRIPTION: Record<FindingTab, string> = {
  all: "Everything Cost Guardian has flagged, proposed or done this month, with the money at stake.",
  "needs-you": "Findings that wait for your decision, with the money at stake.",
  watching: "Quiet resources Guardian is watching but will not touch, and why.",
  done: "What was done, dismissed or resolved this month.",
};
