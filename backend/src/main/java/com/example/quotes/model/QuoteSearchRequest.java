package com.example.quotes.model;

import com.fasterxml.jackson.annotation.JsonProperty;
import java.util.List;

public record QuoteSearchRequest(
        @JsonProperty("quote_date_after") String quoteDateAfter,
        @JsonProperty("quote_date_before") String quoteDateBefore,
        String channel,
        @JsonProperty("team_codes") List<String> teamCodes,
        String timeframe,
        @JsonProperty("currency_pair") String currencyPair,
        @JsonProperty("sales_person") String salesPerson,
        String cif,
        String account,
        @JsonProperty("error_codes") List<String> errorCodes,
        Integer limit,
        String cursor
) {
    public int pageSize() {
        return limit == null ? 500 : Math.max(1, Math.min(limit, 1000));
    }
}
