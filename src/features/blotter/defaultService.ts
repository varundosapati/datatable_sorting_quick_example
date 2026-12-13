import { filterDashboardData } from "../../utils/filterDashboardData";
import { BatchService } from "./batchService";
import { criteriaToFilterRequest } from "./criteria";
import { createDefaultFetchPage } from "./recordsClient";

/**
 * The application's real wiring: the existing endpoint through `apiWithAuth`, and
 * the existing `filterDashboardData` for legacy mode (backend returns everything),
 * so today's filtering behavior is unchanged.
 */
export function createDefaultBatchService(authScope?: string): BatchService {
  return new BatchService({
    fetchPage: createDefaultFetchPage(),
    localFilter: (records, criteria) => filterDashboardData(records, criteriaToFilterRequest(criteria)),
    authScope,
  });
}
