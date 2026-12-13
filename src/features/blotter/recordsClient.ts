import { DEFAULT_CHANNEL, DEFAULT_DATE_AFTER, DEFAULT_DATE_BEFORE } from "./criteria";
import type {
  ClientError, ClientErrorKind, Criteria, DashboardRecord, FetchPage,
} from "./types";

/* ------------------------------------------------------------------ errors */

/** Throwable wrapper around a serializable ClientError. */
export class ClientFailure extends Error {
  readonly info: ClientError;
  constructor(info: ClientError) {
    super(info.message);
    this.name = "ClientFailure";
    this.info = info;
  }
}

export function failure(kind: ClientErrorKind, message: string, retryable = false): ClientFailure {
  return new ClientFailure({ kind, message, retryable });
}

/** Parses Retry-After: delta-seconds or an HTTP date. Returns milliseconds. */
export function parseRetryAfter(value: unknown, now: number = Date.now()): number | undefined {
  if (typeof value !== "string" && typeof value !== "number") return undefined;
  const t = String(value).trim();
  if (t === "") return undefined;
  if (/^\d+$/.test(t)) return Number(t) * 1000;
  const date = Date.parse(t);
  return Number.isNaN(date) ? undefined : Math.max(0, date - now);
}

type AxiosLike = {
  name?: string;
  code?: string;
  response?: { status?: number; data?: { code?: string } | unknown; headers?: Record<string, unknown> };
};

/** Maps anything thrown by the transport (axios-like) to a serializable error. */
export function toClientError(error: unknown): ClientError {
  if (error instanceof ClientFailure) return error.info;
  const e = (error ?? {}) as AxiosLike;

  if (e.name === "AbortError" || e.name === "CanceledError" || e.code === "ERR_CANCELED") {
    return { kind: "aborted", message: "Request was cancelled", retryable: false };
  }
  const status = e.response?.status;
  if (status === undefined) {
    return { kind: "network", message: "Network error while loading records", retryable: true };
  }
  const body = e.response?.data as { code?: string } | undefined;
  if (status === 410 || body?.code === "CURSOR_EXPIRED") {
    return { kind: "cursor-expired", message: "Pagination cursor expired", status, retryable: false };
  }
  if (status === 429) {
    const h = e.response?.headers ?? {};
    return {
      kind: "http", message: "Too many requests", status, retryable: true,
      retryAfterMs: parseRetryAfter(h["retry-after"] ?? h["Retry-After"]),
    };
  }
  if (status >= 500) return { kind: "http", message: `Server error (${status})`, status, retryable: true };
  return { kind: "http", message: `Request rejected (${status})`, status, retryable: false };
}

/* ------------------------------------------------------------------- retry */

export type RetryOptions = {
  maxRetries: number;
  baseDelayMs: number;
  maxDelayMs: number;
  /** Upper bound applied to a server-provided Retry-After. */
  maxRetryAfterMs: number;
  sleep: (ms: number) => Promise<void>;
  random: () => number;
};

export const DEFAULT_RETRY: RetryOptions = {
  maxRetries: 3,
  baseDelayMs: 300,
  maxDelayMs: 5000,
  maxRetryAfterMs: 30000,
  sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
  random: Math.random,
};

/**
 * Bounded retry for transient failures only (network, 5xx, 429), with backoff and
 * jitter, honoring Retry-After. Everything else is thrown immediately.
 */
export async function withRetry<T>(fn: () => Promise<T>, retry: RetryOptions): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await fn();
    } catch (error) {
      const info = toClientError(error);
      if (!info.retryable || attempt >= retry.maxRetries) throw new ClientFailure(info);
      const backoff = Math.min(retry.maxDelayMs, retry.baseDelayMs * 2 ** attempt) * (0.5 + retry.random() / 2);
      const delay =
        info.retryAfterMs !== undefined
          ? Math.min(Math.max(info.retryAfterMs, backoff), retry.maxRetryAfterMs)
          : backoff;
      await retry.sleep(delay);
    }
  }
}

/* ---------------------------------------------------------------- protocol */

/**
 * The only place that knows the wire names. The three existing fields
 * (quote_date_after, quote_date_before, channel) are always sent exactly as before;
 * everything else is additive and omitted when empty.
 */
export function toRequestBody(criteria: Criteria, cursor: string | null, limit: number): Record<string, unknown> {
  const body: Record<string, unknown> = {
    quote_date_after: criteria.dateAfter ?? DEFAULT_DATE_AFTER,
    quote_date_before: criteria.dateBefore ?? DEFAULT_DATE_BEFORE,
    channel: criteria.channel ?? DEFAULT_CHANNEL,
    limit,
  };
  const put = (key: string, value: unknown) => {
    if (value === null || value === undefined) return;
    if (Array.isArray(value) && value.length === 0) return;
    body[key] = value;
  };
  if (cursor !== null) body.cursor = cursor;
  put("team_codes", criteria.teamCodes);
  put("timeframe", criteria.timeframe);
  put("currency_pair", criteria.currencyPair);
  put("sales_person", criteria.salesPerson);
  put("cif", criteria.cif);
  put("account", criteria.account);
  put("error_codes", criteria.errorCodes);
  return body;
}

export type ParsedPage = {
  quotes: DashboardRecord[];
  nextCursor: string | null;
  hasMore: boolean;
  /** True when the response has no pagination metadata (today's contract: everything at once). */
  legacy: boolean;
};

/** Validates one raw response. Throws a non-retryable ClientFailure when malformed. */
export function parsePage(data: unknown, requestCursor: string | null, requestLimit: number): ParsedPage {
  const body = data as { quotes?: unknown; next_cursor?: unknown; has_more?: unknown } | null;
  if (!body || !Array.isArray(body.quotes)) throw failure("malformed", "Response is missing the quotes array");
  const quotes = body.quotes as DashboardRecord[];

  if (body.has_more === undefined) {
    return { quotes, nextCursor: null, hasMore: false, legacy: true };
  }
  if (typeof body.has_more !== "boolean") throw failure("malformed", "has_more has the wrong type");
  if (body.next_cursor != null && typeof body.next_cursor !== "string") {
    throw failure("malformed", "next_cursor has the wrong type");
  }
  if (quotes.length > requestLimit) throw failure("malformed", "Backend returned more records than the requested limit");

  const nextCursor = body.has_more ? ((body.next_cursor as string | null | undefined) ?? null) : null;
  if (body.has_more && nextCursor === null) throw failure("malformed", "has_more is true but next_cursor is missing");
  if (body.has_more && nextCursor === requestCursor) throw failure("cursor-loop", "Backend returned the cursor it was given");

  return { quotes, nextCursor, hasMore: body.has_more, legacy: false };
}

/* ----------------------------------------------------------- logical batch */

export type LogicalBatch =
  | { legacy: true; records: DashboardRecord[] }
  | { legacy: false; records: DashboardRecord[]; nextCursor: string | null; hasMore: boolean };

export type FetchLogicalBatchParams = {
  criteria: Criteria;
  cursor: string | null;
  limit: number;
  signal?: AbortSignal;
  retry?: RetryOptions;
  maxRawCalls?: number;
};

/**
 * Assembles ONE logical batch. In cursor mode, short non-final pages are aggregated
 * so fixed page arithmetic stays valid (decision D2b). In legacy mode the single
 * response is the whole dataset and is returned as such.
 */
export async function fetchLogicalBatch(fetchPage: FetchPage, params: FetchLogicalBatchParams): Promise<LogicalBatch> {
  const { criteria, limit, signal, retry = DEFAULT_RETRY, maxRawCalls = 10 } = params;
  const records: DashboardRecord[] = [];
  const seen = new Set<string>(params.cursor !== null ? [params.cursor] : []);
  let cursor = params.cursor;
  let hasMore = false;
  let nextCursor: string | null = null;

  for (let call = 1; ; call++) {
    if (call > maxRawCalls) throw failure("short-batch", "Backend kept returning short pages; cannot assemble a full batch");

    const remaining = limit - records.length;
    const response = await withRetry(() => fetchPage({ criteria, cursor, limit: remaining, signal }), retry);
    const page = parsePage(response.data, cursor, remaining);

    if (page.legacy) {
      if (call > 1) throw failure("malformed", "Backend switched pagination mode mid-traversal");
      return { legacy: true, records: page.quotes };
    }

    records.push(...page.quotes);
    hasMore = page.hasMore;
    nextCursor = page.nextCursor;

    if (!hasMore) break;
    if (nextCursor !== null && seen.has(nextCursor)) throw failure("cursor-loop", "Backend repeated a cursor");
    if (nextCursor !== null) seen.add(nextCursor);
    if (records.length >= limit) break;
    cursor = nextCursor;
  }

  return { legacy: false, records, nextCursor: hasMore ? nextCursor : null, hasMore };
}

/* ---------------------------------------------------------------- default */

/**
 * Same endpoint and call style as the existing `retrieveTradeRecords`. The auth
 * client is imported lazily so unit tests never load it.
 */
export function createDefaultFetchPage(): FetchPage {
  return async ({ criteria, cursor, limit, signal }) => {
    const [{ default: apiWithAuth }, { runtimeConfig }] = await Promise.all([
      import("../../pages/auth/auth"),
      import("../../config/runtimeLoader"),
    ]);
    const apiUrl = (await runtimeConfig.get("REACT_APP_URL")) as string;
    return apiWithAuth.post(`${apiUrl}v1/fx/quotes`, toRequestBody(criteria, cursor, limit), {
      headers: { "Content-Type": "application/json" },
      signal,
    });
  };
}
