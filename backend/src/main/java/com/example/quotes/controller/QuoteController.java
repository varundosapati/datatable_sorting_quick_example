package com.example.quotes.controller;

import com.example.quotes.model.QuotePage;
import com.example.quotes.model.QuoteSearchRequest;
import com.example.quotes.service.QuoteService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/v1/fx")
public class QuoteController {
    private final QuoteService quoteService;

    public QuoteController(QuoteService quoteService) {
        this.quoteService = quoteService;
    }

    @PostMapping("/quotes")
    public QuotePage quotes(@Valid @RequestBody QuoteSearchRequest request) {
        return quoteService.find(request);
    }
}
