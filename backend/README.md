# Quote processing backend

Spring Boot service for the React data table in the parent project.

## Run

Requirements: Java 17+ and Maven 3.9+.

```bash
mvn spring-boot:run
```

The service listens on `http://localhost:8080`.

## API

`POST /v1/fx/quotes` accepts the same request shape used by the frontend:

```json
{
  "quote_date_after": "2026-11-09",
  "quote_date_before": "2026-11-10",
  "channel": "GW",
  "team_codes": ["FX Sales 1"],
  "limit": 500,
  "cursor": null
}
```

The response is cursor-compatible:

```json
{
  "quotes": [],
  "next_cursor": "c500",
  "has_more": true
}
```

The service currently uses an H2 database initialized from `schema.sql` and `data.sql`. Results are loaded through Spring Data JPA using `QuoteEntity`, `QuoteRepository`, and JPA `Specification` filters. Replace H2 with the production database connection when the real data source is available.
