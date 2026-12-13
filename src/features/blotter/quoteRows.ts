import type { DashboardRecord } from "./types";

/**
 * Same fields and conversions as the existing `buildQuoteTableRows` in Dashboard.tsx,
 * but one row per record (decision D8): the paged table must show exactly the records
 * of the page so 20 rows per page / 25 pages per batch holds.
 */
export type QuoteTableRow = {
  rowId: string;
  teamCode: string;
  salesPerson: string;
  client: string;
  user: string;
  phone: string;
  email: string;
  cif: number;
  account: string;
  timestamp: string;
  channelCode: string;
  indicative: string;
  executable: string;
  wssDealNumber: number;
  buyCcy: string;
  buyAmt: number;
  sellCcy: string;
  sellAmt: number;
  revenueMargin: number;
};

function baseRowId(record: DashboardRecord): string {
  const withId = (record as { id?: unknown }).id;
  if (typeof withId === "string" && withId !== "") return withId;
  // No backend id yet (decision D2e): deterministic composite of the identifying fields.
  return [record.deal_number, record.timestamp, record.source_system, record.account, record.customer_number].join("|");
}

/** Maps records to table rows with row ids that are stable and unique within the list. */
export function toQuoteRows(records: readonly DashboardRecord[]): QuoteTableRow[] {
  const seen = new Map<string, number>();
  return records.map((record) => {
    const base = baseRowId(record);
    const n = seen.get(base) ?? 0;
    seen.set(base, n + 1);
    return {
      rowId: n === 0 ? base : `${base}#${n}`,
      teamCode: record.team_code ?? "",
      salesPerson: record.sales_person ?? "",
      client: record.client_name ?? "",
      user: record.user_name ?? "",
      phone: record.user_phone ?? "",
      email: record.user_email ?? "",
      cif: record.customer_number ? Number(record.customer_number) : 0,
      account: record.account ?? "",
      timestamp: record.timestamp ?? "",
      channelCode: record.source_system ?? "",
      indicative: record.quote_request_initiated ?? "",
      executable: record.book_request_initiated ?? "",
      wssDealNumber: record.deal_number ? Number(record.deal_number) : 0,
      buyCcy: record.buy_currency ?? "",
      buyAmt: record.buy_amount ? Number(record.buy_amount) : 0,
      sellCcy: record.sell_currency ?? "",
      sellAmt: record.sell_amount ? Number(record.sell_amount) : 0,
      revenueMargin: record.revenue ? Number(record.revenue) : 0,
    };
  });
}
