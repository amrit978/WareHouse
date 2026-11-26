# Warehouse Management System — API Service

High-performance, transactional REST API for the 5×5 Warehouse Management System (WMS), built with **Django 5** and **Django REST Framework**.

Built for the **IIT Bombay Full-Stack Software Engineer Technical Assessment**.

---

## 📌 Overview

The API manages warehouse operations, state persistence, shuttle status, historical audit snapshots, and strict Role-Based Access Control (RBAC) across three roles:
- **Admin**: Full access including user administration, role assignment, pallet load/unload, and auditor analytics.
- **Auditor**: Read-only inspection of warehouse occupancy, pallet placement, shuttle status, and 7-day historical analytics.
- **Technician**: Pallet load and unload operations, warehouse map, pallet details, and shuttle telemetry.

---

## 🛠️ Tech Stack & Requirements

- **Runtime**: Python 3.10, 3.11, 3.12, 3.13, 3.14
- **Framework**: Django REST Framework (DRF)
- **Database**: SQLite (Local evaluation with `SQLITE_PATH` support) / PostgreSQL (production-ready)
- **Authentication**: Token-based authentication (`rest_framework.authtoken`) with session support
- **CORS**: `django-cors-headers`

---

## ⚙️ Environment Variables

| Variable | Default | Purpose |
|---|---|---|
| `SQLITE_PATH` | `db.sqlite3` | Custom SQLite database file path (honoured for evaluation runner) |
| `DJANGO_ALLOWED_HOSTS` | `127.0.0.1,localhost,testserver` | Comma-separated allowed hostnames |
| `CORS_ALLOWED_ORIGINS` | `*` (or `{ui_url}`) | Comma-separated allowed origin URLs |
| `EVAL_ADMIN_USERNAME` | `demo_admin` | Evaluator admin username for `seed_demo` |
| `EVAL_ADMIN_PASSWORD` | `AdminDemo@Pass2026!` | Evaluator admin password for `seed_demo` |
| `EVAL_AUDITOR_USERNAME` | `demo_auditor` | Evaluator auditor username for `seed_demo` |
| `EVAL_AUDITOR_PASSWORD` | `AuditorDemo@Pass2026!` | Evaluator auditor password for `seed_demo` |
| `EVAL_TECHNICIAN_USERNAME` | `demo_technician` | Evaluator technician username for `seed_demo` |
| `EVAL_TECHNICIAN_PASSWORD` | `TechnicianDemo@Pass2026!` | Evaluator technician password for `seed_demo` |

---

## 🚀 Quick Start & Local Execution

### 1. Create Virtual Environment and Install Dependencies
```bash
python -m venv .venv
# Windows:
.\.venv\Scripts\activate
# Linux/macOS:
source .venv/bin/activate

pip install -r requirements.txt
```

### 2. Apply Migrations
```bash
python manage.py migrate --noinput
```

### 3. Seed Demo Data & Evaluation Accounts
```bash
python manage.py seed_demo
```
This command is idempotent: repeating it creates or updates demo accounts without duplicating users or destroying warehouse state.

### 4. Run Development Server
```bash
python manage.py runserver 127.0.0.1:8000 --noreload
```

---

## 🧪 Running Automated Tests
```bash
python manage.py test core
```
Runs 13 test suites testing authentication, RBAC authorization boundaries, atomic warehouse transactions, and transfer point constraints.

---

## 📡 API Endpoints Summary

### Health & Readiness
- `GET /api/health/` — Unauthenticated health check returning `200 OK` (used by `ready_path`).

### Authentication
- `POST /api/auth/login/` — Authenticate with `{ username, password }`, returns Token and user profile.
- `GET /api/auth/me/` — Retrieve profile of the currently logged-in user.
- `POST /api/auth/logout/` — Invalidate user token.

### Warehouse Floor Operations
- `GET /api/warehouse/locations/` — 5×5 grid (25 slots A1–E5) with occupancy and pallet info.
- `GET /api/warehouse/locations/<code:str>/` — Detailed inspection of a specific location.
- `POST /api/warehouse/load/` — Load pallet (`Admin`, `Technician` only; `Auditor` rejected with `403`).
- `POST /api/warehouse/unload/` — Unload pallet (`Admin`, `Technician` only; `Auditor` rejected with `403`).
- `GET /api/warehouse/shuttle/` — Shuttle ID, status, and battery percentage (all roles).
- `GET /api/warehouse/dashboard/` — Current statistics, 7-day history, audit logs (`Admin`, `Auditor` only; `Technician` rejected with `403`).

### User Administration (`Admin` Only)
- `GET /api/users/` — List all system users.
- `POST /api/users/` — Create a new technician or auditor user.
- `PATCH /api/users/<id>/` — Modify user role or toggle active status.
- `POST /api/users/<id>/reset-password/` — Reset password for a user.
- `DELETE /api/users/<id>/` — Remove user access.
