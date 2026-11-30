# Architectural Decisions & Assumptions

## 1. Assumptions Made Where Acceptance Criteria Were Unclear

1. **Curating "5 chosen top-rated" products on the Home page**
   - *Gap:* The Fake Store API does not include a `featured` flag or an admin curation endpoint.
   - *Decision:* `CatalogService.getFeaturedProducts(5)` checks an optional `FEATURED_PRODUCT_IDS` environment variable (comma-separated list of 5 IDs, preserving explicit curation order) and falls back cleanly to selecting the top 5 products ranked by `rating.rate` descending, then `rating.count` descending. If a configured ID is missing upstream, the service tops up remaining slots from top-rated items so the home grid always displays 5 featured products.

2. **Splitting Category Pages into "Top Rated" and "Additional" products**
   - *Gap:* The specification does not define a numeric threshold for "top rated" within a category.
   - *Decision:* Fake Store categories have 4–6 items with widely varying scores (for example, Jewellery ratings range from `4.6` down to `1.9`). A fixed threshold like `>= 4.0` would leave some categories with zero or one top-rated product. Instead, `CatalogService` ranks category products by rating and assigns the top 2 items (or top 1 if a category has only 2 items) to **Top Rated** and the remaining distinct items to **More in {Category}**, ensuring both sections remain populated with zero duplicate cards.

3. **Search Matching Behaviour**
   - *Gap:* Exact fields and matching strategy for search were left open.
   - *Decision:* Submitting the Search bar triggers `GET /api/products?q=...`. Matching is case-insensitive and token-based across `title`, `description`, `category.name`, and `sku`, with lightweight punctuation normalization (so searching `mens jacket` matches `"Men's Clothing"` + `"Mens Cotton Jacket"`). Results rank title matches ahead of description-only matches.

4. **Sales Inbox Delivery Without Paid Accounts or Docker**
   - *Gap:* Enquiries must send an email to a sales inbox while keeping reviewer setup under 10 minutes with zero paid accounts.
   - *Decision:* Rather than requiring SMTP credentials or Docker/Mailpit, the backend defaults to `LocalOutboxEmailProvider` (in-memory + persisted to `backend/.local-inbox/emails.json`), paired with a dev-only **Sales Inbox** drawer in the header so reviewers can inspect the actual rendered HTML email immediately after submitting an enquiry. Providing `SMTP_HOST` in `.env` swaps transparently to `SmtpEmailProvider` (Nodemailer) for real SMTP / AWS SES delivery.

5. **Data Normalization & Resilience**
   - *Gap:* Fake Store API uses raw floats without currency codes, omits SKUs, misspells `"jewelery"`, and returns `200 OK` with an empty body for unknown IDs.
   - *Decision:* All upstream quirks are isolated inside `FakeStoreProductProvider` and `normalizeProduct.ts` (mapping `"jewelery"` -> `"Jewellery"`, generating deterministic URL slugs like `mens-clothing` and SKUs `MRD-XXXX`, attaching `currency: 'USD'`, and converting empty `200` responses into clean `404` errors). `FakeStoreProductProvider` also adds a 5-minute TTL cache, concurrent request deduplication, and an optional fallback to `LocalSeedProductProvider` (`CATALOG_FALLBACK_TO_SEED=true`) so demos work even if the public API throttles or goes offline.

---

## 2. Requirements Simplified or Intentionally Excluded

- **No Admin UI or Database for Featured Curation:** Replaced with `FEATURED_PRODUCT_IDS` env configuration + rating sort fallback to avoid unnecessary database setup in a 2–3 hour PoC.
- **No Cart, Checkout, or Customer Auth:** The entrepreneur's MVP scope centers on product discovery and lead capture via enquiries.
- **No Docker Setup Required:** Node workspaces run both apps concurrently with two commands (`npm install` + `npm run dev`), eliminating container overhead while keeping the backend 12-factor ready for containerization later.

---

## 3. How the Design Evolves Beyond the PoC

1. **Swappable Product Source (`ProductCatalogProvider`):**
   - `CatalogService` and `EnquiryService` depend only on `ProductCatalogProvider` (`backend/src/domain/ports/productCatalog.ts`). Replacing Fake Store API with PostgreSQL/RDS, Shopify, or Contentful requires implementing two methods (`getAllProducts`, `getProductById`) in a new adapter without changing routes, services, or the React app.
2. **Swappable Email Transport (`EmailProvider`):**
   - `EnquiryService` formats and HTML-escapes emails independently of delivery. Switching from local dev outbox to AWS SES or SendGrid requires zero business-logic changes.
3. **Swappable Look & Feel:**
   - Brand colors, surfaces, typography, and card radii live as CSS custom properties in `frontend/src/index.css`. When the entrepreneur's creative agency finalizes branding, visual updates happen at the token and component layer without touching API contracts or routing.
4. **Shared Type Contracts (`@catalogue/shared`):**
   - Request/response DTOs and Zod schemas are shared across backend and frontend, preventing client/server drift as new fields (variants, stock levels, multi-currency) are introduced.
5. **AWS Deployment Compatibility:**
   - The frontend compiles to static assets ideal for **S3 + CloudFront**.
   - The backend is stateless with `/api/health`, CORS config, and env-based secrets ready for **AWS App Runner** or **ECS Fargate**, pairing naturally with **AWS SES** for SMTP and **RDS / ElastiCache** when migrating off Fake Store.

---

## 4. What I Would Do Next With Another Day

1. **Persistent Storage & Async Queue:** Store enquiries and curated featured product flags in PostgreSQL (Prisma/Drizzle) and dispatch emails via an async worker/SQS queue with retries instead of inline HTTP request execution.
2. **Enriched Filtering & Pagination:** Add category/price-range facets, sorting controls, and cursor/page-based pagination once the catalogue grows beyond 20 products.
3. **End-to-End Browser Tests & CI:** Add Playwright E2E tests running against the real Express server plus a GitHub Actions workflow running `typecheck`, `test`, and `build` on every PR.
4. **Docker Compose Option:** Add a multi-stage `Dockerfile` and `docker-compose.yml` (with Mailpit) alongside the native npm workflow for teams standardizing on containers.

---

## 5. Time Spent

Approximate time breakdown (~30 minutes total end-to-end):

- **Planning & Stack Selection (~5 mins):** Evaluated stack options against local tooling and follow-up live coding constraints, defined Ports & Adapters architecture, and initialized Git branches (`main` -> `feat/product-catalogue`).
- **Building (~15 mins):** Implemented `@catalogue/shared` Zod contracts, Express API (`CatalogService`, `EnquiryService`, `FakeStoreProductProvider`, `LocalOutboxEmailProvider`, `SmtpEmailProvider`), and React/Tailwind storefront pages + Dev Sales Inbox.
- **Testing & Verification (~5 mins):** Wrote 18 backend unit/integration tests and 4 React UI flow tests, caught and fixed the search substring false-positive bug and `vite-env.d.ts` type issue, and ran a live smoke check against `https://fakestoreapi.com`.
- **Review & Documentation (~5 mins):** Authored `AGENTS.md`, `README.md`, `DECISIONS.md`, and `AI_USAGE.md`, and verified clean `typecheck`, `test`, and `build` runs.

