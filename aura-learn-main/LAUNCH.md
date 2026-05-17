# How to run this project

## Prerequisites

- **Node.js** 18+ (Vite + React at the repo root).
- **Python** 3.11 or 3.12 recommended for the Django API under `classroom/backend`.
- **PowerShell** on Windows (optional: `npm run setup:backend`).

## Installation

### Frontend (repo root)

```powershell
cd <repo-root>
npm install
```

### Backend (`classroom/backend`)

**Automated (Windows):**

```powershell
cd <repo-root>
npm run setup:backend
```

**Manual:**

```powershell
cd classroom\backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python manage.py migrate
python manage.py ensure_dev_user
```

Django configuration is **hardcoded** in `classroom/backend/config/settings/` (`base.py`, `development.py`, `production.py`). No `.env` files are required.

## Environment variables

### Frontend (optional)

| Variable | Purpose |
|----------|---------|
| `VITE_API_URL` | Direct API origin **without** `/api`. Usually **unset** during `npm run dev` (Vite proxies `/api` and `/ws` to `127.0.0.1:8000`). |

See root `.env.example` for an optional template.

### Backend

None. Edit Python settings files to change hosts, database, CORS, email, etc.

**Password reset (temporary):** self-service reset endpoints (`/api/auth/password/reset/`) are turned off via `PASSWORD_RESET_ENABLED = False` in [`classroom/backend/config/settings/base.py`](classroom/backend/config/settings/base.py). Set it to `True` when you want to restore email reset flows.

- **Local dev:** `config/settings/development.py` (SQLite, in-memory Channels/Celery eager).
- **Docker stack:** `config/settings/production.py` (Postgres at host `db`, Redis at `redis`).
- **Shared defaults:** `config/settings/base.py`.

`manage.py`, `asgi.py`, `wsgi.py`, and `config/celery.py` default `DJANGO_SETTINGS_MODULE` to `config.settings.development`.

## Development

**Terminal 1 — Django (port 8000):**

```powershell
cd classroom\backend
.\.venv\Scripts\Activate.ps1
python manage.py runserver 0.0.0.0:8000
```

**Terminal 2 — Vite (port 8080, proxies `/api`):**

```powershell
cd <repo-root>
npm run dev
```

Open `http://localhost:8080`. After `ensure_dev_user`, sign in with the credentials printed by that command (see `apps/users/management/commands/ensure_dev_user.py`).

**API docs:** `http://127.0.0.1:8000/api/docs/`  
**Django admin:** `http://127.0.0.1:8000/admin/`

## Production build

**Frontend:**

```powershell
cd <repo-root>
npm run build
npm run preview
```

**Backend:** use `DJANGO_SETTINGS_MODULE=config.settings.production` (see `classroom/docker-compose.yml`) and adjust hardcoded values in `production.py` for real deployments (especially `SECRET_KEY` and database credentials).

## Tests

**Frontend:**

```powershell
cd <repo-root>
npm test
```

**Backend:**

```powershell
cd classroom\backend
.\.venv\Scripts\Activate.ps1
python -m pytest tests -q
```

## Common issues & fixes

- **`/api/api/...`:** do not set `VITE_API_URL` to a URL that ends with `/api`.
- **CORS:** edit `CORS_ALLOWED_ORIGINS` in `config/settings/development.py` or `base.py`.
- **Docker Compose:** `classroom/docker-compose.yml` sets `DJANGO_SETTINGS_MODULE=config.settings.production` inline (no `env_file`).
- **JWT refresh rotation:** the SPA stores a new refresh token when returned (`src/lib/api.ts`).
