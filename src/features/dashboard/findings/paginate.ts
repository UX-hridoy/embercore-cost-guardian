import { formatNumber } from "../../shared/format";

/** One page of a list, and the words under the table. */
export type Page<T> = { rows: T[]; page: number; pageCount: number; count: string };

/** The page sizes offered under the table. Figma draws 10. */
export const PAGE_SIZES = [10, 20, 50] as const;
export type PageSize = (typeof PAGE_SIZES)[number];

/**
 * Cuts out page `page` (counted from 1) of `rows`. A page past the end
 * becomes the last page, so a shrinking list never shows an empty page.
 */
export function paginate<T>(rows: readonly T[], page: number, size: number): Page<T> {
  const pageCount = Math.max(1, Math.ceil(rows.length / size));
  const current = Math.min(Math.max(1, page), pageCount);
  const slice = rows.slice((current - 1) * size, current * size);
  return {
    rows: slice,
    page: current,
    pageCount,
    count: `${formatNumber(slice.length)} of ${formatNumber(rows.length)} ${rows.length === 1 ? "finding" : "findings"}`,
  };
}
