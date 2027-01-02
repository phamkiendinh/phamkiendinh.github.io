---
title: OpenWorld Store & Admin
kind: E-commerce platform
summary: An online store and its back office, as two apps that share one MySQL database. A Spring Boot storefront for customers and a Django admin panel for the shop team.
hue: 172
order: 1
languages: [Java, Python]
stack: [Java 17, Spring Boot 4, Thymeleaf, JPA, Django 5, Channels, Celery, MySQL, Redis, Elasticsearch, MinIO, Stripe, PayPal, Docker, GitLab CI/CD, Nginx]
highlights:
  - title: Checkout that holds up
    text: Guest carts merge into the account at sign-in, coupons follow the admin's rules, and an order and its stock change are saved in one transaction.
  - title: Payments
    text: Stripe Checkout, PayPal and bank transfer. Online payments are confirmed with the gateway on the server, or by its signed webhook, before an order is marked paid.
  - title: Admin panel
    text: Products, orders, coupons, review moderation and blog posts, with two-factor sign-in, a live dashboard, an audit log and Excel export.
  - title: Behind the scenes
    text: Elasticsearch product indexing, MinIO image storage, and Celery jobs that run scheduled tasks and refresh currency rates.
---

## The idea

A real shop needs two very different applications: a fast, simple storefront for customers, and a
back office where the shop team manages everything else. I built them as two separate apps in two
languages, each using the framework that fits its job best, on top of one shared MySQL database.

- **The storefront** (Java 17, Spring Boot 4, Thymeleaf, JPA) covers the catalog with search,
  filters and sorting, product pages with reviews, the cart, checkout, payments, customer accounts,
  an address book, order history and a blog.
- **The admin panel** (Django 5) covers products, orders, coupons, review moderation and blog posts.
  It adds two-factor sign-in, a live dashboard over Django Channels, an audit log and Excel export.

## Sharing one database safely

Two apps writing to the same schema can easily break each other, so I set clear ownership rules:

- The storefront owns the main domain tables (`users`, `products`, `orders` and so on). Hibernate
  may add columns, but it never renames or drops them.
- The admin keeps its own tables under an `adm_` prefix and reads the shared tables with plain SQL.
  For that reason, column names, table names and status values are a fixed contract between the
  two apps.
- Coupon rules are written once and checked the same way on both sides, so a code the admin creates
  behaves exactly as described at checkout.

## Getting money and stock right

Placing an order saves the order and decrements stock in **one database transaction**, so a failed
step never leaves stock out of sync. Stripe and PayPal payments are **verified with the gateway on
the server** before an order is marked paid. The redirect from the payment page alone is never
trusted. If the customer never comes back to the site, a **signed webhook** from Stripe or PayPal
confirms the order instead. Bank transfer is offered as an offline option.

Every form carries a CSRF token, and sign-in, registration, reviews and order lookup are rate limited
per IP address.

## Shipping it

Each commit is tested on GitLab CI/CD and built into a Docker image. That image deploys to staging
automatically from `main`, and production is a manual step that deploys the same image. Secrets
live in CI/CD variables, never in the image. Locally, a small launcher checks the tools, starts
Docker and MySQL, creates missing config files and opens the store.

## Next steps

- Product variants, a wishlist, invoices, and tax and shipping calculation.
