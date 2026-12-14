# CampusFlow database

The database layer stores the project-management entities independently from the UI and API.

Core entities:

- `users` and `project_members`
- `projects` and `milestones`
- `tasks` and `task_comments`
- `risks` and `activity_events`

The schema is documented in `schema.sql`. Seed data should mirror the CampusFlow demo project so screenshots and reports can be reproduced consistently.
