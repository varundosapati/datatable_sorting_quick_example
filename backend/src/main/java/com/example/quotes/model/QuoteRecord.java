package com.example.quotes.model;

import com.fasterxml.jackson.annotation.JsonProperty;

public record QuoteRecord(
        @JsonProperty("source_system") String sourceSystem,
        @JsonProperty("source_service") String sourceService,
        @JsonProperty("team_code") String teamCode,
        @JsonProperty("sales_person") String salesPerson,
        @JsonProperty("client_name") String clientName,
        @JsonProperty("user_name") String userName,
        @JsonProperty("user_phone") String userPhone,
        @JsonProperty("user_email") String userEmail,
        @JsonProperty("customer_number") String customerNumber,
        String account,
        String timestamp,
        @JsonProperty("trade_date") String tradeDate,
        @JsonProperty("value_date") String valueDate,
        @JsonProperty("currency_pair") String currencyPair,
        @JsonProperty("buy_currency") String buyCurrency,
        @JsonProperty("buy_amount") String buyAmount,
        @JsonProperty("sell_currency") String sellCurrency,
        @JsonProperty("sell_amount") String sellAmount,
        @JsonProperty("error_code") String errorCode,
        @JsonProperty("error_description") String errorDescription,
        @JsonProperty("api_error_type") String apiErrorType,
        @JsonProperty("deal_number") String dealNumber,
        @JsonProperty("quote_request_initiated") String quoteRequestInitiated,
        @JsonProperty("book_request_initiated") String bookRequestInitiated,
        String revenue
) {}
