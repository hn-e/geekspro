# AI Usage Notes

## 1. Tools & Models Used

- **AI Coding Environment:** Antigravity IDE agentic assistant
- **Model:** Gemini 4 Hydrogen
- **Human Direction & Review:** Stack selection, architectural boundaries, assumption trade-offs, test review, and live verification

---

## 2. Committed Agent Instruction Files

- [`AGENTS.md`](AGENTS.md) is committed at the repository root and enforced throughout implementation:
  - Prohibits direct third-party catalog API calls from `frontend/`
  - Requires `ProductCatalogProvider` and `EmailProvider` ports in `backend/src/domain/ports/`
  - Enforces an anti-corruption normalization layer in infrastructure adapters
  - Keeps DTOs and Zod validation in `@catalogue/shared`
  - Isolates design tokens in `frontend/src/index.css`
  - Requires HTML escaping in email templates (`escapeHtml`) and verification via `typecheck`, `test`, and `build`

---

## 3. Plan / Specification Used

1. Initialize `main` cleanly and build the entire deliverable on feature branch `feat/product-catalogue` for a clear PR diff.
2. Define shared DTOs and Zod validation schemas in `packages/shared` (`@catalogue/shared`).
3. Build the Express API around domain services (`CatalogService`, `EnquiryService`) and swappable adapters (`FakeStoreProductProvider`, `LocalSeedProductProvider`, `LocalOutboxEmailProvider`, `SmtpEmailProvider`).
4. Build the React + TypeScript storefront with tokenized styling, category navigation, search bar + button, product details, enquiry modal, and a zero-config Dev Sales Inbox drawer.
5. Verify critical paths with automated unit, integration, and UI flow tests plus a live upstream API smoke test.

---

## 4. Key Moments & Prompts That Shaped the Solution

1. **Stack trade-off evaluation (`React TS + Laravel` vs `React TS + Node TS`):**
   - Initially considered React + Laravel, then checked local machine prerequisites (Node v24 was ready while PHP, Composer, and Docker were absent) and opted for **React (TS) + Node.js (TS)** so the project runs immediately in two commands (`npm install`, `npm run dev`) with shared TypeScript validation across client and server.
2. **Zero-config verifiable sales inbox (`LocalOutboxEmailProvider` + Dev Inbox drawer):**
   - Instead of requiring Mailpit/Docker or paid SMTP credentials just to verify enquiry delivery, we designed a dual-provider setup behind `EmailProvider`: a zero-config local outbox viewable directly inside the app alongside a drop-in Nodemailer SMTP adapter ready for AWS SES.
3. **Anti-corruption normalization for Fake Store API:**
   - Directed the adapter to isolate upstream quirks (misspelled `"jewelery"` category, missing SKUs and currencies, empty-body `200` responses for unknown product IDs) and add TTL caching + request deduplication + optional seed fallback.
4. **Deterministic curation & non-overlapping category splits:**
   - Defined clear fallback rules for the Home "5 top rated" section (optional `FEATURED_PRODUCT_IDS` env override -> rating sort fallback) and category page split (`Top Rated` spotlight + `More in {Category}`) so every category renders meaningfully.

---

## 5. Where the AI Got Something Wrong & How It Was Caught

1. **Search substring false positives (`"mens"` matching `"womens"`, `"ring"` matching `"spring"`/`"wearing"`):**
   - *What went wrong:* The initial `CatalogService.searchProducts()` checked `haystack.includes(token)`. When running `backend/tests/catalogService.test.ts`, searching `"mens jacket"` returned `4` products instead of `1` because `"womens"` contains the substring `"mens"`. Similarly, `"ring"` would falsely match `"spring"` and `"wearing"` in product descriptions.
   - *How it was caught & fixed:* Caught by our multi-word search unit test failure (`expected 4 to be 1`). Replaced substring matching with alphanumeric word tokenization and prefix matching (`word.startsWith(token)`), and added an explicit `"ring"` regression test.
2. **Missing Vite `ImportMetaEnv` TypeScript ambient declaration:**
   - *What went wrong:* `frontend/src/api/client.ts` referenced `import.meta.env.VITE_API_BASE_URL` without `vite-env.d.ts`, causing `npm run typecheck` to fail (`TS2339: Property 'env' does not exist on type 'ImportMeta'`).
   - *How it was caught & fixed:* Caught immediately by `npm run typecheck` and fixed by adding `frontend/src/vite-env.d.ts` with `/// <reference types="vite/client" />`.
3. **Test expectation mismatch on sample jacket count:**
   - *What went wrong:* A test assertion initially expected `3` matches for `"jacket"` even though the 20-item seed catalog contained `4` jackets (IDs `3, 15, 16, 17`).
   - *How it was caught & fixed:* Flagged by Vitest on the first test run; verified the underlying seed records and updated the assertion to assert the exact sorted product IDs `[3, 17, 16, 15]`.
