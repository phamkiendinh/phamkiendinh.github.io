---
title: API Gateway
kind: Backend infrastructure
summary: A Spring Boot API gateway with built-in modules for weather, currency, crypto, holidays and IP lookup, plus caching, rate limiting, circuit breakers and Swagger UI.
hue: 18
order: 6
languages: [Java]
stack: [Java 21, Spring Boot 4, Virtual threads, Resilience4j, Caffeine, springdoc / Swagger UI, Actuator]
highlights:
  - title: One API over many
    text: Weather, air quality, exchange rates, crypto prices, public holidays and IP geolocation behind one consistent API.
  - title: Resilience built in
    text: Per-upstream timeouts, retries with backoff, concurrency limits and Resilience4j circuit breakers.
  - title: Rate limiting
    text: A per-client token bucket with X-RateLimit headers, and 429 with Retry-After when it runs out.
  - title: Switchable modules
    text: Each module can be turned off in config, and its endpoints and Swagger group disappear with it.
---

## The idea

Most apps call several public APIs, and each one has its own errors, limits and outages. This
gateway puts them behind **one consistent API** and handles the hard parts once: caching, retries,
rate limits, failures and documentation.

## Modules and proxy routes

Built-in modules cover weather and air quality (Open-Meteo), exchange rates (Frankfurter), crypto
prices (CoinGecko), public holidays (Nager.Date), IP geolocation, and an overview endpoint that
combines them for a city. Each module can be switched off in `application.yml`, and its endpoints and Swagger
group then disappear. Upstreams can also be exposed as **proxy-only routes** (`/proxy/{name}/**`)
with no code at all.

## Resilience, per upstream

Every external API has its own settings: connect and read timeouts, a cache TTL (for example 60
seconds for crypto prices and 24 hours for holidays), a maximum number of concurrent calls, retries
with backoff, and a Resilience4j circuit breaker. A slow or failing upstream is cut off quickly
and can't take the rest of the gateway down with it.

## The request pipeline

- **Virtual threads** (Java 21) handle each request, so blocking upstream calls don't use up a
  thread pool.
- **API keys** are optional, sent in the `X-API-Key` header.
- **Rate limiting** uses a token bucket per client (the API key, or the IP address when keys are
  off), with burst support and `X-RateLimit-*` headers. Clients that run out get `429` with
  `Retry-After`.
- Every request gets an **ID** that appears in the logs and responses. Errors are returned as RFC 9457
  `problem+json`.
- **Swagger UI**, Actuator health and metrics, response compression and graceful shutdown are
  built in.

Integration tests cover module toggling, resilience behaviour, security and rate limiting.
