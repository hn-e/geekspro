# AGENTS.md

Engineering instructions for AI coding agents working in this repository.

## Project Purpose
An extensible Product Catalogue MVP built with React (TypeScript) and Node.js (Express + TypeScript). The architecture prioritizes clean boundaries so the product data source, UI look & feel, and email provider can be replaced independently without rewriting business logic.

## Architecture & Hard Boundaries
1. **Never call external catalog APIs from `frontend/`**. All product, category, search, and enquiry operations must flow through the backend REST API (`/api/*`).
2. **Program against ports (interfaces) in `backend/src/domain/ports/`**:
   - `ProductCatalogProvider` wraps upstream product sources (currently `FakeStoreProductProvider`).
   - `EmailProvider` wraps outbound email delivery (currently `LocalOutboxEmailProvider` for zero-config local runs and `SmtpEmailProvider` via Nodemailer for SMTP / AWS SES).
3. **Anti-corruption layer**: External data quirks (e.g., missing SKUs, misspelled categories like `"jewelery"`, raw strings) must be normalized inside the infrastructure adapter before reaching `CatalogService` or API responses.
4. **Shared contracts**: Keep request/response DTOs and Zod validation schemas in `packages/shared` (`@catalogue/shared`) so frontend and backend share one source of truth.
5. **Design tokens**: Keep brand colors, typography, spacing, and radii as CSS custom properties in `frontend/src/index.css` so visual rebranding stays decoupled from feature logic.

## Coding & Verification Standards
- TypeScript `strict: true` across all packages; avoid `any`.
- Validate all incoming payloads and environment configuration with Zod.
- Escape user-supplied strings before embedding in HTML emails (`escapeHtml`).
- Never commit secrets or `.env` files; document every variable in `.env.example`.
- Write unit and integration tests for critical paths (`CatalogService`, `EnquiryService`, API routes, and UI user flows).
- Run `npm run typecheck`, `npm test`, and `npm run build` before considering any change complete.
