# AERO Warehouse Management System (WMS)

A full-stack, enterprise-grade warehouse management application featuring an interactive 5×5 floor grid, Transfer Point A1 transit orchestration, strict role-based access control (RBAC), autonomous shuttle telemetry, and an auditor analytics dashboard with 7-day occupancy metrics.

Designed with a high-contrast, minimalist architectural aesthetic inspired by [Sirnik](https://www.sirnik.co).

---

## 🏛️ System Architecture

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

### Key Subsystems:
1. **5×5 Warehouse Floor Grid (25 locations)**:
   - Columns **A–E**, Rows **1–5**.
   - **Transfer Point A1**: Dedicated intake dock and departure transit station. Pallets enter via A1 for palletization and return to A1 upon unloading. Strictly excluded from static storage.
   - **24 Storage Locations (A2–E5)**: Each holds at most one pallet at any given time.
   - Multi-attribute accessibility: Distinct high-contrast indicators (`FREE`, `OCCUPIED`, `TRANSFER POINT A1`) complying with WCAG 2.1 color independence.
2. **Stock Loading & Unloading Workflows**:
   - Loading: Technicians and Admins specify Pallet Number, Barcode, Product Name, Quantity, and Destination Slot (auto-suggesting free slots).
   - Unloading: Selected pallet returns to Transfer Point A1 and departs warehouse stock.
   - Concurrency Safety: Atomic database transactions (`transaction.atomic`) with pessimistic row locking (`select_for_update`) prevent simultaneous double-booking.
3. **Role-Based Access Control (RBAC)**:
   - Dual-tier security: Enforced both on the React client and strictly across Django REST Framework `BasePermission` classes (`403 Forbidden` on unauthorized calls).
   - **Admin**: Full access across all modules, stock operations, and user administration (create users, reset passwords, toggle activation, assign roles).
   - **Auditor**: Read-only inspection mode (warehouse map, 7-day occupancy metrics & free capacity chart, audit activity ledger). Stock mutations and user admin are hidden and blocked.
   - **Technician**: Operational management (load and unload pallets, floor grid inspection, shuttle status). User admin and auditor analytics are hidden.
4. **Real-Time Synchronization**:
   - Lightweight 3-second live polling loop keeping multiple concurrent browser sessions synchronized within the required 5-second window.
5. **Autonomous Guided Shuttle Telemetry**:
   - Telemetry status card displaying Shuttle ID (`SH-001`), operational status (`IDLE`), battery percentage, and AGV controller specifications.
6. **Auditor Analytics Dashboard**:
   - 4 live KPI counters (Occupied, Free, Utilization Rate %, Pallet Total).
   - Dual-metric 7-day historical occupancy vs. free capacity SVG chart.
   - Comprehensive warehouse audit log trail.

---

## 👥 Demo User Accounts

| Role | Username | Permissions | Local Setup Credentials |
|---|---|---|---|
| **Admin** | `demo_admin` | Full control: user admin, role assignment, load/unload, auditor analytics, shuttle | Reads `EVAL_ADMIN_USERNAME`, `EVAL_ADMIN_PASSWORD` |
| **Auditor** | `demo_auditor` | Read-only inspection: floor grid, 7-day occupancy metrics, audit logs, shuttle status | Reads `EVAL_AUDITOR_USERNAME`, `EVAL_AUDITOR_PASSWORD` |
| **Technician** | `demo_technician` | Operational management: load pallets, unload pallets, floor grid, shuttle status | Reads `EVAL_TECHNICIAN_USERNAME`, `EVAL_TECHNICIAN_PASSWORD` |

---

## 🚀 Quick Start (Local Execution)

### One-Click Launch (Windows)
Double-click **`run_project.bat`** at the repository root. It will:
1. Free ports 8000 and 3000 if occupied.
2. Launch the Django API server at `http://127.0.0.1:8000`.
3. Launch the React Vite development server at `http://127.0.0.1:3000`.
4. Automatically open `http://localhost:3000` in your default browser.

### Manual Setup

#### 1. Backend API (`warehouse-api`)
```bash
cd warehouse-api
python -m venv .venv

# Activate virtual environment
# Windows:
.\.venv\Scripts\activate
# Linux/macOS:
source .venv/bin/activate

pip install -r requirements.txt
python manage.py migrate --noinput
python manage.py seed_demo
python manage.py runserver 127.0.0.1:8000 --noreload
```

#### 2. Frontend UI (`warehouse-ui`)
```bash
cd warehouse-ui
npm install
npm start
```
The application is available at `http://localhost:3000`.

---

## 🧪 Testing

### Backend Unit & Integration Tests (13/13 passing)
```bash
cd warehouse-api
python manage.py test core
```

### Frontend Playwright End-to-End Suite (6/6 passing)
```bash
cd warehouse-ui
npm test
```
*Executes candidate-authored Playwright test suite against the running UI and API on Chromium and generates full JSON test reports honoring `PLAYWRIGHT_JSON_OUTPUT_FILE`.*

---

## 📁 Repository Layout

```
WareHouse/
├── warehouse-api/             # Django 5 + Django REST Framework API
│   ├── core/                  # Models, views, serializers, permissions, migrations
│   │   ├── management/        # Idempotent seed_demo management command
│   │   ├── models.py          # User, Location, Pallet, Shuttle, History, AuditLog
│   │   ├── views.py           # REST views with atomic row locking
│   │   ├── permissions.py     # DRF RBAC permission classes
│   │   └── tests.py           # 13 backend unit and integration test cases
│   ├── warehouse_project/     # Django settings, routing, WSGI/ASGI
│   ├── evaluation.json        # Evaluation runner hooks and readiness path
│   ├── requirements.txt       # Python dependencies
│   └── README.md              # Backend setup documentation
├── warehouse-ui/              # React 18 + TypeScript + Vite Frontend
│   ├── src/
│   │   ├── components/        # Floor grid, modals, shuttle, auditor, user admin
│   │   ├── context/           # AuthContext (session, login, token management)
│   │   ├── api.ts             # Typed REST API client
│   │   └── index.css          # Minimalist dark architecture styling (Sirnik.co)
│   ├── tests/                 # Playwright E2E verification suite (warehouse.spec.ts)
│   ├── playwright.config.ts   # Playwright configuration (Chromium, JSON reporter)
│   ├── README.md              # Frontend primary documentation
│   ├── DESIGN.md              # Architecture, workflows, trade-offs, and decisions
│   └── AI_USAGE.md            # AI usage disclosure & human verification report
├── run_project.bat            # One-click Windows application launcher
├── start_servers.py           # Cross-platform multi-process server runner
└── README.md                  # Root project overview and guide
```

---

## 📄 Primary Documentation Links
- [Architectural Design Document (`DESIGN.md`)](warehouse-ui/DESIGN.md)
- [AI Assistance Disclosure Report (`AI_USAGE.md`)](warehouse-ui/AI_USAGE.md)
- [Frontend README](warehouse-ui/README.md)
- [Backend Setup README](warehouse-api/README.md)
