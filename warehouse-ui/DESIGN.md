# Architectural Design Document: Warehouse Management System

Designed for the **IIT Bombay Technical Assessment for Full-Stack Software Engineer**.

---

## 1. Architectural Overview & System Decomposition

The system is architected as a decoupled, multi-tier web application designed for clarity, data integrity, and strict access governance:

```
[ React + TypeScript Client ]  (Sirnik.co Minimalist Dark Aesthetic, WCAG 2.1 Accessible)
             │
             │ HTTPS / JSON (Bearer TokenAuthentication)
             ▼
[ Django REST Framework API ]  (Stateless REST layer with Django Model Layer)
             │
             │ Pessimistic Row Locking (`select_for_update`) & `atomic` transactions
             ▼
[ Relational Database Engine ]  (SQLite for Local Evaluation / PostgreSQL for Production)
```

### Decoupled Tier Architecture
1. **Presentation Layer (`warehouse-ui`)**:
   - Modern React 18 single-page application written in strict TypeScript.
   - Design language inspired by [Sirnik](https://www.sirnik.co): deep matte near-black canvas (`#0A0A0A`), crisp architectural borders (`#1F1F1F`), high-contrast state badges, responsive 5×5 floor map, and dual-metric SVG data visualization.
   - Real-time synchronization driven by lightweight 3-second background polling with automated exponential backoff on network interruption.
2. **Application & Business Logic Layer (`warehouse-api`)**:
   - Django 5 and Django REST Framework (DRF).
   - Strict dual-tier security: UI view routing conditions mirrored by DRF `BasePermission` classes that reject unauthorized calls with `403 Forbidden`.
   - Business operations (Intake, Dispatch, Status Changes) executed within ACID transaction blocks.
3. **Storage & Audit Persistence Tier**:
   - Relational database schema with explicit foreign keys, unique indexes, and audit logs.
   - Evaluator-configurable SQLite database via `SQLITE_PATH` environment variable.

---

## 2. Domain Data Model & Entity Relationships

```
┌────────────────────┐          ┌──────────────────────┐
│       User         │ 1      * │       Pallet         │
│ ────────────────── │──────────│ ──────────────────── │
│ id                 │ loaded_by│ id                   │
│ username           │          │ pallet_number (UQ)   │
│ role (Admin/Tech/  │          │ barcode              │
│       Auditor)     │          │ product_name         │
│ is_active          │          │ quantity             │
└────────────────────┘          │ status (STORED/UNL)  │
                                │ location_id (FK/1:1) │
                                └──────────┬───────────┘
                                           │
                                           │ holds (0 or 1)
                                           ▼
┌────────────────────┐          ┌──────────────────────┐
│      Shuttle       │          │      Location        │
│ ────────────────── │          │ ──────────────────── │
│ id                 │          │ id                   │
│ shuttle_id         │          │ code (A1..E5) (UQ)   │
│ status             │          │ col ('A'..'E')       │
│ battery_percentage │          │ row (1..5)           │
│ last_position      │          │ is_transfer_point    │
└────────────────────┘          └──────────────────────┘

┌────────────────────────────┐  ┌──────────────────────┐
│   DailyOccupancyHistory    │  │  WarehouseAuditLog   │
│ ────────────────────────── │  │ ──────────────────── │
│ date (UQ)                  │  │ action               │
│ occupied_count             │  │ pallet_number        │
│ free_count                 │  │ location_code        │
│ total_locations (24)       │  │ performed_by         │
│ occupancy_percentage       │  │ timestamp            │
└────────────────────────────┘  └──────────────────────┘
```

### Relational Entity Decisions
- **`Location`**: Explicitly models all 25 coordinates (Rows 1–5, Columns A–E). `is_transfer_point` is set to `True` for `A1`. The 24 non-A1 slots have `is_transfer_point = False`.
- **`Pallet`**: Represents physical stock items. `location` is an optional `OneToOneField` referencing `Location`. When loaded, `status = STORED` and `location` references the allocated rack. When unloaded, `status = UNLOADED`, `location = None`, and `unloaded_at` is timestamped.
- **`Shuttle`**: Stores identifier (`SH-001`), battery level (0–100%), and operational state.
- **`DailyOccupancyHistory`**: Stores end-of-day snapshots of storage metrics across the 24 storage locations.
- **`WarehouseAuditLog`**: Append-only log recording actor, action type, pallet number, target location, timestamp, and metadata.

---

## 3. Role-Based Access Control (RBAC) Architecture

Security is enforced at the network protocol and API level. Client-side button hiding is purely for user ergonomics; unauthorized API requests are rejected by the backend:

| Capability | Admin | Technician | Auditor | Backend Permission Class |
|---|:---:|:---:|:---:|---|
| **View Warehouse Map & Pallet Details** | ✅ | ✅ | ✅ | `IsAuthenticatedAnyRole` |
| **View Shuttle Telemetry** | ✅ | ✅ | ✅ | `IsAuthenticatedAnyRole` |
| **Load Pallet to Racks** | ✅ | ✅ | ❌ (403) | `IsTechnicianOrAdmin` |
| **Unload Pallet from Racks** | ✅ | ✅ | ❌ (403) | `IsTechnicianOrAdmin` |
| **View Auditor Analytics & History** | ✅ | ❌ (403) | ✅ | `IsAuditorOrAdmin` |
| **Create/Deactivate Users & Reset Passwords** | ✅ | ❌ (403) | ❌ (403) | `IsAdminUserRole` |

---

## 4. Key Workflows & Concurrency Safeguards

### A. Pallet Intake Workflow (Load)
1. User supplies `pallet_number`, `barcode`, `product_name`, `quantity`, and `destination`.
2. Destination validation ensures coordinate is valid (A1–E5) and explicitly rejects `A1` with error: *"Location A1 is the Transfer Point and cannot be used for storage."*
3. The transaction opens with `transaction.atomic()`:
   - Location is locked using `Location.objects.select_for_update().get(code=destination)`.
   - The system asserts no active pallet currently references this location. If occupied, the transaction aborts with HTTP `400 Bad Request`.
   - Pallet record is created with `status = STORED` and assigned to destination.
   - Shuttle position updates to destination slot.
   - Audit entry is recorded.
4. Returns HTTP `201 Created` with serialized pallet details.

### B. Pallet Dispatch Workflow (Unload)
1. User provides `location_code` (e.g. `B2`).
2. Within `transaction.atomic()`:
   - Target location is locked via `select_for_update()`.
   - System confirms location holds an active stored pallet. If empty, returns HTTP `400 Bad Request`.
   - Pallet is updated to `status = UNLOADED`, disassociated from location (`location = None`), and stamped with `unloaded_at` and `unloaded_by`.
   - Shuttle position resets to `A1`.
   - Location immediately returns to free state.
3. Returns HTTP `200 OK`.

---

## 5. Auditor Dashboard & 7-Day Historical Metrics Definition

### Definition of Daily Metrics
- **Storage Universe**: Total capacity is defined as **24 slots**. Transfer Point `A1` is omitted from capacity calculations because it acts solely as a transient portal.
- **Occupied Count ($O_d$)**: Number of storage locations occupied at the close of day $d$ (23:59 UTC).
- **Free Count ($F_d$)**: Unallocated storage locations ($24 - O_d$).
- **Occupancy Percentage**: Calculated as:
  $$\text{Utilization} = \left(\frac{O_d}{24}\right) \times 100\%$$

### Relationship Between Historical Sample Data & Current Warehouse State
- Day -6 through Day -1 represent reproducible baseline snapshots showing warehouse traffic trends.
- **Day 0 (Day 7 / Today)** is dynamically synchronized with the live database count of stored pallets. Any load or unload action taken by a technician immediately shifts Day 7's occupied vs. free metrics, providing live consistency across the dashboard.

---

## 6. Engineering Decisions & Trade-Offs

| Decision | Selected Approach | Rationale & Trade-Offs |
|---|---|---|
| **Authentication Scheme** | DRF Token Authentication | Simple, robust, immune to cross-origin cookie restrictions on disparate free cloud hosts, and easily parsed by Playwright tests. |
| **Floor Synchronization** | 3-Second Background Polling | Satisfies the 5-second multi-session synchronization brief without the operational overhead, state management, and WebSocket reconnect complexity of Django Channels. |
| **Grid Cell Indicators** | Dual Indicator (Color + Badge + Text) | Complies with accessibility standards (WCAG 2.1) ensuring color-blind users can discern occupied, free, and transfer point cells. |
| **Shuttle Simulation** | Persistent Database Model | Satisfies brief specification requiring stored shuttle state without simulating complex non-essential physics engines. |
| **Playwright Automation** | Noninteractive Chromium Runner | Single unified command (`npm test`) that respects `PLAYWRIGHT_JSON_OUTPUT_FILE` and dynamically reads evaluator credentials. |
