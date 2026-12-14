from pathlib import Path
from sqlalchemy import create_engine, inspect, text
from sqlalchemy.orm import sessionmaker
import bcrypt
from .campusflow_models import Account, Announcement, CampusBase, CollaborationMessage, DecisionLog, LoginActivity, Meeting, Milestone, Project, ProjectMember, SharedNote, User, VersionSnapshot
from sqlalchemy import select

ROOT = Path(__file__).resolve().parents[2]
DB_PATH = ROOT / "database" / "campusflow.db"
DB_PATH.parent.mkdir(parents=True, exist_ok=True)
engine = create_engine(f"sqlite:///{DB_PATH.as_posix()}", connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(bind=engine, autocommit=False, autoflush=False)

def init_db():
    CampusBase.metadata.create_all(bind=engine)
    _ensure_account_columns()
    _ensure_project_and_task_columns()
    db = SessionLocal()
    try:
        if not db.scalar(select(Account).where(Account.email == "faculty@campusflow.local")):
            faculty = User(name="Dr. Meera Sharma", initials="MS", role="Faculty", allocation=0, color="#ed8b45")
            db.add(faculty)
            db.flush()
            db.add(Account(email="faculty@campusflow.local", password_hash=bcrypt.hashpw(b"Faculty123!", bcrypt.gensalt()).decode(), role="faculty", user_id=faculty.id))
            db.commit()
        if not db.scalar(select(Account).where(Account.email == "pending@campusflow.local")):
            pending_user = User(name="New Project Contributor", initials="NP", role="Student", allocation=0, color="#e0a52b")
            db.add(pending_user)
            db.flush()
            db.add(Account(email="pending@campusflow.local", password_hash=bcrypt.hashpw(b"Pending123!", bcrypt.gensalt()).decode(), role="student", user_id=pending_user.id, is_approved=False))
            db.commit()
        admin = db.scalar(select(Account).where(Account.email == "admin@campusflow.local"))
        if admin and not db.scalar(select(CollaborationMessage)):
            db.add(CollaborationMessage(project_id=1, account_id=admin.id, body="Welcome to the shared project room. Use this space for decisions, updates and meeting follow-ups."))
            db.add(Announcement(project_id=1, account_id=admin.id, title="MVP review week", body="Please update task status before the next faculty review and attach the latest demo evidence."))
            db.add(SharedNote(project_id=1, account_id=admin.id, title="Demo checklist", body="Confirm authentication flow, faculty feedback form, risk register and final presentation screenshots."))
            db.add(Meeting(project_id=1, account_id=admin.id, title="Weekly sprint review", scheduled_for="Dec 09, 2026 · 4:00 PM", attendees="Project team, Faculty reviewer"))
            db.add(DecisionLog(project_id=1, account_id=admin.id, title="Use JWT for workspace sessions", outcome="Adopt JWT authentication for the local production prototype.", rationale="It keeps the frontend/backend boundary clear and supports role-based permissions."))
            db.add(VersionSnapshot(project_id=1, account_id=admin.id, label="v0.8 · Faculty portal", summary="Added faculty review queue, evaluation scores and team progress comparison."))
            db.commit()
        first_project = db.scalar(select(Project).order_by(Project.id))
        if first_project:
            if not first_project.faculty_id:
                faculty_acc = db.scalar(select(Account).where(Account.role == "faculty"))
                if faculty_acc:
                    first_project.faculty_id = faculty_acc.id
                    db.commit()
            if not db.scalar(select(Milestone).where(Milestone.project_id == first_project.id)):
                db.add_all([
                    Milestone(project_id=first_project.id, name="Discovery & Scope", status="Completed", due_date="Dec 04"),
                    Milestone(project_id=first_project.id, name="Build MVP", status="In progress", due_date="Dec 10"),
                    Milestone(project_id=first_project.id, name="Final Demo & Handover", status="Upcoming", due_date="Dec 13"),
                ])
                db.commit()
            if not db.scalar(select(ProjectMember).where(ProjectMember.project_id == first_project.id)):
                team_users = db.scalars(select(User).where(User.role != "Faculty")).all()
                for member in team_users:
                    db.add(ProjectMember(project_id=first_project.id, user_id=member.id, role_in_project=member.role))
                db.commit()
    finally:
        db.close()

def _ensure_account_columns():
    """Apply the small additive migration needed by existing SQLite installations."""
    existing = {column["name"] for column in inspect(engine).get_columns("accounts")}
    additions = {
        "is_approved": "BOOLEAN DEFAULT 1",
        "password_reset_token_hash": "VARCHAR(128)",
        "password_reset_expires_at": "DATETIME",
        "last_login_at": "DATETIME",
    }
    with engine.begin() as connection:
        for name, definition in additions.items():
            if name not in existing:
                connection.execute(text(f"ALTER TABLE accounts ADD COLUMN {name} {definition}"))

def _ensure_project_and_task_columns():
    """Apply additive column migrations on projects and tasks tables."""
    inspector = inspect(engine)
    project_cols = {col["name"] for col in inspector.get_columns("projects")}
    task_cols = {col["name"] for col in inspector.get_columns("tasks")}
    with engine.begin() as connection:
        if "description" not in project_cols:
            connection.execute(text("ALTER TABLE projects ADD COLUMN description TEXT DEFAULT ''"))
        if "faculty_id" not in project_cols:
            connection.execute(text("ALTER TABLE projects ADD COLUMN faculty_id INTEGER"))
        if "project_id" not in task_cols:
            connection.execute(text("ALTER TABLE tasks ADD COLUMN project_id INTEGER"))

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
