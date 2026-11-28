# AERO Warehouse Management System (WMS)

A full-stack, enterprise-grade warehouse management application built with a **React + TypeScript frontend** and a **Django REST Framework API**. Designed with a high-contrast, minimalist architectural aesthetic inspired by [Sirnik](https://www.sirnik.co), featuring an editorial landing experience, an interactive 5×5 warehouse floor grid, Transfer Point A1 transit management, role-based access control (RBAC), autonomous shuttle telemetry, and an auditor analytics dashboard with 7-day occupancy history.

---

## 🌐 Public Repository & Demonstration Links

| Repository / Deployment | URL |
|---|---|
| **Frontend UI Repository** | [https://github.com/amrit/warehouse-ui](https://github.com/amrit/warehouse-ui) |
| **Backend API Repository** | [https://github.com/amrit/warehouse-api](https://github.com/amrit/warehouse-api) |
| **Primary Documentation** | [DESIGN.md](DESIGN.md) &bull; [AI_USAGE.md](AI_USAGE.md) &bull; [Backend README](../warehouse-api/README.md) |
| **Hosted UI Application** | `https://warehouse-ui-iitb.vercel.app` (or configured free provider) |
| **Hosted API Service** | `https://warehouse-api-iitb.onrender.com` (or configured free provider) |
| **Browser Login URL** | `https://warehouse-ui-iitb.vercel.app/` |

---

## 👥 Demo User Accounts

| Role | Hosted / Local Username | Permissions | Local Setup Credentials |
|---|---|---|---|
| **Admin** | `demo_admin` | Full control: user administration, role assignment, load/unload pallets, view auditor analytics, view shuttle | Reads `EVAL_ADMIN_USERNAME`, `EVAL_ADMIN_PASSWORD` |
| **Auditor** | `demo_auditor` | Read-only inspection: warehouse map, pallet details, 7-day occupancy metrics, audit activity logs, shuttle status | Reads `EVAL_AUDITOR_USERNAME`, `EVAL_AUDITOR_PASSWORD` |
| **Technician** | `demo_technician` | Operational management: load pallets, unload pallets, inspect map, view shuttle status | Reads `EVAL_TECHNICIAN_USERNAME`, `EVAL_TECHNICIAN_PASSWORD` |

> [!NOTE]
> Disposable hosted passwords are submitted separately via the evaluation Google Form and are kept out of public repositories, commit histories, and documentation.

---

## 🏗️ Architecture & Key Features

- **5×5 Warehouse Floor Grid (25 locations)**:
  - Columns **A–E**, Rows **1–5**.
  - **Transfer Point A1**: Dedicated intake dock and departure transit station. Pallets enter via A1 for palletization and return to A1 upon unloading.
  - **24 Storage Locations (A2–E5)**: Each holds at most one pallet at any time.
  - Multi-attribute accessibility cues: Locations use distinct background and glowing border treatments (Green = Free, Red = Occupied, Cyan = Transfer Point A1) combined with explicit textual status badges (`FREE`, `OCCUPIED`, `TRANSFER POINT A1`) complying with WCAG 2.1 contrast and color-independence standards.
- **Stock Loading & Unloading**:
  - Loading: Technicians and Admins specify Pallet Number, Barcode, Product Name, Quantity, and Destination Slot. Submitting represents pallet arrival at A1 and automated shuttle transfer to the rack.
  - Unloading: Selected pallet returns to Transfer Point A1 and departs warehouse stock. Destination immediately becomes free.
  - Concurrency Safety: Atomic database transactions (`transaction.atomic`) with pessimistic row locking (`select_for_update`) ensure two users cannot allocate the same slot simultaneously.
- **5-Second Real-Time Synchronization**:
  - Continuous 3-second background polling keeps multiple user sessions synchronized within the required 5-second window under standard network conditions.
- **Autonomous Shuttle Status**:
  - Dedicated telemetry card displaying Shuttle ID (`SH-001`), live operational status (`IDLE`), battery percentage (with dynamic status colors), and last active position.
- **Auditor Dashboard**:
  - Live capacity statistics (Total: 24, Occupied, Free, Utilization Rate %).
  - Responsive 7-day dual-metric area/bar visualization displaying historical occupancy versus free capacity.
  - Searchable audit event ledger tracking all warehouse mutations.
- **User Administration**:
  - Admin-exclusive portal for creating technicians and auditors, resetting passwords, and deactivating accounts.

---

## 💻 Supported Runtimes & Prerequisites

- **Frontend**: Node.js `v18.x`, `v20.x`, `v22.x`, or `v25.x` (verified on Node `v25.9.0`), npm `v9+` / `v11+`
- **Backend**: Python `3.10`, `3.11`, `3.12`, `3.13`, or `3.14` (verified on Python `3.14.2`)
- **Database**: SQLite (local evaluation with `SQLITE_PATH` support) / PostgreSQL (production)
- **Browser Automation**: Playwright with Chromium

---

## ⚙️ Environment Variables

### Frontend (`warehouse-ui`)
| Variable | Default | Purpose |
|---|---|---|
| `UI_BASE_URL` / `BASE_URL` | `http://127.0.0.1:3000` | Target URL for Playwright E2E test execution |
| `API_BASE_URL` / `VITE_API_BASE_URL` | `http://127.0.0.1:8000` | Target URL of backend Django REST API |
| `HOST` | `127.0.0.1` | Vite development server binding address |
| `PORT` | `3000` | Vite development server listening port |
| `PLAYWRIGHT_JSON_OUTPUT_FILE` | `playwright-report.json` | Path for Playwright full JSON test output report |
| `EVAL_*_USERNAME` / `EVAL_*_PASSWORD` | Demo values | Evaluation demo credentials injected by test runner |

### Backend (`warehouse-api`)
| Variable | Default | Purpose |
|---|---|---|
| `SQLITE_PATH` | `db.sqlite3` | Evaluator-specified SQLite file path |
| `DJANGO_ALLOWED_HOSTS` | `127.0.0.1,localhost,testserver` | Allowed HTTP request hosts |
| `CORS_ALLOWED_ORIGINS` | `*` (or `{ui_url}`) | Allowed Cross-Origin Resource Sharing origins |
| `EVAL_*_USERNAME` / `EVAL_*_PASSWORD` | Demo defaults | Injected demo credentials parsed by `seed_demo` |

---

## 🚀 Local Installation & Execution

### 1. Setup Backend API
```bash
cd warehouse-api
python -m venv .venv

# Activate virtual environment
# Windows:
.\.venv\Scripts\activate
# Linux/macOS:
source .venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Run migrations
python manage.py migrate --noinput

# Populate reproducible demo accounts & sample warehouse records
python manage.py seed_demo

# Start API server
python manage.py runserver 127.0.0.1:8000 --noreload
```

### 2. Setup Frontend UI
```bash
cd warehouse-ui

# Install dependencies
npm install

# Start Vite dev server (honours HOST and PORT)
npm start
# Server available at http://127.0.0.1:3000
```

---

## 🧪 Playwright End-to-End Tests

The test suite in `tests/warehouse.spec.ts` exercises all roles, workflows, and boundary conditions against the live UI and API.

### Test Execution Command:
```bash
npm test
```
*(Runs noninteractive Playwright suite on Chromium and produces both console output and `playwright-report.json`).*

### Recorded Local Execution Results:
```text
Running 6 tests using 1 worker

  ok 1 [chromium] › 1. Authentication: Technician can sign in and view warehouse floor grid (3.0s)
  ok 2 [chromium] › 2. Stock Operations: Technician can load a new pallet into an empty location (3.9s)
  ok 3 [chromium] › 3. Stock Operations: Technician can unload a pallet and free the storage slot (2.9s)
  ok 4 [chromium] › 4. RBAC: Auditor has read-only access and cannot load pallets (1.7s)
  ok 5 [chromium] › 5. Auditor Dashboard: Auditor can inspect 7-day occupancy chart and statistics (1.7s)
  ok 6 [chromium] › 6. Shuttle Telemetry: All roles can inspect automated shuttle status (1.4s)

  6 passed (17.3s)
```

---

## ⚠️ Known Limitations & Assumptions

1. **Simulated Hardware Operations**: Physical Automated Guided Vehicle (AGV) hardware telemetry and movement physics are represented by persistent database records (`Shuttle` model) rather than live CAN bus / robotics controllers, in direct alignment with the assessment brief.
2. **Transient Transfer Point A1**: Pallets passing through Transfer Point A1 leave warehouse stock immediately upon unloading; no secondary tray-clearance step is required.
3. **Database Concurrency in SQLite**: SQLite uses database-level locks for writes. In production PostgreSQL deployments, row-level locking (`SELECT ... FOR UPDATE`) operates concurrently with high throughput across multiple worker nodes.
