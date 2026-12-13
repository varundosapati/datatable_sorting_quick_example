import type { DashboardRecord, FetchPageRequest, RawResponse } from "../types";

export type FakeRecord = DashboardRecord & { id: string };

export type FakeBackendOptions = {
  /** Number of matching records on the "server". */
  total: number;
  /** Today's contract: one response with everything, no cursor, no has_more. */
  legacy?: boolean;
  /** Cap on records per raw call (simulates short non-final pages). */
  maxPerCall?: number;
  /** Artificial latency per call (ms). */
  delayMs?: number;
  /** Claim has_more after the last full page, then answer the next call empty. */
  lookaheadless?: boolean;
  /** Customize generated records. */
  record?: (index: number) => Partial<FakeRecord>;
};

export function makeRecord(index: number, over: Partial<FakeRecord> = {}): FakeRecord {
  const n = String(index).padStart(7, "0");
  return {
    id: `R${n}`,
    source_system: "GW",
    source_service: "svc",
    team_code: "FX Sales 1",
    sales_person: "John",
    client_name: "Acme",
    user_name: "u",
    user_phone: "1",
    user_email: "a@b.c",
    customer_number: String(1000 + index),
    account: `ACCT-${n}`,
    timestamp: new Date(Date.UTC(2026, 10, 9, 0, 0, index % 86400)).toISOString(),
    trade_date: "2026-11-09",
    value_date: "2026-11-11",
    currency_pair: "EURUSD",
    buy_currency: "EUR",
    buy_amount: "1000",
    sell_currency: "USD",
    sell_amount: "1100",
    error_code: "",
    error_description: "",
    api_error_type: "quote",
    deal_number: `D${n}`,
    quote_request_initiated: "Indicative",
    book_request_initiated: "No",
    revenue: "5",
    ...over,
  };
}

/** Axios-shaped error for failure injection. */
export function httpError(status: number, data: unknown = {}, headers: Record<string, string> = {}) {
  return Object.assign(new Error(`HTTP ${status}`), { response: { status, data, headers } });
}

export function createFakeBackend(options: FakeBackendOptions) {
  let calls = 0;
  const requests: FetchPageRequest[] = [];
  const failures: Error[] = [];
  const expired = new Set<string>();
  let gate: { promise: Promise<void>; open: () => void } | null = null;

  const record = (i: number) => makeRecord(i + 1, options.record?.(i + 1));

  const fetchPage = async (request: FetchPageRequest): Promise<RawResponse> => {
    calls += 1;
    requests.push(request);
    if (gate) await gate.promise;
    if (options.delayMs) await new Promise((r) => setTimeout(r, options.delayMs));
    if (request.signal?.aborted) {
      throw Object.assign(new Error("aborted"), { code: "ERR_CANCELED" });
    }

    const injected = failures.shift();
    if (injected) throw injected;

    if (options.legacy) {
      return { data: { quotes: Array.from({ length: options.total }, (_, i) => record(i)) } };
    }

    if (request.cursor && expired.has(request.cursor)) {
      throw httpError(410, { code: "CURSOR_EXPIRED" });
    }

    const offset = request.cursor ? Number(request.cursor.replace("c", "")) : 0;
    const limit = Math.min(request.limit, options.maxPerCall ?? Infinity);
    const end = Math.min(offset + limit, options.total);
    const quotes: FakeRecord[] = [];
    for (let i = offset; i < end; i++) quotes.push(record(i));

    const hasMore =
      end < options.total || (!!options.lookaheadless && end === options.total && quotes.length > 0);
    return { data: { quotes, next_cursor: hasMore ? `c${end}` : null, has_more: hasMore } };
  };

  return {
    fetchPage,
    get calls() {
      return calls;
    },
    get requests() {
      return requests;
    },
    /** Hold every call until `resume()` so concurrent in-flight requests can be observed. */
    pause() {
      let open!: () => void;
      const promise = new Promise<void>((resolve) => (open = resolve));
      gate = { promise, open };
    },
    resume() {
      gate?.open();
      gate = null;
    },
    failNext(error: Error, times = 1) {
      for (let i = 0; i < times; i++) failures.push(error);
    },
    expireCursor(cursor: string) {
      expired.add(cursor);
    },
  };
}

export type FakeBackend = ReturnType<typeof createFakeBackend>;
