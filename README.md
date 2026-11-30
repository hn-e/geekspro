# Meridian Catalogue

An extensible Product Catalogue MVP built with **React (TypeScript)** and **Node.js / Express (TypeScript)**. Designed as a clean, non-throwaway foundation where the product data source, email delivery provider, and visual look & feel can evolve independently without rewriting core business logic.

---

## Stack Choice & Rationale

- **Frontend:** **React 18 + TypeScript + Vite + Tailwind CSS v4**
  - Fast developer feedback, strict type safety via `@catalogue/shared`, centralized CSS design tokens (`frontend/src/index.css`) so rebranding stays isolated from feature components, and zero direct calls to third-party APIs.
- **Backend:** **Node.js + Express + TypeScript**
  - Lightweight, AWS-friendly stateless REST API sharing Zod validation schemas and DTO types with the frontend via `@catalogue/shared`, using Ports & Adapters (`ProductCatalogProvider` and `EmailProvider`) so data sources and mail transports swap cleanly.

---

## Quick Start (Under 2 Minutes)

**Prerequisites:** Node.js `>= 20` and `npm` (no Docker, database, or paid accounts required).

1. **Install dependencies** (also compiles `@catalogue/shared` automatically):
   ```bash
   npm install
   ```

2. **Start both the backend API and React storefront**:
   ```bash
   npm run dev
   ```

3. **Open in your browser**:
   - Storefront: `http://localhost:5173`
   - Backend API health check: `http://localhost:4000/api/health`

> **Verifying Enquiry Emails Locally (Zero Config):**
> Out of the box, enquiry emails are delivered to the built-in `LocalOutboxEmailProvider`, logged in the terminal, saved to `backend/.local-inbox/emails.json`, and viewable directly in the browser via the **"Sales Inbox"** button in the top navigation bar (or inside the "Thank you" confirmation dialog).

---

## Configuration (Optional)

All defaults work without a `.env` file. To customize settings, copy the example file:

```bash
cp .env.example .env
```

Key options documented in [`.env.example`](.env.example):

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `4000` | Backend HTTP port |
| `PRODUCT_PROVIDER` | `fakestore` | `fakestore` (live Fake Store API with cache) or `local` (deterministic offline seed) |
| `FEATURED_PRODUCT_IDS` | *(empty)* | Optional comma-separated list of 5 product IDs for the Home featured section; defaults to top 5 by rating |
| `CATALOG_FALLBACK_TO_SEED` | `true` | Falls back to bundled seed catalogue if Fake Store API is unreachable |
| `SALES_INBOX_EMAIL` | `sales@meridiancatalogue.example` | Recipient address for customer product enquiries |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASS` | *(empty)* | When `SMTP_HOST` is set, switches automatically to `SmtpEmailProvider` (compatible with AWS SES, Mailpit, etc.) |

---

## Scripts

Run from the repository root:

```bash
npm run dev         # Start API (:4000) + React app (:5173) concurrently
npm run typecheck   # Strict TypeScript check across shared, backend, and frontend
npm test            # Run all backend and frontend Vitest suites
npm run build       # Production TypeScript + Vite build across all workspaces
```

---

## Architecture Overview

```text
packages/shared/   --> Single source of truth for DTOs & Zod schemas (@catalogue/shared)
backend/
  src/domain/
    ports/         --> ProductCatalogProvider & EmailProvider interfaces
    services/      --> CatalogService & EnquiryService (pure business logic)
  src/infrastructure/
    catalog/       --> FakeStoreProductProvider (anti-corruption layer + TTL cache)
                   --> LocalSeedProductProvider (offline/test adapter)
    email/         --> LocalOutboxEmailProvider (zero-config dev inbox)
                   --> SmtpEmailProvider (Nodemailer / AWS SES ready)
  src/routes/      --> Express REST endpoints (/api/products, /api/categories, /api/enquiries)
frontend/
  src/api/         --> Typed API client (communicates strictly with /api/*)
  src/index.css    --> Centralized CSS custom property design tokens
  src/pages/       --> HomePage, CategoryPage, SearchPage, ProductPage
  src/components/  --> Reusable UI, SearchBar, EnquiryModal, DevInboxDrawer
```

### API Endpoints

- `GET /api/health` — Readiness and active provider status
- `GET /api/products/featured` — 5 featured "top rated" products for the Home page
- `GET /api/categories` — All categories with counts and preview thumbnails
- `GET /api/categories/:slug` — Category view split into `topRated` and `additional` products
- `GET /api/products?q=...` — Server-side case-insensitive product search
- `GET /api/products/:id` — Product detail and related items in the same category
- `POST /api/enquiries` — Validated enquiry submission routed to the sales inbox
- `GET /api/dev/inbox` — Dev-only endpoint to inspect locally captured enquiry emails

---

## Additional Documentation

- [`DECISIONS.md`](DECISIONS.md) — Assumptions, simplifications, extensibility design, next steps, and time log
- [`AI_USAGE.md`](AI_USAGE.md) — AI tools, instruction files, key prompts, and review findings
- [`AGENTS.md`](AGENTS.md) — Repository engineering rules for AI coding agents
