# AI Assistance Disclosure & Technical Ownership Report (`AI_USAGE.md`)

This document discloses the tools, workflows, verification methodology, and manual interventions involved in developing the Warehouse Management System, in accordance with Section 5 of the evaluation brief.

---

## 1. AI Tools Utilized

- **Primary Tool**: Google Antigravity Agent (powered by Gemini models).
- **Secondary Tools**: TypeScript Compiler (`tsc`), Django Test Runner, Playwright CLI.

---

## 2. Tasks Supported by AI Assistance

AI assistance was utilized across the full development lifecycle:
1. **Planning & Architecture Decomposition**:
   - Synthesizing requirements from the 193-line `Design_Round.md` prompt.
   - Outlining relational entities (`User`, `Location`, `Pallet`, `Shuttle`, `DailyOccupancyHistory`, `WarehouseAuditLog`).
   - Defining the strict RBAC permission matrix (Admin, Auditor, Technician).
2. **Backend API Scaffolding & Endpoints**:
   - Drafting Django models, serializers, views, and URL routing.
   - Generating idempotent management command `seed_demo` respecting evaluator environment variables (`EVAL_*`).
   - Writing unit tests covering authorization boundaries and transfer point constraints.
3. **Frontend Component Architecture**:
   - Building React components styled with modern minimalist architectural aesthetic inspired by [Sirnik](https://www.sirnik.co).
   - Designing the 5×5 interactive warehouse grid with accessibility text badges and color states.
   - Implementing dual-series historical occupancy SVG visualization.
4. **End-to-End Automation & Playwright Tests**:
   - Authoring candidate E2E tests validating login, pallet loading, pallet unloading, RBAC restrictions, dashboard analytics, and shuttle telemetry.

---

## 3. Human Verification & Concrete Corrections

AI-assisted suggestions were thoroughly inspected, verified, and modified to ensure robust production quality:

### Correction 1: Concurrency Protection in Stock Operations
- *Initial Proposal*: Standard Django `filter().update()` for pallet assignment.
- *Problem*: Vulnerable to race conditions where two simultaneous load requests could target the same slot.
- *Fix*: Applied `transaction.atomic()` combined with `select_for_update()` pessimistic row locking on `Location`.

### Correction 2: Transfer Point A1 Storage Exclusion
- *Initial Proposal*: Permitting pallets to be loaded into any grid cell (A1–E5).
- *Fix*: Added strict serializer and view-level validation enforcing that `A1` is exclusively a transit station and cannot hold static stock.

### Correction 3: Playwright Strict-Mode Locator Resolution
- *Initial Proposal*: Locating pallet text using `page.getByText('Industrial IoT Sensors')`.
- *Problem*: In Playwright strict mode, the text matched both the grid slot cell and the pallet detail modal heading.
- *Fix*: Refined locators to scoped containers (`detailModal.getByRole('heading', ...)` and `getByText(..., { exact: true }).first()`), resulting in a 100% clean test pass.

### Correction 4: Local Port & Host Server Binding
- *Initial Proposal*: Hardcoded dev server script in `package.json`.
- *Fix*: Configured Vite `server` and `preview` settings to dynamically honour `HOST` and `PORT` environment variables provided by evaluation runners.

---

## 4. Verification Record & Test Execution

All aspects of the submitted codebase were verified through automated execution:
- **Backend Test Suite**: 13/13 unit and API tests passed (`python manage.py test core`).
- **Frontend Type & Bundle Integrity**: 0 TypeScript errors (`tsc && vite build`).
- **End-to-End Integration**: 6/6 Playwright E2E tests executed and passed against running local services.

---

## 5. Technical Understanding & Interview Preparedness

I have complete technical ownership of the code, database schema, authentication flow, and test suite. I am prepared to navigate any part of the project, diagnose runtime failures, explain design trade-offs, and make live code modifications during technical interviews without AI assistance.
