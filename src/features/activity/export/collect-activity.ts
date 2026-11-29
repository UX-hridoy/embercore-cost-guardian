/**
 * Every row of a filtered view, not only the pages already on screen: the
 * export reads the log from the top, 500 rows at a time (the most one
 * request may ask for), each time continuing after the last row it has
 * (`before`). Paging by row keeps the result whole even if new rows
 * arrive on top meanwhile.
 */
import type { ActivityEvent, ActivityFilter, ApiClient } from "@/api";

/** Rows per request: the API's upper limit. */
export const EXPORT_PAGE_SIZE = 500;

/** Reads all rows matching `filter` (who acted and since when), newest first. */
export async function collectActivity(
  api: Pick<ApiClient, "getActivity">,
  filter: Omit<ActivityFilter, "before" | "limit">,
): Promise<ActivityEvent[]> {
  const rows: ActivityEvent[] = [];
  let before: string | undefined;
  for (;;) {
    const page = await api.getActivity({
      ...filter,
      limit: EXPORT_PAGE_SIZE,
      ...(before ? { before } : {}),
    });
    rows.push(...page);
    const last = page.at(-1);
    if (page.length < EXPORT_PAGE_SIZE || !last) return rows;
    before = last.id;
  }
}
