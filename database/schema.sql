-- CampusFlow logical schema for the prototype
CREATE TABLE projects (id INTEGER PRIMARY KEY, name VARCHAR(120) NOT NULL, status VARCHAR(30), health_score INTEGER, target_date DATE);
CREATE TABLE users (id INTEGER PRIMARY KEY, name VARCHAR(120) NOT NULL, initials VARCHAR(4), role VARCHAR(80));
CREATE TABLE project_members (project_id INTEGER, user_id INTEGER, allocation INTEGER, PRIMARY KEY (project_id, user_id));
CREATE TABLE milestones (id INTEGER PRIMARY KEY, project_id INTEGER, name VARCHAR(120), due_date DATE, status VARCHAR(30));
CREATE TABLE tasks (id INTEGER PRIMARY KEY, project_id INTEGER, milestone_id INTEGER, title VARCHAR(180), owner_id INTEGER, due_date DATE, status VARCHAR(30), priority VARCHAR(20));
CREATE TABLE risks (id INTEGER PRIMARY KEY, project_id INTEGER, title VARCHAR(180), owner_id INTEGER, impact VARCHAR(20), probability VARCHAR(20), response_status VARCHAR(30));
CREATE TABLE activity_events (id INTEGER PRIMARY KEY, project_id INTEGER, actor_id INTEGER, message VARCHAR(255), created_at TIMESTAMP);
