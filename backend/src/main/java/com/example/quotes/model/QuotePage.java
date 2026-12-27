package com.example.quotes.model;

import com.fasterxml.jackson.annotation.JsonProperty;
import java.util.List;

public record QuotePage(
        List<QuoteRecord> quotes,
        @JsonProperty("next_cursor") String nextCursor,
        @JsonProperty("has_more") boolean hasMore
) {}
