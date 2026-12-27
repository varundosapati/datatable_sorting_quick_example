package com.example.quotes.service;

import com.example.quotes.model.QuoteEntity;
import com.example.quotes.model.QuotePage;
import com.example.quotes.model.QuoteRecord;
import com.example.quotes.model.QuoteSearchRequest;
import com.example.quotes.repository.QuoteRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class QuoteService {
    private final QuoteRepository quoteRepository;

    public QuoteService(QuoteRepository quoteRepository) {
        this.quoteRepository = quoteRepository;
    }

    public QuotePage find(QuoteSearchRequest request) {
        int offset = decodeCursor(request.cursor());
        int pageSize = request.pageSize();
        PageRequest pageRequest = PageRequest.of(offset / pageSize, pageSize,
                Sort.by(Sort.Order.asc("tradeDate"), Sort.Order.asc("dealNumber")));

        Page<QuoteEntity> result = quoteRepository.findAll(buildSpecification(request), pageRequest);
        List<QuoteRecord> quotes = result.getContent().stream().map(QuoteEntity::toRecord).toList();
        boolean hasMore = result.hasNext();
        int nextOffset = offset + quotes.size();
        return new QuotePage(quotes, hasMore ? "c" + nextOffset : null, hasMore);
    }

    private static Specification<QuoteEntity> buildSpecification(QuoteSearchRequest request) {
        return Specification.allOf(
                equalsIgnoreCase("sourceSystem", request.channel()),
                in("teamCode", request.teamCodes()),
                in("errorCode", request.errorCodes()),
                contains("currencyPair", request.currencyPair()),
                contains("salesPerson", request.salesPerson()),
                contains("customerNumber", request.cif()),
                contains("account", request.account()),
                greaterThanOrEqualTo("tradeDate", request.quoteDateAfter()),
                lessThanOrEqualTo("tradeDate", request.quoteDateBefore())
        );
    }

    private static Specification<QuoteEntity> equalsIgnoreCase(String field, String value) {
        return (root, query, builder) -> !hasValue(value) || "ALL".equalsIgnoreCase(value)
                ? null : builder.equal(builder.lower(root.get(field)), value.toLowerCase());
    }

    private static Specification<QuoteEntity> in(String field, List<String> values) {
        return (root, query, builder) -> !hasValues(values) ? null : root.get(field).in(values);
    }

    private static Specification<QuoteEntity> contains(String field, String value) {
        return (root, query, builder) -> !hasValue(value)
                ? null : builder.like(builder.lower(root.get(field)), "%" + value.trim().toLowerCase() + "%");
    }

    private static Specification<QuoteEntity> greaterThanOrEqualTo(String field, String value) {
        return (root, query, builder) -> !hasValue(value)
                ? null : builder.greaterThanOrEqualTo(root.<String>get(field), value);
    }

    private static Specification<QuoteEntity> lessThanOrEqualTo(String field, String value) {
        return (root, query, builder) -> !hasValue(value)
                ? null : builder.lessThanOrEqualTo(root.<String>get(field), value);
    }

    private static boolean hasValues(List<String> values) {
        return values != null && !values.isEmpty();
    }

    private static boolean hasValue(String value) {
        return value != null && !value.isBlank();
    }

    private static int decodeCursor(String cursor) {
        if (cursor == null || cursor.isBlank()) return 0;
        if (!cursor.startsWith("c")) throw new IllegalArgumentException("cursor must start with 'c'");
        try {
            return Math.max(0, Integer.parseInt(cursor.substring(1)));
        } catch (NumberFormatException exception) {
            throw new IllegalArgumentException("cursor must contain a numeric offset");
        }
    }
}
