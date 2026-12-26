---
title: Scraper
kind: Data & security
summary: A scheduled web scraper with a dashboard, a control board and a data-analysis board. One Go binary and one SQLite file, with no CDN.
hue: 38
order: 4
languages: [Go]
stack: [Go, SQLite, Vanilla JS, Hand-built SVG charts, CSS]
highlights:
  - title: No-code jobs
    text: Map page content to fields with CSS selectors, follow pagination, and preview the result live before saving.
  - title: Analysis
    text: Run statistics, new-versus-seen items, numeric trends, histograms and a searchable record browser with CSV and JSON export.
  - title: Security first
    text: scrypt passwords, CSRF tokens, a strict Content Security Policy, roles and an audit log.
  - title: Safe outbound requests
    text: Every connection's real IP is checked after DNS lookup, so it can't be tricked into reaching private networks. It also respects robots.txt.
cover:
  src: ../../assets/projects/scraper/dashboard.png
  alt: Scraper dashboard with run success rate, items scraped, charts and per-job health
gallery:
  - src: ../../assets/projects/scraper/analysis-dark.png
    alt: Data analysis board in dark mode, with items per run split into new and seen before, and a price trend
    caption: The data-analysis board tells new items from ones seen in earlier runs.
  - src: ../../assets/projects/scraper/control.png
    alt: Control board with two scheduled jobs and a run log
    caption: The control board. Jobs here use the practice sites books.toscrape.com and quotes.toscrape.com.
---

## The idea

A scraper is a program that fetches any URL you give it, which makes it a security risk by design.
I wanted to build one that is useful (scheduled jobs, analysis, exports) **and** safe to expose to
several users. The result ships as a single Go binary with an embedded UI and a single SQLite file,
with no CDN and no external services.

## Four boards

| Board | What it does |
|---|---|
| Dashboard | Success rate compared with the previous period, runs and new-item counts, charts, per-job health, top errors. |
| Control board | Create jobs by mapping CSS selectors to fields, follow pagination, **test the extraction live**, run now, pause the scheduler. |
| Data analysis | Run statistics (including p95 time), new versus seen items, numeric trends with a min–max band, histograms, a record browser, CSV/JSON export. |
| Security | Users and roles, the audit log, threat counters, the active policy. |

Every chart is hand-built SVG, with keyboard tooltips and a "View as table" toggle.

## Defending against SSRF

The interesting part is outbound requests. Checking the URL is not enough, because a domain can
resolve to `127.0.0.1` or a cloud metadata address, or redirect there later. So the **dialer checks
the actual IP each connection goes to**, after DNS resolution. It refuses loopback, private,
link-local (including `169.254.169.254`), CGNAT, reserved, multicast and NAT64/6to4/Teredo
addresses, and repeats the check on every redirect hop. Responses are limited to text types and
5 MiB *after* decompression. robots.txt is followed with RFC 9309 rules, with a minimum delay per
host.

## Hardening the app itself

- scrypt password hashing, account lockout, and the same message and timing for every failed sign-in.
- Server-side sessions that store only a SHA-256 of the cookie token, rotated at sign-in.
- A CSRF token plus an Origin check on every write, and a strict CSP with no inline script or style.
- All UI is built with `textContent`, so scraped data is never parsed as HTML. CSV export blocks
  spreadsheet formula injection.
- Three roles (viewer, operator, admin) and an audit log kept for a year.

End-to-end tests cover the SSRF guard, CSRF, role checks, lockout, and the whole
scrape → analyse → export flow.
