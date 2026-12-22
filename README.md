# Vessel Market Performance Analysis System

A full-stack maritime analytics web application built with **React.js**, **Django (Python)**, **Django REST Framework (DRF)**, and **PostgreSQL**.

No SQLite, Firebase, Supabase, Flask, Next.js, or Node.js backend technologies are used.

---

## Features & Role-Based Access

### Office Admin (`OFFICE_ADMIN`)
- Add, edit, and delete daily vessel performance records (`date`, `vessel`, `region`, `hire_rate`, `market_rate`, `hs_code`).
- Add, edit, and delete **Vessels** and **Regions** from the dedicated **Vessels & Regions** page.
- View individual and aggregated vessel performance dashboards with filters and date range slider.

### Office User (`OFFICE_USER`)
- Read-only dashboard access.
- Filter records by **vessel**, **region**, and **date range** (calendar inputs + dual-handle slider + presets).
- View individual and aggregated performance charts.
- **No data modification permissions** — enforced on both the Django backend (`403 Forbidden`) and the React UI.

### Interactive Dashboard Charts
- **Blue line (`#2563eb`)** for **Market Rate**.
- **Yellow line (`#eab308`)** for **Hire Rate**.
- **Dual-handle Date Range Slider** synced with date pickers and quick presets (`7D`, `14D`, `30D`, `All`).
- **Individual Performance Chart**: Displays **HS Code** in the hover tooltip alongside vessel, region, market rate, hire rate, and spread.
- **Aggregated Performance Chart**: Displays daily sums of hire rate and market rate **without HS codes** (omitted from both the API response and the tooltip).

---

## Folder Structure

```text
vessel-market-analysis/
├── backend/
│   ├── config/
│   │   ├── __init__.py
│   │   ├── asgi.py
│   │   ├── settings.py          # Direct PostgreSQL + DRF + CORS setup
│   │   ├── urls.py
│   │   └── wsgi.py
│   ├── performance/
│   │   ├── management/commands/
│   │   │   └── seed_data.py     # Sample users, regions, vessels & 150 records
│   │   ├── migrations/
│   │   │   └── 0001_initial.py
│   │   ├── admin.py
│   │   ├── apps.py
│   │   ├── exceptions.py        # Consistent JSON error handling
│   │   ├── models.py            # UserProfile, Region, Vessel, VesselPerformance
│   │   ├── permissions.py       # IsOfficeAdminOrReadOnly
│   │   ├── serializers.py       # Validation & nested display fields
│   │   ├── tests.py             # API, RBAC, validation & aggregation tests
│   │   ├── urls.py
│   │   └── views.py             # Auth, CRUD ViewSets, ORM Aggregations
│   ├── .env.example
│   ├── manage.py
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── api/client.js        # Axios client with Token interceptor
│   │   ├── components/
│   │   │   ├── AdminDataForm.jsx
│   │   │   ├── DateRangeSlider.jsx
│   │   │   ├── FilterBar.jsx
│   │   │   ├── Navbar.jsx
│   │   │   ├── PerformanceCharts.jsx
│   │   │   ├── RecordsTable.jsx
│   │   │   └── SummaryCards.jsx
│   │   ├── context/AuthContext.jsx
│   │   ├── pages/
│   │   │   ├── DashboardPage.jsx
│   │   │   ├── LoginPage.jsx
│   │   │   └── ManageEntitiesPage.jsx
│   │   ├── styles/main.css      # Clean responsive pure CSS
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── .gitignore
└── README.md
```

---

## Step-by-Step Windows Installation Instructions

### Prerequisites
- **Python 3.11+** (verified with Python 3.13)
- **PostgreSQL 14+** (verified with PostgreSQL 17 service running)
- **Node.js 18+** (used **only** by Vite to run/build the React frontend)

---

### Step 1: Create the PostgreSQL Database

Open **PowerShell** (or pgAdmin Query Tool) and create a database named `vessel_market_db`:

```powershell
& "C:\Program Files\PostgreSQL\17\bin\psql.exe" -U postgres -c "CREATE DATABASE vessel_market_db;"
```

Enter your PostgreSQL `postgres` password when prompted.

> **Tip:** You can also do this in **pgAdmin** by right-clicking **Databases → Create → Database... →** name it `vessel_market_db`.

---

### Step 2: Set Up the Django Backend

Open PowerShell and navigate to the `backend` folder:

```powershell
cd vessel-market-analysis\backend
```

1. **Create and activate a virtual environment** (skip creating if `.venv` already exists):
   ```powershell
   python -m venv .venv
   .\.venv\Scripts\Activate.ps1
   ```
   *(If PowerShell blocks script execution, run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` once.)*

2. **Install Python dependencies:**
   ```powershell
   pip install -r requirements.txt
   ```

3. **Create your `.env` file** from `.env.example`:
   ```powershell
   Copy-Item .env.example .env
   ```
   Open `backend\.env` and set your PostgreSQL password:
   ```env
   DB_NAME=vessel_market_db
   DB_USER=postgres
   DB_PASSWORD=your_actual_postgres_password
   DB_HOST=localhost
   DB_PORT=5432
   ```

4. **Apply database migrations to PostgreSQL:**
   ```powershell
   python manage.py migrate
   ```

5. **Load sample data (users, vessels, regions, and 30 days of records):**
   ```powershell
   python manage.py seed_data
   ```

6. **Run the Django API server:**
   ```powershell
   python manage.py runserver
   ```
   Backend runs at: `http://127.0.0.1:8000` (API root: `http://127.0.0.1:8000/api/`).

---

### Step 3: Set Up the React Frontend

Open a **second** PowerShell window:

```powershell
cd vessel-market-analysis\frontend
```

1. **Install frontend packages:**
   ```powershell
   npm install
   ```

2. *(Optional)* Copy `.env.example` to `.env` if your backend URL differs from `http://localhost:8000/api`:
   ```powershell
   Copy-Item .env.example .env
   ```

3. **Start the React dev server:**
   ```powershell
   npm run dev
   ```
   Frontend runs at: `http://localhost:5173`.

---

## Demo Login Credentials (Created by `seed_data`)

| Role | Username | Password | Permissions |
| --- | --- | --- | --- |
| **Office Admin** | `admin` | `Admin@1234` | Full CRUD on records, vessels & regions |
| **Office User** | `user` | `User@1234` | Read-only dashboard, filters & charts |

---

## REST API Endpoints

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/login/` | Public | Login & get DRF Token + user role |
| `POST` | `/api/auth/register/` | Public | Register a new read-only Office User |
| `POST` | `/api/auth/logout/` | Authenticated | Delete current user's auth token |
| `GET` | `/api/auth/me/` | Authenticated | Get logged-in user profile & role |
| `GET` | `/api/vessels/` | Authenticated | List all vessels |
| `POST / PUT / PATCH / DELETE` | `/api/vessels/` & `/<id>/` | Admin Only | Manage vessels |
| `GET` | `/api/regions/` | Authenticated | List all regions |
| `POST / PUT / PATCH / DELETE` | `/api/regions/` & `/<id>/` | Admin Only | Manage regions |
| `GET` | `/api/performance/` | Authenticated | List records (filters: `vessel`, `region`, `start_date`, `end_date`) |
| `POST / PUT / PATCH / DELETE` | `/api/performance/` & `/<id>/` | Admin Only | Manage daily performance records |
| `GET` | `/api/performance/aggregated/` | Authenticated | Daily `SUM(hire_rate)` and `SUM(market_rate)` (**no `hs_code`**) |
| `GET` | `/api/dashboard/summary/` | Authenticated | KPI averages, totals, spread & date bounds |

---

## Running Backend Tests

With PostgreSQL running and `backend\.env` configured (your PostgreSQL user needs permission to create a temporary test database):

```powershell
cd vessel-market-analysis\backend
.\.venv\Scripts\python.exe manage.py test
```

The test suite verifies:
- Unauthenticated access is blocked (`401`).
- Office User can read data (`200`) but cannot create/modify (`403`).
- Office Admin can create, edit, and delete performance records.
- Aggregated endpoint sums daily rates accurately and **excludes `hs_code`**.
- Validation rejects negative rates and invalid HS codes.

---

## Interview Quick-Notes (How to Explain This Project)

1. **Why `UniqueConstraint` on `(date, vessel, region)`?** Prevents duplicate daily entries for the same vessel in the same region directly at the PostgreSQL level, while the serializer returns a friendly `400` error message first.
2. **Why `on_delete=models.PROTECT` on ForeignKeys?** Prevents accidentally deleting a vessel or region that still has historical performance records; `exceptions.py` catches `ProtectedError` and returns a clean `409 Conflict` JSON error.
3. **How does `select_related('vessel', 'region')` help?** It performs a single SQL `JOIN` instead of N+1 queries when serializing `vessel_name` and `region_name`.
4. **How are daily sums calculated?** Using Django ORM aggregation:
   `queryset.values('date').annotate(total_hire_rate=Sum('hire_rate'), total_market_rate=Sum('market_rate'), record_count=Count('id')).order_by('date')`
   which compiles to a SQL `GROUP BY date` query inside PostgreSQL.
5. **How is Role-Based Access Control (RBAC) enforced?** `TokenAuthentication` identifies the user, `UserProfile.role` stores `OFFICE_ADMIN` vs `OFFICE_USER`, and `IsOfficeAdminOrReadOnly` allows `GET/HEAD/OPTIONS` for both roles while restricting write methods (`POST/PUT/PATCH/DELETE`) strictly to `OFFICE_ADMIN`.
