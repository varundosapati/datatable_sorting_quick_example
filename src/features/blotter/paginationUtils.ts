import type { BatchMeta } from "./types";

/** Records fetched per backend batch. */
export const BATCH_SIZE = 500;
/** Records rendered per blotter page. Fixed for this feature. */
export const PAGE_SIZE = 20;
export const PAGES_PER_BATCH = BATCH_SIZE / PAGE_SIZE;

type Counted = Pick<BatchMeta, "count">;
type CountedWithMore = Pick<BatchMeta, "count" | "hasMore">;

/**
 * Maps a one-based global page to its batch and slice. Relies on the invariant
 * that every non-final logical batch holds exactly BATCH_SIZE records.
 */
export function getPageLocation(page: number) {
  if (!Number.isInteger(page) || page < 1) throw new Error("Invalid page");
  const batchIndex = Math.floor((page - 1) / PAGES_PER_BATCH);
  const start = ((page - 1) % PAGES_PER_BATCH) * PAGE_SIZE;
  return { batchIndex, start, end: start + PAGE_SIZE };
}

/** Last page that has data, from the loaded batches. 0 when there is no data. */
export function lastAvailablePage(batches: readonly Counted[]): number {
  if (batches.length === 0) return 0;
  const last = batches[batches.length - 1];
  return (batches.length - 1) * PAGES_PER_BATCH + Math.ceil(last.count / PAGE_SIZE);
}

export function isPageAvailable(page: number, batches: readonly Counted[]): boolean {
  return Number.isInteger(page) && page >= 1 && page <= lastAvailablePage(batches);
}

/** Rows on a page (0 when the page does not exist). */
export function rowsOnPage(page: number, batches: readonly Counted[]): number {
  if (!isPageAvailable(page, batches)) return 0;
  const { batchIndex, start } = getPageLocation(page);
  return Math.min(PAGE_SIZE, batches[batchIndex].count - start);
}

/** Next is enabled when another loaded page exists, or the last loaded batch has a continuation. */
export function canGoNext(page: number, batches: readonly CountedWithMore[]): boolean {
  const last = lastAvailablePage(batches);
  if (last === 0 || page < 1) return false;
  if (page < last) return true;
  return page === last && batches[batches.length - 1].hasMore;
}

export function canGoPrevious(page: number): boolean {
  return Number.isInteger(page) && page > 1;
}

/** One-based record range for the "Showing 501-520" text. */
export function pageRange(page: number, rowCount: number): { from: number; to: number } {
  if (rowCount <= 0) return { from: 0, to: 0 };
  const from = (page - 1) * PAGE_SIZE + 1;
  return { from, to: from + rowCount - 1 };
}

/** Compact page window: first, last loaded, and current +/- 2, with gaps marked "gap". */
export function pageWindow(page: number, last: number): Array<number | "gap"> {
  const wanted = new Set<number>([1, last]);
  for (let p = page - 2; p <= page + 2; p++) if (p >= 1 && p <= last) wanted.add(p);
  const sorted = [...wanted].sort((a, b) => a - b);
  const out: Array<number | "gap"> = [];
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) out.push("gap");
    out.push(p);
  });
  return out;
}
