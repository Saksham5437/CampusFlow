# CampusFlow Architecture

CampusFlow is organized into three separated layers inside `D:\CampusFlow`:

```text
frontend/   React 18 + Vite presentation layer (http://127.0.0.1:5174)
    ↓ HTTP/JSON + JWT Bearer Auth
backend/    FastAPI REST API, validation, RBAC, and business logic (http://127.0.0.1:8001)
    ↓ SQLAlchemy ORM
database/   SQLite database (campusflow.db), uploads/, backups/, schema & migrations
```

## Folder Structure

```text
D:\CampusFlow
├── frontend/
│   ├── src/
│   │   ├── pages/          # LandingPage, TaskBoard, Operations, ProjectDetail,
│   │   │                   # AcademicToolkit, Analytics, Collaboration,
│   │   │                   # FacultyPortal, AdminPanel, CalendarPage, ReportsPage
│   │   ├── services/       # campusflowApi.js (authenticated fetch & blob downloads)
│   │   ├── App.jsx         # Auth routing, Workspace shell, Overview, Team, Risks
│   │   └── ProfessionalFinishing.css
├── backend/
│   ├── app/
│   │   ├── routers/        # auth_campusflow.py, campusflow.py
│   │   ├── auth.py         # JWT creation/verification, bcrypt hashing, RBAC guards
│   │   ├── campusflow_db.py      # SQLite engine, additive migrations, seed data
│   │   ├── campusflow_models.py  # SQLAlchemy ORM models
│   │   ├── campusflow_schemas.py # Pydantic request/response schemas
│   │   └── main.py         # FastAPI app + CORS middleware
│   └── tests/              # test_campusflow_api.py
├── database/
│   ├── campusflow.db       # SQLite database
│   ├── uploads/            # Validated task file attachments
│   └── backups/            # Admin-triggered SQLite backups
├── ARCHITECTURE.md
├── DEPLOYMENT.md
├── docker-compose.yml
└── render.yaml
```

## Key Capabilities

- **Authentication & RBAC**: JWT-based login, registration (`student`/`faculty`), password reset request & confirmation, session expiry handling, and role-based route protection (`admin`, `faculty`, `student`).
- **Project & Task Management**: Full CRUD for projects, milestones, tasks, subtasks, dependencies, comments, file attachments (extension & size validated), and drag-and-drop Kanban board.
- **Faculty Portal**: Assigned project health, team progress comparison, milestone & task approvals/rejections, written feedback, evaluation marks (0–100), risk visibility, and activity history.
- **Academic Toolkit**: College-format report generator, editable chapters, PPT outline, synopsis, weekly progress, viva prep, UML/DFD support, and contribution breakdown.
- **Analytics & Reports**: Live burndown, task status distribution, schedule variance, workload balancing, risk indicators, printable summary view, and authenticated CSV exports.
- **Collaboration & Admin**: Project-scoped team chat, announcements, shared notes, meetings, decision log, version snapshots, notifications, user approval/activation, role management, login activity, audit logs, and SQLite backups.

## Known Limitations

- Local development uses SQLite (`database/campusflow.db`) and local disk storage (`database/uploads/`); production deployments should use managed PostgreSQL and object storage.
- Password reset returns a `demo_token` only when `APP_ENV=development`; production requires configuring SMTP delivery.
