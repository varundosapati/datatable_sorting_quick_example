import { normalizeCriteria } from "../features/blotter/criteria";
import { useAllBatches } from "../features/blotter/hooks";
import type { DashboardRecord } from "../utils/filterDashboardData";

const DEFAULT_CRITERIA = normalizeCriteria();

/**
 * Same public shape as before: every record, unfiltered (Quote Errors filters and
 * aggregates them locally, exactly as it always did). The records now come through the
 * shared batch cache, so they are fetched once, shared with the paged Quote Request
 * table when the criteria match, and only when `enabled`.
 */
export function useDashboardData(options: { enabled?: boolean } = {}) {
  const { enabled = true } = options;
  const { records, loading, error } = useAllBatches(DEFAULT_CRITERIA, enabled);

  return {
    allRecord: records as DashboardRecord[],
    dataloading: enabled && loading,
    dataError: error ? "Unable to load Dashboard Json" : null,
  };
}
