import type { DashboardRecord } from "../../utils/filterDashboardData";

export type { DashboardRecord };

/**
 * Backend query criteria (the committed filters, normalized). Everything here
 * defines the shared dataset identity. Blotter id and page are never part of it.
 */
export type Criteria = {
  channel: string | null;
  teamCodes: string[];
  /** Preset such as "last_4_hours"; null when a custom range or nothing is selected. */
  timeframe: string | null;
  dateAfter: string | null;
  dateBefore: string | null;
  currencyPair: string | null;
  salesPerson: string | null;
  cif: string | null;
  account: string | null;
  errorCodes: string[];
};

/** Metadata about one logical batch. Contains NO records. */
export type BatchMeta = {
  /** Cursor used to fetch this batch (null for batch 0). */
  cursor: string | null;
  count: number;
  nextCursor: string | null;
  hasMore: boolean;
};

export type Batch = {
  records: DashboardRecord[];
  meta: BatchMeta;
};

export type ClientErrorKind =
  | "network"
  | "http"
  | "malformed"
  | "short-batch"
  | "cursor-loop"
  | "cursor-expired"
  | "data-changed"
  | "aborted";

/** Serializable error. Messages never contain payloads or cursors. */
export type ClientError = {
  kind: ClientErrorKind;
  message: string;
  status?: number;
  retryable: boolean;
  retryAfterMs?: number;
};

/** Raw transport response (axios-like). */
export type RawResponse = { data: unknown };

export type FetchPageRequest = {
  criteria: Criteria;
  cursor: string | null;
  limit: number;
  signal?: AbortSignal;
};

/** The single injected network function. */
export type FetchPage = (request: FetchPageRequest) => Promise<RawResponse>;

export type Sort = { key: string; dir: "asc" | "desc" };
