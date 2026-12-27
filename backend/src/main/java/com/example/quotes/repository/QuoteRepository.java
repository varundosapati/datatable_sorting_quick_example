package com.example.quotes.repository;

import com.example.quotes.model.QuoteEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

public interface QuoteRepository extends JpaRepository<QuoteEntity, String>, JpaSpecificationExecutor<QuoteEntity> {
}
