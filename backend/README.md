# CampusFlow backend

This folder owns the service layer for CampusFlow. It is intentionally separate from the React frontend.

Planned modules:

- `app/routers`: project, task, milestone, risk and team endpoints
- `app/services`: project-health calculation, notifications and reporting
- `app/models.py`: persistent entities
- `app/schemas.py`: request/response validation
- `app/security.py`: authentication and role checks

The first prototype runs with frontend demo data; this service boundary is ready for the next integration phase.
