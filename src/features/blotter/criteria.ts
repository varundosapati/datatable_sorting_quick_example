import type { DashboardFilters } from "../../api/client";
import type { FilterRequest } from "../../utils/filterDashboardData";
import { BATCH_SIZE } from "./paginationUtils";
import type { Criteria } from "./types";

/** The existing fixed request values, kept so today's API contract is unchanged. */
export const DEFAULT_DATE_AFTER = "2026-11-09";
export const DEFAULT_DATE_BEFORE = "2026-11-10";
export const DEFAULT_CHANNEL = "GW";

/** Used until the real user/tenant identifier is wired (decision D2f). */
export const DEFAULT_AUTH_SCOPE = "unscoped";

function text(value: string | null | undefined): string | null {
  const trimmed = (value ?? "").trim();
  return trimmed === "" ? null : trimmed;
}

/** "ALL" is the UI's way of saying "no filter" for single selects. */
function select(value: string | null | undefined): string | null {
  const v = text(value);
  return v === null || v.toUpperCase() === "ALL" ? null : v;
}

function list(values: readonly string[] | null | undefined): string[] {
  const set = new Set<string>();
  for (const value of values ?? []) {
    const v = text(value);
    if (v !== null) set.add(v);
  }
  return [...set].sort();
}

/**
 * Canonical backend criteria from the committed UI filters. Equivalent inputs
 * (whitespace, ordering, "ALL", empty) produce identical output so they share one
 * cache entry. `selectedCurrencies` is ignored: it is a client-side row-click
 * helper, not a backend filter.
 */
export function normalizeCriteria(filters: Partial<DashboardFilters> = {}): Criteria {
  const rawTimeframe = text(filters.timeframe);
  const preset =
    rawTimeframe === null || rawTimeframe.toLowerCase() === "custom" || rawTimeframe.toUpperCase() === "ALL"
      ? null
      : rawTimeframe;

  let dateAfter: string | null = null;
  let dateBefore: string | null = null;
  if (preset === null) {
    dateAfter = text(filters.startDate);
    dateBefore = text(filters.endDate);
    if (dateAfter === null && dateBefore === null) {
      dateAfter = DEFAULT_DATE_AFTER;
      dateBefore = DEFAULT_DATE_BEFORE;
    }
  }

  return {
    channel: select(filters.channel),
    teamCodes: list(filters.teamcodes),
    timeframe: preset,
    dateAfter,
    dateBefore,
    currencyPair: select(filters.currencyPair),
    salesPerson: text(filters.salesPerson),
    cif: text(filters.cif),
    account: text(filters.account),
    errorCodes: list(filters.errorCodes),
  };
}

function stable(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stable).join(",")}]`;
  if (value && typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>)
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
      .map(([k, v]) => `${JSON.stringify(k)}:${stable(v)}`);
    return `{${entries.join(",")}}`;
  }
  return JSON.stringify(value) ?? "null";
}

/**
 * Identity of a dataset: auth scope + criteria + batch size. Blotter id, page and
 * traversal position are deliberately NOT part of it.
 */
export function datasetKey(authScope: string, criteria: Criteria): string {
  return stable({ authScope, criteria, batchSize: BATCH_SIZE });
}

/** Criteria -> the existing local filter input (legacy mode keeps today's behavior). */
export function criteriaToFilterRequest(criteria: Criteria): FilterRequest {
  return {
    teamcodes: criteria.teamCodes,
    channel: criteria.channel,
    timeframe: criteria.timeframe ?? "",
    cif: criteria.cif ?? "",
    salesPerson: criteria.salesPerson ?? "",
    account: criteria.account ?? "",
    currencyPair: criteria.currencyPair,
    errorCodes: criteria.errorCodes,
    startDate: criteria.dateAfter ?? "",
    endDate: criteria.dateBefore ?? "",
    selectedCurrencies: [],
  };
}
