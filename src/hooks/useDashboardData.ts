import { useCallback, useEffect, useRef, useState } from "react";
import { retrieveTradeRecords } from "../api/client";
import type { DashboardRecord } from "../utils/filterDashboardData";

// ---------------------------------------------------------------------------
// Constants matching the functional requirements
// ---------------------------------------------------------------------------
const BATCH_SIZE = 500;   // req 1  — records per backend call
const PAGE_SIZE  = 20;    // req 2  — rows displayed per frontend page
const PAGES_PER_BATCH = BATCH_SIZE / PAGE_SIZE; // req 3 — 25 pages per batch

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type Batch = {
  records: DashboardRecord[];
  nextCursor: string | null; // cursor to fetch the NEXT batch after this one
  hasMore: boolean;          // false = this is the last batch
};

export type UseDashboardDataResult = {
  /** All records loaded so far across all cached batches (req 9). */
  allRecord: DashboardRecord[];
  /** True while the initial batch is loading. */
  dataloading: boolean;
  /** Error message if the initial load failed; null otherwise. */
  dataError: string | null;
  /** Pass directly to DataTable's onFetchNextPage prop. */
  onFetchNextPage: (
    loadedCount: number,
    pageSize: number
  ) => Promise<{ records: DashboardRecord[]; total: number }>;
  /** Pass directly to DataTable's initialTotal prop.
   *  Reflects the max pages known from loaded batches.
   *  Grows as more batches are fetched; set to Infinity while hasMore is true
   *  so the DataTable doesn't cap pages prematurely (req 15). */
  knownTotal: number | undefined;
  /** Records per frontend page — pass as DataTable's pageSize. */
  pageSize: typeof PAGE_SIZE;
};

// ---------------------------------------------------------------------------
// Hook
// ---------------------------------------------------------------------------

export function useDashboardData(): UseDashboardDataResult {
  // Cache of all batches fetched so far, in order (req 9 — backward nav uses cache)
  const batchCache = useRef<Batch[]>([]);

  // Flat array of all records across all cached batches (req 10 — global numbering)
  const [allRecord, setAllRecord] = useState<DashboardRecord[]>([]);

  // Upper bound of known records. While hasMore=true we don't know the real
  // total, so we signal "more exist" via a large sentinel so the DataTable
  // doesn't disable Next prematurely (req 12, 15).
  const [knownTotal, setKnownTotal] = useState<number | undefined>(undefined);

  const [dataloading, setDataLoading] = useState(true);
  const [dataError, setDataError]     = useState<string | null>(null);

  // ---------------------------------------------------------------------------
  // Helpers
  // ---------------------------------------------------------------------------

  /** Rebuilds allRecord from the cache and updates knownTotal. */
  const syncFromCache = useCallback(() => {
    const batches = batchCache.current;
    const flat = batches.flatMap((b) => b.records);
    setAllRecord(flat);

    if (batches.length === 0) {
      // req 14 — empty dataset
      setKnownTotal(0);
      return;
    }

    const lastBatch = batches[batches.length - 1];
    if (!lastBatch.hasMore) {
      // Final batch loaded — exact total is known (req 11 — partial final batch)
      setKnownTotal(flat.length);
    } else {
      // More batches exist. Signal there are at least PAGES_PER_BATCH more
      // pages beyond what's loaded so Next stays enabled (req 15).
      setKnownTotal(flat.length + BATCH_SIZE);
    }
  }, []);

  // ---------------------------------------------------------------------------
  // Initial load — req 4: only the first batch on application load
  // ---------------------------------------------------------------------------

  useEffect(() => {
    let active = true;

    const load = async () => {
      try {
        const page = await retrieveTradeRecords(null, BATCH_SIZE);

        if (!active) return;

        batchCache.current = [page];
        syncFromCache();
        setDataError(null);
      } catch (err) {
        console.error("Trade records initial load error:", err);
        if (active) setDataError("Unable to load trade records from backend");
      } finally {
        if (active) setDataLoading(false);
      }
    };

    load();
    return () => { active = false; };
  }, [syncFromCache]);

  // ---------------------------------------------------------------------------
  // onFetchNextPage — called by DataTable when user pages beyond loaded records
  // req 5:  pages 1-25 served from cache (DataTable never calls this for them)
  // req 6:  use the cursor from the last cached batch
  // req 7:  pages 26-50 enabled after the second batch loads
  // req 8:  repeats for every subsequent batch
  // req 9:  backward nav uses the growing allRecord array (always cached)
  // req 11: partial final batch — hasMore=false, total = exact flat length
  // ---------------------------------------------------------------------------

  const onFetchNextPage = useCallback(
    async (
      loadedCount: number,
      _pageSize: number
    ): Promise<{ records: DashboardRecord[]; total: number }> => {
      const batches = batchCache.current;
      const lastBatch = batches[batches.length - 1];

      // Guard: if we already have all data, return empty (req 12)
      if (!lastBatch?.hasMore) {
        const flat = batches.flatMap((b) => b.records);
        return { records: [], total: flat.length };
      }

      // Fetch next batch using the cursor from the last loaded batch (req 6)
      const nextPage = await retrieveTradeRecords(lastBatch.nextCursor, BATCH_SIZE);

      batchCache.current = [...batches, nextPage];
      syncFromCache();

      // Return only the new records so DataTable can append them (req 7)
      const newTotal = batchCache.current.flatMap((b) => b.records).length +
        (nextPage.hasMore ? BATCH_SIZE : 0); // sentinel when more remain

      return {
        records: nextPage.records,
        total:   nextPage.hasMore
          ? newTotal                                // more batches exist
          : batchCache.current.flatMap((b) => b.records).length, // exact final total (req 11)
      };
    },
    [syncFromCache]
  );

  return {
    allRecord,
    dataloading,
    dataError,
    onFetchNextPage,
    knownTotal,
    pageSize: PAGE_SIZE,
  };
}
