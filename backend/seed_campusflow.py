from datetime import datetime
from app.campusflow_db import SessionLocal, init_db
from app.campusflow_models import Activity, Risk, Task, User
from app.campusflow_models import Account
from app.auth import hash_password

init_db()
db = SessionLocal()
if not db.query(Task).first():
    db.add_all([
        Task(title="Set up authentication flow", owner="AK", due="Today", status="In progress", tone="violet"),
        Task(title="Review project risk register", owner="RS", due="Tomorrow", status="Review", tone="amber", priority="High"),
        Task(title="Create faculty feedback form", owner="NM", due="Dec 10", tone="blue"),
        Task(title="Prepare sprint demo notes", owner="VP", due="Dec 11", tone="green"),
    ])
if not db.query(User).first():
    db.add_all([
        User(name="Aarav Kapoor", initials="AK", role="Product & Frontend", allocation=82, color="#6d5dfc"),
        User(name="Riya Shah", initials="RS", role="Backend & API", allocation=68, color="#ed8b45"),
        User(name="Nisha Mehta", initials="NM", role="UX & Documentation", allocation=54, color="#33a27f"),
        User(name="Vihaan Patel", initials="VP", role="QA & Analytics", allocation=44, color="#3e91e8"),
    ])
if not db.query(Account).first():
    lead = db.query(User).filter(User.initials == "AK").first()
    db.add(Account(email="admin@campusflow.local", password_hash=hash_password("CampusFlow123!"), role="admin", user_id=lead.id if lead else None))
if not db.query(Risk).first():
    db.add_all([
        Risk(title="Third-party API dependency", owner="Riya Shah", impact="High", probability="Medium", response="Mitigating", color="#ed8b45"),
        Risk(title="Late faculty feedback", owner="Aarav Kapoor", impact="Medium", probability="Medium", response="Monitoring", color="#e0a52b"),
        Risk(title="Scope creep in analytics", owner="Nisha Mehta", impact="Medium", probability="Low", response="Accepted", color="#33a27f"),
    ])
if not db.query(Activity).first():
    db.add_all([
        Activity(actor="RS", message="moved API integration to review", time_label="12 minutes ago"),
        Activity(actor="NM", message="added a note to UX research", time_label="48 minutes ago"),
        Activity(actor="VP", message="completed test plan v1", time_label="2 hours ago"),
        Activity(actor="Risk update", message="dependency delay is now medium", time_label="Yesterday"),
    ])
db.commit()
db.close()
print("CampusFlow database seeded")
