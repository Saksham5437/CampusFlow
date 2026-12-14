# CampusFlow Setup, Testing, and Deployment Guide

## Local Development Setup

### 1. Environment Variables
Configure `.env` in `D:\CampusFlow`:

- `JWT_SECRET` (or `SMARTHIRE_SECRET_KEY`): Secret key for signing JWT tokens (use a strong random 32+ char string in production).
- `APP_ENV`: `development` or `production`.
- `FRONTEND_URL`: `http://127.0.0.1:5174`
- `CORS_ORIGINS`: `http://localhost:5173,http://127.0.0.1:5173,http://localhost:5174,http://127.0.0.1:5174`
- `VITE_API_ORIGIN`: `http://127.0.0.1:8001` (optional override for frontend).

### 2. Database Setup
The SQLite database (`database/campusflow.db`) is automatically initialized with required tables, additive migrations, and demo accounts when the backend starts via `init_db()` in `backend/app/campusflow_db.py`.

### 3. Backend Setup (Port 8001)
```powershell
cd D:\CampusFlow\backend
pip install -r requirements.txt
python -m uvicorn app.main:app --host 127.0.0.1 --port 8001
```

### 4. Frontend Setup (Port 5174)
```powershell
cd D:\CampusFlow\frontend
npm install
npm run dev -- --host 127.0.0.1 --port 5174
```

## Demo Accounts

- **Admin**: `admin@campusflow.local` / `CampusFlow123!`
- **Faculty**: `faculty@campusflow.local` / `Faculty123!`

## Testing Commands

### Backend Tests
```powershell
cd D:\CampusFlow\backend
python -m pytest -q
```

### Frontend Production Build
```powershell
cd D:\CampusFlow\frontend
npm run build
```

## Backup Process
- Administrators can trigger an online SQLite backup from **Security & admin -> Backups** (`POST /api/campusflow/admin/backups`).
- Backups are written to `database/backups/campusflow-YYYYMMDD-HHMMSS.db` using SQLite's native `backup()` API and recorded in `audit_logs`.

## Security Notes
- Passwords are hashed with `bcrypt`.
- All `/api/campusflow/*` routes require a valid JWT Bearer token; admin and faculty routes enforce role checks via `require_roles(...)`.
- File uploads are restricted to safe document/image/archive extensions, sanitized filenames, and a 10 MB maximum size.
- Self-registration is restricted to `student` and `faculty` roles.

## Deployment Steps
1. Run `docker compose up --build` for local container verification, or deploy via `render.yaml`.
2. Replace SQLite with managed PostgreSQL and configure object storage for `database/uploads` in production.
3. Set `APP_ENV=production`, a strong `JWT_SECRET`, and exact HTTPS origins in `CORS_ORIGINS`.
