package com.example.quotes.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "quotes")
public class QuoteEntity {
    @Id
    @Column(name = "deal_number")
    private String dealNumber;
    @Column(name = "source_system", nullable = false) private String sourceSystem;
    @Column(name = "source_service", nullable = false) private String sourceService;
    @Column(name = "team_code", nullable = false) private String teamCode;
    @Column(name = "sales_person", nullable = false) private String salesPerson;
    @Column(name = "client_name", nullable = false) private String clientName;
    @Column(name = "user_name", nullable = false) private String userName;
    @Column(name = "user_phone", nullable = false) private String userPhone;
    @Column(name = "user_email", nullable = false) private String userEmail;
    @Column(name = "customer_number", nullable = false) private String customerNumber;
    @Column(nullable = false) private String account;
    @Column(name = "quote_timestamp", nullable = false) private String quoteTimestamp;
    @Column(name = "trade_date", nullable = false) private String tradeDate;
    @Column(name = "value_date", nullable = false) private String valueDate;
    @Column(name = "currency_pair", nullable = false) private String currencyPair;
    @Column(name = "buy_currency", nullable = false) private String buyCurrency;
    @Column(name = "buy_amount", nullable = false) private String buyAmount;
    @Column(name = "sell_currency", nullable = false) private String sellCurrency;
    @Column(name = "sell_amount", nullable = false) private String sellAmount;
    @Column(name = "error_code", nullable = false) private String errorCode;
    @Column(name = "error_description", nullable = false) private String errorDescription;
    @Column(name = "api_error_type", nullable = false) private String apiErrorType;
    @Column(name = "quote_request_initiated", nullable = false) private String quoteRequestInitiated;
    @Column(name = "book_request_initiated", nullable = false) private String bookRequestInitiated;
    @Column(nullable = false) private String revenue;

    protected QuoteEntity() {}

    public QuoteRecord toRecord() {
        return new QuoteRecord(sourceSystem, sourceService, teamCode, salesPerson, clientName,
                userName, userPhone, userEmail, customerNumber, account, quoteTimestamp,
                tradeDate, valueDate, currencyPair, buyCurrency, buyAmount, sellCurrency,
                sellAmount, errorCode, errorDescription, apiErrorType, dealNumber,
                quoteRequestInitiated, bookRequestInitiated, revenue);
    }
}
