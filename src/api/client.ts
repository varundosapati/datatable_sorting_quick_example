import type { DashboardRecord } from "../utils/filterDashboardData";
import {
    quoteReqByPairChannel,
    quoteRequestErrors,
    bookingRequestErrors,
    quoteRequests,
    bookTrades,
    fileUploads,
    errorCodeTradeDetails,
    revenueByChannel
} from "../mock/data";
import apiWithAuth from "../pages/auth/auth";
import {runtimeConfig} from "../config/runtimeLoader";

export type DashboardFilters = {
    teamcodes: string[];
    channel: string | null;
    timeframe: string;
    cif: string;
    salesPerson: string;
    account: string;
    currencyPair: string | null;
    errorCodes: string[];
    startDate: string;
    endDate: string;
    selectedCurrencies: string[];
}


/**
 * Fetches the raw dashboard trade records.
 *
 * Today this reads a static JSON file served from /public/mock.
 */
export async function retrieveTradeRecords(): Promise<DashboardRecord[]> {
  const response = await fetch("mock/filterResponse.json");

  const payload = {
    quote_date_after:"2026-11-09",
    quote_date_before :"2026-11-10",
    channel:"GW"
  };
  const apiUrl: string = await runtimeConfig.get("REACT_APP_URL") as string;
  const response1 = await apiWithAuth.post(`${apiUrl}v1/fx/quotes`, payload, {
    headers: {
      "Content-Type": "application/json",
    },
  });


  const result: { quotes: DashboardRecord[] } = await response1.data;
  return result.quotes;
}

function wait(ms: number) {
    return new Promise((res) => setTimeout(res, ms));
}

export async function fetchDashboard(filters: DashboardFilters) {
    await wait(220);

const matchesChannel = (rowChannel?: string) => {
    if(!filters.channel || filters.channel === "ALL") return true;
    console.log("Selected Channel: ", filters.channel);
    return (
        rowChannel &&
        rowChannel.toLowerCase() === filters.channel.toLowerCase()
    );
};

const matchesCurrencyPair = (rowCurrency?: string) => {
    if(!filters.currencyPair || filters.currencyPair === "ALL") return true;
    console.log("Selected Channel: ", filters.currencyPair);
    return (
        rowCurrency &&
        rowCurrency.toLowerCase() === filters.currencyPair.toLowerCase()
    );
};

const matchCurrency = (rowCurrency: string) => {
    if (!filters.selectedCurrencies.length) return true;

    return filters.selectedCurrencies.includes(rowCurrency);
}
const matchesText = (v: string, q: string) =>
    !q || v.toLowerCase().includes(q.toLocaleLowerCase());

return {
//     quoteReqByPairChannel: quoteReqByPairChannel.filter((r) =>
//         filters.currenctPairs.length ? filters.currenctPairs.includes(r.currencyPair) : true
// ),
//     quoteRequestErrors: quoteRequestErrors.filter((r) =>
//         filters.errorCodes.length ? filters.errorCodes.includes(r.errorCode) : true
// ),
//     bookingRequestErrors: bookingRequestErrors.filter((r) =>
//         filters.errorCodes.length ? filters.errorCodes.includes(r.errorCode) : true
// ),
quoteRequestErrors: quoteRequestErrors
.filter((r) =>(filters.errorCodes.length ? filters.errorCodes.includes(r.errorCode) : true))
.filter((r) =>matchesChannel(r.channel)),
bookingRequestErrors: bookingRequestErrors
.filter((r) =>(filters.errorCodes.length ? filters.errorCodes.includes(r.errorCode) : true))
.filter((r) =>matchesChannel(r.channel)),
quoteReqByPairChannel: quoteReqByPairChannel
.filter((r) =>matchesChannel(r.channel))
.filter((r) =>matchesCurrencyPair(r.currencyPair)),
quoteRequests: quoteRequests
.filter((r) =>(filters.teamcodes.length ? filters.teamcodes.includes(r.teamCode) : true))
.filter((r) =>matchesChannel(r.channelCode))
.filter((r) => matchesText(r.cif,filters.cif))
.filter((r) => matchesText(r.salesPerson,filters.salesPerson))
.filter((r) => matchesText(r.account, filters.account)),
bookTrades: bookTrades
.filter((r) =>(filters.teamcodes.length ? filters.teamcodes.includes(r.teamCode) : true))
.filter((r) =>matchesChannel(r.channelCode))
.filter((r) =>matchCurrency(r.buyCurrency))
.filter((r) =>matchCurrency(r.sellCurrency))
.filter((r) => matchesText(r.cif,filters.cif))
.filter((r) => matchesText(r.salesPerson,filters.salesPerson))
.filter((r) => matchesText(r.account, filters.account)),
fileUploads: fileUploads
.filter((r) =>(filters.teamcodes.length ? filters.teamcodes.includes(r.teamCode) : true))
.filter((r) => matchesText(r.cif,filters.cif))
.filter((r) => matchesText(r.salesPerson,filters.salesPerson))
.filter((r) => matchesText(r.account, filters.account)),
errorCodeTradeDetails: errorCodeTradeDetails
.filter((r) =>(filters.errorCodes.length ? filters.errorCodes.includes(r.teamCode) : true))
.filter((r) =>(filters.teamcodes.length ? filters.teamcodes.includes(r.teamCode) : true))
.filter((r) =>matchesChannel(r.channelCode))
.filter((r) => matchesText(r.cif,filters.cif))
.filter((r) => matchesText(r.salesPerson,filters.salesPerson))
.filter((r) => matchesText(r.account, filters.account)),
revenueByChannel: revenueByChannel
.filter((r) =>matchesChannel(r.channel)),
applied: filters
};
}

// =============================================================
// Paginated quote-request records (server-side pagination demo)
// =============================================================

export type PaginatedQuoteRecord = {
  id: number;
  teamCode: string;
  salesPerson: string;
  client: string;
  channelCode: string;
  buyCcy: string;
  buyAmt: number;
  sellCcy: string;
  sellAmt: number;
  timestamp: string;
  wssDealNumber: string;
};

const TEAMS   = ["FX Sales 1", "FX Sales 2", "FX Sales 3", "Asia Desk", "GFB FX East"];
const PERSONS = ["John", "Mike", "Sarah", "Alex", "Nisha", "Meela"];
const CLIENTS = ["Acme Capital", "Zenith Bank", "Orbit Investments", "NorthWind", "BlueSky Fund"];
const CHANNELS = ["GW", "GWT", "TAG"];
const CCY_PAIRS: [string, string][] = [
  ["USD", "EUR"], ["GBP", "USD"], ["USD", "JPY"],
  ["AUD", "USD"], ["USD", "CAD"],
];

/** Deterministic pseudo-random in [0, max) seeded by id + offset */
export function seeded(id: number, offset: number, max: number): number {
  return ((id * 2654435761 + offset) >>> 0) % max;
}

/** Generate a single mock paginated record for a given 1-based record id */
export function generateRecord(id: number): PaginatedQuoteRecord {
  const [buyCcy, sellCcy] = CCY_PAIRS[seeded(id, 0, CCY_PAIRS.length)];
  const base = new Date("2026-01-01T00:00:00Z");
  base.setMinutes(base.getMinutes() + id * 7);

  return {
    id,
    teamCode:      TEAMS[seeded(id, 1, TEAMS.length)],
    salesPerson:   PERSONS[seeded(id, 2, PERSONS.length)],
    client:        CLIENTS[seeded(id, 3, CLIENTS.length)],
    channelCode:   CHANNELS[seeded(id, 4, CHANNELS.length)],
    buyCcy,
    buyAmt:        (seeded(id, 5, 9) + 1) * 500_000,
    sellCcy,
    sellAmt:       (seeded(id, 6, 9) + 1) * 400_000,
    timestamp:     base.toISOString(),
    wssDealNumber: `WS${String(id).padStart(7, "0")}`,
  };
}

/** First 500 records — available immediately, no network call needed */
export const INITIAL_PAGINATED_RECORDS: PaginatedQuoteRecord[] =
  Array.from({ length: 500 }, (_, i) => generateRecord(i + 1));

/**
 * Simulates a backend call returning the next page of records.
 * Replace this function body with a real fetch when the backend is ready.
 *
 * @param offset  First record id to return (1-based)
 * @param limit   Number of records to return
 */
export async function fetchPaginatedRecords(
  offset: number,
  limit: number
): Promise<{ records: PaginatedQuoteRecord[]; total: number }> {
  await new Promise((res) => setTimeout(res, 300)); // simulate latency

  const TOTAL_ON_SERVER = 520;
  const records = Array.from({ length: limit }, (_, i) => {
    const id = offset + i;
    return id <= TOTAL_ON_SERVER ? generateRecord(id) : null;
  }).filter(Boolean) as PaginatedQuoteRecord[];

  return { records, total: TOTAL_ON_SERVER };
}
