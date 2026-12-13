
export const quoteReqbyErrCodeCol = [
  { key: "errorCode", header: "Error Code" },
  { key: "errorDescription", header: "Error description" },
  { key: "sourceService", header: "Source Service" },
  { key: "channel", header: "Channel Code" },
  { key: "count", header: "Count" }]

export const bookingReqbyErrCodeCol = [ { key: "errorCode", header: "Error Code" },
  { key: "errorDescription", header: "Error description" },
  { key: "sourceService", header: "Source Service" },
  { key: "channel", header: "Channel Code" },
  { key: "count", header: "Count" }]

export const quoteReqTableCol =[{ key: "teamCode", header: "Team Code" },
  { key: "salesPerson", header: "SalesPerson" },
  { key: "client", header: "Client" },
  { key: "user", header: "User" },
  { key: "phone", header: "Phone" },
  { key: "email", header: "Email" },
  { key: "cif", header: "CIF" },
  { key: "account", header: "Account" },
  { key: "timestamp", header: "TimeStamp" },
  { key: "channelCode", header: "Channel Code" },
  { key: "indicative", header: "QuoteRequestInitiated" },
  { key: "executable", header: "BookRequestInitiated" },
  { key: "wssDealNumber", header: "WSS Deal Number" },
  { key: "buyCcy", header: "Buy Currency" },
  { key: "buyAmt", header: "Buy Amount", render: (row: any) => formatAmount(row.buyAmt) },
  { key: "sellCcy", header: "Sell Currency" },
  { key: "sellAmt", header: "Sell Amount",  render: (row: any) => formatAmount(row.sellAmt)},
  { key: "revenueMargin", header: "Revenue/Margin" }]

export const bookedTradeBlotterCol = [
  { key: "teamCode", header: "Team Code" },
  { key: "salesPerson", header: "SalesPerson" },
  { key: "client", header: "Client" },
  { key: "user", header: "User" },
  { key: "phone", header: "Phone" },
  { key: "email", header: "Email" },
  { key: "cif", header: "CIF" },
  { key: "account", header: "Account" },
  { key: "timestamp", header: "TimeStamp" },
  { key: "channelCode", header: "Channel Code" },
  { key: "wssDealNumber", header: "WSS Deal Number" },
  { key: "tradeDate", header: "Trade Date" },
  { key: "buyCurrency", header: "Buy Currency" },
  { key: "buyAmount", header: "Buy Amount", render: (row: any) => formatAmount(row.buyAmount) },
  { key: "rate", header: "Rate" },
  { key: "sellCurrency", header: "Sell Currency" },
  { key: "sellAmount", header: "Sell Amount", render: (row: any) => formatAmount(row.sellAmount) },
  { key: "valueDate", header: "Value Date" },
  { key: "revenueMargin", header: "Revenue/Margin" } ]

export const derivativesBlotterCol = [
  { key: "teamCode", header: "Team Code" },
  { key: "salesPerson", header: "SalesPerson" },
  { key: "client", header: "Client" },
  { key: "user", header: "User" },
  { key: "phone", header: "Phone" },
  { key: "email", header: "Email" },
  { key: "cif", header: "CIF" },
  { key: "account", header: "Account" },
  { key: "timestamp", header: "TimeStamp" },
  { key: "channelCode", header: "Channel Code" },
  { key: "productType", header: "Product" },
  { key: "wssDealNumber", header: "WSS Deal Number" },
  { key: "tradeDate", header: "Trade Date" },
  { key: "buyCurrency", header: "Buy Currency" },
  { key: "buyAmount", header: "Buy Amount", render: (row: any) => formatAmount(row.buyAmount) },
  { key: "rate", header: "Rate" },
  { key: "sellCurrency", header: "Sell Currency" },
  { key: "sellAmount", header: "Sell Amount", render: (row: any) => formatAmount(row.sellAmount) },
  { key: "valueDate", header: "Value Date" },
  { key: "ndfFixingDate", header: "NDF Fixing Date" },
  { key: "optionDeliveryDate", header: "Option Delivery Date" },

  { key: "timeOptionRemainingCcy1Amount", header: "Time Option Remaining CCY 1 Amount",
    render: (row: any) =>
      formatAmount(row.timeOptionRemainingCcyAmount),
  },

  { key: "timeOptionRemainingCcy2Amount", header: "Time Option Remaining CCY 2 Amount",
    render: (row: any) =>
      formatAmount(row.timeOptionRemainingCcy2Amount),
  },

  { key: "revenueMargin", header: "Revenue/Margin" }];

export const svbGoFileUploadCol = [
  { key: "teamCode", header: "Team Code" },
  { key: "salesPerson", header: "SalesPerson" },
  { key: "client", header: "Client" },
  { key: "user", header: "User" },
  { key: "phone", header: "Phone" },
  { key: "email", header: "Email" },
  { key: "cif", header: "CIF" },
  { key: "account", header: "Account" },
  { key: "timestamp", header: "TimeStamp" },
  { key: "sourceCode", header: "Source Code" },
  { key: "wssDealNumber", header: "WSS Deal Number" },
  { key: "tradeDate", header: "Trade Date" },
  { key: "buyCcy", header: "Buy Currency" },
  { key: "buyAmt", header: "Buy Amount", render: (row: any) => formatAmount(row.buyAmt)},
  { key: "rate", header: "Rate" },
  { key: "sellCcy", header: "Sell Currency" },
  { key: "sellAmt", header: "Sell Amount" , render: (row: any) => formatAmount(row.sellAmt)},
  { key: "valueDate", header: "Value Date" },
  { key: "revenueMargin", header: "Revenue/Margin" }

]

export const errorCodeTradeDetailsCol = [{ key: "errorCode", header: "Error Code" },
  { key: "errorDescription", header: "Error Description" },
  { key: "sourceService", header: "Source Service" },
  { key: "channelCode", header: "Channel Code" },
  { key: "teamCode", header: "Team Code" },
  { key: "salesPerson", header: "SalesPerson" },
  { key: "client", header: "Client" },
  { key: "user", header: "User" },
  { key: "phone", header: "Phone" },
  { key: "email", header: "Email" },
  { key: "cif", header: "CIF" },
  { key: "account", header: "Account" },
  { key: "timestamp", header: "TimeStamp" },
  { key: "tradeDate", header: "Trade Date" },
  { key: "cutCurrency", header: "Cut Currency" },
  { key: "buyAmt", header: "Buy Amount", render: (row: any) => formatAmount(row.buyAmt) },
  { key: "sellCcy", header: "Sell Currency" },
  { key: "sellAmt", header: "Sell Amount", render: (row: any) => formatAmount(row.sellAmt) },
  { key: "valueDate", header: "Value Date" }]

export const revbyChannelCol = [{ key: "channel", header: "Channel" },
  {
    key: "revenue",
    header: "Revenue",
    render: (row: any) => formatCurrency(row.revenue)
  }]



function formatAmount(buyAmt: any) {
  return new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(buyAmt || 0));
}

function formatCurrency(revenue: any) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(revenue);
}

