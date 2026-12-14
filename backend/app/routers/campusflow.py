from datetime import datetime, timezone
from pathlib import Path
import re
import sqlite3
from uuid import uuid4
import csv
import io
from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File
from fastapi.responses import FileResponse, StreamingResponse
from sqlalchemy import or_, select
from sqlalchemy.orm import Session
from ..campusflow_models import Activity, Account, Announcement, Approval, AuditLog, CollaborationMessage, Comment, DecisionLog, Evaluation, FileAsset, LoginActivity, Meeting, Milestone, Notification, Project, ProjectMember, Risk, SharedNote, Subtask, Task, TaskDependency, User, VersionSnapshot
from ..campusflow_schemas import ActivityOut, AdminAccountUpdate, AdminPasswordReset, AnnouncementCreate, ApprovalCreate, ApprovalOut, ApprovalReview, CollaborationMessageCreate, CommentCreate, CommentOut, DecisionCreate, DependencyCreate, DependencyOut, EvaluationCreate, EvaluationOut, MeetingCreate, MilestoneCreate, MilestoneUpdate, NotificationOut, ProjectCreate, ProjectOut, ProjectUpdate, RiskOut, SharedNoteCreate, SubtaskCreate, SubtaskOut, TaskCreate, TaskOut, TaskUpdate, UserOut, VersionCreate
from ..campusflow_db import DB_PATH, get_db
from ..auth import get_current_account, hash_password, require_roles

router = APIRouter(prefix="/api/campusflow", tags=["CampusFlow"])
UPLOAD_DIR = Path(__file__).resolve().parents[3] / "database" / "uploads"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
ALLOWED_EXTENSIONS = {".pdf", ".doc", ".docx", ".txt", ".md", ".png", ".jpg", ".jpeg", ".csv", ".xlsx", ".pptx", ".zip"}
VALID_TASK_STATUSES = {"Todo", "In progress", "Review", "Done", "Completed"}
VALID_TASK_PRIORITIES = {"Low", "Normal", "High", "Urgent"}
VALID_PROJECT_STATUSES = {"On track", "Needs attention", "At risk", "Completed"}

def _now():
    return datetime.now(timezone.utc).replace(tzinfo=None)

def audit(db, account, action, entity, entity_id, detail=""):
    db.add(AuditLog(account_id=account.id, action=action, entity=entity, entity_id=str(entity_id), detail=detail))

def _account_name(account: Account | None, db: Session) -> str:
    if not account:
        return "Project team"
    user = db.get(User, account.user_id) if account.user_id else None
    return user.name if user else account.email

def _parse_date(value: str | None):
    if not value:
        return None
    try:
        return datetime.strptime(value, "%Y-%m-%d").date()
    except ValueError as exc:
        raise HTTPException(status_code=422, detail="Target date must be in YYYY-MM-DD format") from exc

def _notify_account(db: Session, account_id: int | None, title: str, body: str):
    if account_id:
        db.add(Notification(account_id=account_id, title=title[:160], body=body))

@router.get("/tasks", response_model=list[TaskOut])
def list_tasks(
    search: str | None = None,
    priority: str | None = None,
    status: str | None = None,
    limit: int = Query(default=200, ge=1, le=500),
    offset: int = Query(default=0, ge=0),
    account=Depends(get_current_account),
    db: Session = Depends(get_db),
):
    query = select(Task).order_by(Task.created_at.desc())
    if priority and priority != "All":
        query = query.where(Task.priority == priority)
    if status and status != "All":
        query = query.where(Task.status == status)
    if search:
        term = f"%{search.strip()}%"
        query = query.where(or_(Task.title.ilike(term), Task.owner.ilike(term)))
    return db.scalars(query.offset(offset).limit(limit)).all()

@router.post("/tasks", response_model=TaskOut, status_code=201)
def create_task(payload: TaskCreate, account=Depends(get_current_account), db: Session = Depends(get_db)):
    title = payload.title.strip()
    if not title:
        raise HTTPException(status_code=422, detail="Task title is required")
    if payload.status not in VALID_TASK_STATUSES:
        raise HTTPException(status_code=422, detail="Invalid task status")
    if payload.priority not in VALID_TASK_PRIORITIES:
        raise HTTPException(status_code=422, detail="Invalid task priority")
    data = payload.model_dump()
    data["title"] = title
    data["owner"] = (payload.owner.strip() or "AK")[:4]
    task = Task(**data)
    db.add(task)
    db.flush()
    db.add(Activity(actor=task.owner, message=f"created task '{task.title}'", time_label="Just now"))
    audit(db, account, "create", "task", task.id, task.title)
    db.commit()
    db.refresh(task)
    return task

@router.patch("/tasks/{task_id}", response_model=TaskOut)
def update_task(task_id: int, payload: TaskUpdate, account=Depends(get_current_account), db: Session = Depends(get_db)):
    task = db.get(Task, task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    changes = payload.model_dump(exclude_unset=True)
    if "title" in changes:
        changes["title"] = (changes["title"] or "").strip()
        if not changes["title"]:
            raise HTTPException(status_code=422, detail="Task title cannot be empty")
    if "status" in changes and changes["status"] not in VALID_TASK_STATUSES:
        raise HTTPException(status_code=422, detail="Invalid task status")
    if "priority" in changes and changes["priority"] not in VALID_TASK_PRIORITIES:
        raise HTTPException(status_code=422, detail="Invalid task priority")
    if "owner" in changes and changes["owner"] is not None:
        changes["owner"] = (changes["owner"].strip() or "AK")[:4]
    old_status = task.status
    for key, value in changes.items():
        setattr(task, key, value)
    if "status" in changes and changes["status"] != old_status:
        db.add(Activity(actor=task.owner, message=f"moved '{task.title}' to {task.status}", time_label="Just now"))
    audit(db, account, "update", "task", task_id, task.title)
    db.commit()
    db.refresh(task)
    return task

@router.delete("/tasks/{task_id}", status_code=204)
def delete_task(task_id: int, account=Depends(get_current_account), db: Session = Depends(get_db)):
    task = db.get(Task, task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    for sub in db.scalars(select(Subtask).where(Subtask.task_id == task_id)).all():
        db.delete(sub)
    for dep in db.scalars(select(TaskDependency).where(or_(TaskDependency.task_id == task_id, TaskDependency.depends_on_task_id == task_id))).all():
        db.delete(dep)
    for com in db.scalars(select(Comment).where(Comment.task_id == task_id)).all():
        db.delete(com)
    for app_item in db.scalars(select(Approval).where(Approval.task_id == task_id)).all():
        db.delete(app_item)
    for file_item in db.scalars(select(FileAsset).where(FileAsset.task_id == task_id)).all():
        db.delete(file_item)
    audit(db, account, "delete", "task", task_id, task.title)
    db.delete(task)
    db.commit()

@router.get("/projects", response_model=list[ProjectOut])
def list_projects(account=Depends(get_current_account), db: Session = Depends(get_db)):
    return db.scalars(select(Project).order_by(Project.id)).all()

@router.get("/faculty-options")
def list_faculty_options(account=Depends(get_current_account), db: Session = Depends(get_db)):
    faculty_accounts = db.scalars(select(Account).where(Account.role == "faculty", Account.is_active.is_(True))).all()
    return [{"id": acc.id, "email": acc.email, "name": _account_name(acc, db)} for acc in faculty_accounts]

@router.post("/projects", response_model=ProjectOut, status_code=201)
def create_project(payload: ProjectCreate, account=Depends(require_roles("admin", "faculty", "student")), db: Session = Depends(get_db)):
    name = payload.name.strip()
    if not name:
        raise HTTPException(status_code=422, detail="Project name is required")
    if payload.status not in VALID_PROJECT_STATUSES:
        raise HTTPException(status_code=422, detail="Invalid project status")
    project = Project(
        name=name,
        description=payload.description.strip(),
        status=payload.status,
        faculty_id=payload.faculty_id,
    )
    if payload.target_date:
        project.target_date = _parse_date(payload.target_date)
    db.add(project)
    db.flush()
    if payload.member_ids:
        for uid in payload.member_ids:
            user = db.get(User, uid)
            if user:
                db.add(ProjectMember(project_id=project.id, user_id=user.id, role_in_project=user.role))
    db.add(Milestone(project_id=project.id, name="Discovery & Scope", status="In progress", due_date="Sprint 1"))
    db.add(Milestone(project_id=project.id, name="Final Demo", status="Upcoming", due_date=project.target_date.strftime("%b %d") if project.target_date else "TBD"))
    db.add(Activity(actor=_account_name(account, db)[:2].upper(), message=f"created project '{project.name}'", time_label="Just now"))
    audit(db, account, "create", "project", project.id, project.name)
    db.commit()
    db.refresh(project)
    return project

@router.patch("/projects/{project_id}", response_model=ProjectOut)
def update_project(project_id: int, payload: ProjectUpdate, account=Depends(require_roles("admin", "faculty", "student")), db: Session = Depends(get_db)):
    project = db.get(Project, project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    changes = payload.model_dump(exclude_unset=True)
    if "name" in changes:
        changes["name"] = (changes["name"] or "").strip()
        if not changes["name"]:
            raise HTTPException(status_code=422, detail="Project name cannot be empty")
        project.name = changes["name"]
    if "description" in changes and changes["description"] is not None:
        project.description = changes["description"].strip()
    if "status" in changes and changes["status"] is not None:
        if changes["status"] not in VALID_PROJECT_STATUSES:
            raise HTTPException(status_code=422, detail="Invalid project status")
        project.status = changes["status"]
    if "target_date" in changes:
        project.target_date = _parse_date(changes["target_date"]) if changes["target_date"] else None
    if "faculty_id" in changes:
        project.faculty_id = changes["faculty_id"]
    if "member_ids" in changes and changes["member_ids"] is not None:
        for existing_member in db.scalars(select(ProjectMember).where(ProjectMember.project_id == project_id)).all():
            db.delete(existing_member)
        for uid in changes["member_ids"]:
            user = db.get(User, uid)
            if user:
                db.add(ProjectMember(project_id=project_id, user_id=user.id, role_in_project=user.role))
    audit(db, account, "update", "project", project_id, project.name)
    db.commit()
    db.refresh(project)
    return project

@router.delete("/projects/{project_id}", status_code=204)
def delete_project(project_id: int, account=Depends(require_roles("admin", "faculty")), db: Session = Depends(get_db)):
    project = db.get(Project, project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    for model in (Milestone, ProjectMember, CollaborationMessage, Announcement, SharedNote, Meeting, DecisionLog, VersionSnapshot):
        for row in db.scalars(select(model).where(model.project_id == project_id)).all():
            db.delete(row)
    for task in db.scalars(select(Task).where(Task.project_id == project_id)).all():
        task.project_id = None
    audit(db, account, "delete", "project", project_id, project.name)
    db.delete(project)
    db.commit()

@router.get("/projects/{project_id}/detail")
def project_detail(project_id: int, account=Depends(get_current_account), db: Session = Depends(get_db)):
    project = db.get(Project, project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    project_tasks = db.scalars(select(Task).where(Task.project_id == project_id).order_by(Task.created_at.desc())).all()
    if not project_tasks and project_id == 1:
        project_tasks = db.scalars(select(Task).order_by(Task.created_at.desc())).all()
    milestones = db.scalars(select(Milestone).where(Milestone.project_id == project_id).order_by(Milestone.id)).all()
    member_links = db.scalars(select(ProjectMember).where(ProjectMember.project_id == project_id)).all()
    if member_links:
        member_ids = [m.user_id for m in member_links]
        team = db.scalars(select(User).where(User.id.in_(member_ids)).order_by(User.id)).all()
    else:
        team = db.scalars(select(User).where(User.role != "Faculty").order_by(User.id)).all()
    faculty_acc = db.get(Account, project.faculty_id) if project.faculty_id else None
    approvals = db.scalars(select(Approval).order_by(Approval.created_at.desc())).all()
    files = db.scalars(select(FileAsset).order_by(FileAsset.created_at.desc())).all()
    comments = db.scalars(select(Comment).order_by(Comment.created_at.desc()).limit(10)).all()
    activity = db.scalars(select(Activity).order_by(Activity.created_at.desc()).limit(10)).all()
    total = len(project_tasks)
    done = sum(1 for t in project_tasks if t.status in {"Done", "Completed"})
    return {
        "project": {
            "id": project.id,
            "name": project.name,
            "description": project.description or "",
            "status": project.status,
            "health_score": project.health_score,
            "target_date": project.target_date.isoformat() if project.target_date else None,
            "faculty_id": project.faculty_id,
            "faculty_name": _account_name(faculty_acc, db) if faculty_acc else "Unassigned",
        },
        "milestones": [{"id": m.id, "name": m.name, "status": m.status, "date": m.due_date, "feedback": m.feedback} for m in milestones],
        "tasks": [{"id": t.id, "title": t.title, "owner": t.owner, "due": t.due, "status": t.status, "priority": t.priority} for t in project_tasks],
        "task_summary": {"total": total, "completed": done, "in_progress": sum(1 for t in project_tasks if t.status == "In progress"), "todo": sum(1 for t in project_tasks if t.status == "Todo")},
        "team": [{"id": u.id, "initials": u.initials, "name": u.name, "role": u.role, "allocation": u.allocation, "color": u.color} for u in team],
        "documents": [{"id": f.id, "name": f.original_name, "size_bytes": f.size_bytes, "content_type": f.content_type} for f in files],
        "comments": [{"id": c.id, "task_id": c.task_id, "body": c.body, "created_at": c.created_at.isoformat()} for c in comments],
        "activity": [{"actor": a.actor, "message": a.message, "time_label": a.time_label} for a in activity],
        "faculty_feedback": [{"id": a.id, "task_id": a.task_id, "status": a.status, "feedback": a.feedback} for a in approvals],
    }

@router.post("/projects/{project_id}/milestones", status_code=201)
def create_milestone(project_id: int, payload: MilestoneCreate, account=Depends(require_roles("admin", "faculty", "student")), db: Session = Depends(get_db)):
    if not db.get(Project, project_id):
        raise HTTPException(status_code=404, detail="Project not found")
    name = payload.name.strip()
    if not name:
        raise HTTPException(status_code=422, detail="Milestone name is required")
    milestone = Milestone(project_id=project_id, name=name, status=payload.status, due_date=payload.due_date.strip() or "TBD", feedback=payload.feedback.strip())
    db.add(milestone)
    db.flush()
    audit(db, account, "create", "milestone", milestone.id, milestone.name)
    db.commit()
    db.refresh(milestone)
    return {"id": milestone.id, "project_id": milestone.project_id, "name": milestone.name, "status": milestone.status, "date": milestone.due_date, "feedback": milestone.feedback}

@router.patch("/milestones/{milestone_id}")
def update_milestone(milestone_id: int, payload: MilestoneUpdate, account=Depends(require_roles("admin", "faculty")), db: Session = Depends(get_db)):
    milestone = db.get(Milestone, milestone_id)
    if not milestone:
        raise HTTPException(status_code=404, detail="Milestone not found")
    changes = payload.model_dump(exclude_unset=True)
    if "status" in changes and changes["status"] not in {"Completed", "Approved", "Rejected", "In progress", "Upcoming"}:
        raise HTTPException(status_code=422, detail="Invalid milestone status")
    for key, value in changes.items():
        if value is not None:
            setattr(milestone, key, value.strip() if isinstance(value, str) else value)
    db.add(Activity(actor=_account_name(account, db)[:2].upper(), message=f"updated milestone '{milestone.name}' to {milestone.status}", time_label="Just now"))
    audit(db, account, "review", "milestone", milestone_id, f"{milestone.status}: {milestone.feedback}")
    db.commit()
    db.refresh(milestone)
    return {"id": milestone.id, "project_id": milestone.project_id, "name": milestone.name, "status": milestone.status, "date": milestone.due_date, "feedback": milestone.feedback}

@router.post("/tasks/{task_id}/comments", response_model=CommentOut, status_code=201)
def add_comment(task_id: int, payload: CommentCreate, account=Depends(get_current_account), db: Session = Depends(get_db)):
    if not db.get(Task, task_id):
        raise HTTPException(status_code=404, detail="Task not found")
    comment = Comment(task_id=task_id, author_id=account.user_id, body=payload.body.strip())
    db.add(comment)
    audit(db, account, "create", "comment", task_id, payload.body[:80])
    db.commit()
    db.refresh(comment)
    return {"id": comment.id, "task_id": comment.task_id, "body": comment.body, "created_at": comment.created_at.isoformat()}

@router.get("/tasks/{task_id}/comments", response_model=list[CommentOut])
def list_comments(task_id: int, account=Depends(get_current_account), db: Session = Depends(get_db)):
    comments = db.scalars(select(Comment).where(Comment.task_id == task_id).order_by(Comment.created_at)).all()
    return [{"id": c.id, "task_id": c.task_id, "body": c.body, "created_at": c.created_at.isoformat()} for c in comments]

@router.get("/tasks/{task_id}/subtasks", response_model=list[SubtaskOut])
def list_subtasks(task_id: int, account=Depends(get_current_account), db: Session = Depends(get_db)):
    return db.scalars(select(Subtask).where(Subtask.task_id == task_id).order_by(Subtask.id)).all()

@router.post("/tasks/{task_id}/subtasks", response_model=SubtaskOut, status_code=201)
def add_subtask(task_id: int, payload: SubtaskCreate, account=Depends(get_current_account), db: Session = Depends(get_db)):
    if not db.get(Task, task_id):
        raise HTTPException(status_code=404, detail="Task not found")
    subtask = Subtask(task_id=task_id, title=payload.title.strip(), completed=payload.completed)
    db.add(subtask)
    audit(db, account, "create", "subtask", task_id, subtask.title)
    db.commit()
    db.refresh(subtask)
    return subtask

@router.patch("/subtasks/{subtask_id}", response_model=SubtaskOut)
def update_subtask(subtask_id: int, payload: SubtaskCreate, account=Depends(get_current_account), db: Session = Depends(get_db)):
    subtask = db.get(Subtask, subtask_id)
    if not subtask:
        raise HTTPException(status_code=404, detail="Subtask not found")
    subtask.title, subtask.completed = payload.title.strip(), payload.completed
    audit(db, account, "update", "subtask", subtask_id, subtask.title)
    db.commit()
    db.refresh(subtask)
    return subtask

@router.delete("/subtasks/{subtask_id}", status_code=204)
def delete_subtask(subtask_id: int, account=Depends(get_current_account), db: Session = Depends(get_db)):
    subtask = db.get(Subtask, subtask_id)
    if not subtask:
        raise HTTPException(status_code=404, detail="Subtask not found")
    audit(db, account, "delete", "subtask", subtask_id, subtask.title)
    db.delete(subtask)
    db.commit()

@router.get("/tasks/{task_id}/dependencies", response_model=list[DependencyOut])
def list_dependencies(task_id: int, account=Depends(get_current_account), db: Session = Depends(get_db)):
    return db.scalars(select(TaskDependency).where(TaskDependency.task_id == task_id).order_by(TaskDependency.id)).all()

@router.post("/tasks/{task_id}/dependencies", response_model=DependencyOut, status_code=201)
def add_dependency(task_id: int, payload: DependencyCreate, account=Depends(get_current_account), db: Session = Depends(get_db)):
    if not db.get(Task, task_id) or not db.get(Task, payload.depends_on_task_id):
        raise HTTPException(status_code=404, detail="Task not found")
    if task_id == payload.depends_on_task_id:
        raise HTTPException(status_code=422, detail="A task cannot depend on itself")
    dependency = TaskDependency(task_id=task_id, depends_on_task_id=payload.depends_on_task_id)
    db.add(dependency)
    audit(db, account, "create", "dependency", task_id, str(payload.depends_on_task_id))
    db.commit()
    db.refresh(dependency)
    return dependency

@router.delete("/dependencies/{dependency_id}", status_code=204)
def delete_dependency(dependency_id: int, account=Depends(get_current_account), db: Session = Depends(get_db)):
    dep = db.get(TaskDependency, dependency_id)
    if not dep:
        raise HTTPException(status_code=404, detail="Dependency not found")
    audit(db, account, "delete", "dependency", dependency_id, str(dep.depends_on_task_id))
    db.delete(dep)
    db.commit()

@router.get("/tasks/{task_id}/files")
def list_files(task_id: int, account=Depends(get_current_account), db: Session = Depends(get_db)):
    files = db.scalars(select(FileAsset).where(FileAsset.task_id == task_id).order_by(FileAsset.created_at.desc())).all()
    return [{"id": f.id, "name": f.original_name, "size_bytes": f.size_bytes, "content_type": f.content_type} for f in files]

@router.get("/notifications", response_model=list[NotificationOut])
def list_notifications(account=Depends(get_current_account), db: Session = Depends(get_db)):
    return db.scalars(select(Notification).where(Notification.account_id == account.id).order_by(Notification.created_at.desc())).all()

@router.patch("/notifications/{notification_id}/read", response_model=NotificationOut)
def mark_notification_read(notification_id: int, account=Depends(get_current_account), db: Session = Depends(get_db)):
    notification = db.get(Notification, notification_id)
    if not notification or notification.account_id != account.id:
        raise HTTPException(status_code=404, detail="Notification not found")
    notification.is_read = True
    db.commit()
    db.refresh(notification)
    return notification

@router.patch("/notifications/read-all")
def mark_all_notifications_read(account=Depends(get_current_account), db: Session = Depends(get_db)):
    items = db.scalars(select(Notification).where(Notification.account_id == account.id, Notification.is_read.is_(False))).all()
    for item in items:
        item.is_read = True
    db.commit()
    return {"updated": len(items)}

@router.post("/tasks/{task_id}/files", status_code=201)
async def upload_file(task_id: int, file: UploadFile = File(...), account=Depends(get_current_account), db: Session = Depends(get_db)):
    if not db.get(Task, task_id):
        raise HTTPException(status_code=404, detail="Task not found")
    raw_name = Path(file.filename or "upload").name
    ext = Path(raw_name).suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(status_code=422, detail=f"Unsupported file type '{ext or 'unknown'}'. Allowed: {', '.join(sorted(ALLOWED_EXTENSIONS))}")
    safe_name = re.sub(r"[^a-zA-Z0-9._-]", "_", raw_name) or "upload"
    contents = await file.read()
    if len(contents) > 10 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="File must be smaller than 10 MB")
    stored_name = f"{uuid4().hex}_{safe_name}"
    (UPLOAD_DIR / stored_name).write_bytes(contents)
    asset = FileAsset(task_id=task_id, uploaded_by=account.id, original_name=safe_name, stored_name=stored_name, content_type=file.content_type or "application/octet-stream", size_bytes=len(contents))
    db.add(asset)
    audit(db, account, "upload", "file", task_id, asset.original_name)
    db.commit()
    db.refresh(asset)
    return {"id": asset.id, "name": asset.original_name, "size_bytes": asset.size_bytes, "content_type": asset.content_type}

@router.get("/files/{file_id}/download")
def download_file(file_id: int, account=Depends(get_current_account), db: Session = Depends(get_db)):
    asset = db.get(FileAsset, file_id)
    if not asset:
        raise HTTPException(status_code=404, detail="File not found")
    file_path = UPLOAD_DIR / asset.stored_name
    if not file_path.exists():
        raise HTTPException(status_code=404, detail="Stored file is missing")
    return FileResponse(path=file_path, filename=asset.original_name, media_type=asset.content_type)

@router.post("/approvals", response_model=ApprovalOut, status_code=201)
def request_approval(payload: ApprovalCreate, account=Depends(get_current_account), db: Session = Depends(get_db)):
    task = db.get(Task, payload.task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    approval = Approval(task_id=payload.task_id, requested_by=account.id)
    db.add(approval)
    for faculty_acc in db.scalars(select(Account).where(Account.role.in_(["faculty", "admin"]), Account.is_active.is_(True))).all():
        _notify_account(db, faculty_acc.id, "Faculty review requested", f"Task '{task.title}' was submitted for approval.")
    audit(db, account, "create", "approval", payload.task_id, "Faculty review requested")
    db.commit()
    db.refresh(approval)
    return approval

@router.get("/approvals", response_model=list[ApprovalOut])
def list_approvals(account=Depends(get_current_account), db: Session = Depends(get_db)):
    return db.scalars(select(Approval).order_by(Approval.created_at.desc())).all()

@router.patch("/approvals/{approval_id}", response_model=ApprovalOut)
def review_approval(approval_id: int, payload: ApprovalReview, account=Depends(require_roles("admin", "faculty")), db: Session = Depends(get_db)):
    approval = db.get(Approval, approval_id)
    if not approval:
        raise HTTPException(status_code=404, detail="Approval not found")
    if payload.status not in {"Approved", "Changes requested", "Rejected"}:
        raise HTTPException(status_code=422, detail="Invalid approval status")
    if payload.score is not None and not 0 <= payload.score <= 100:
        raise HTTPException(status_code=422, detail="Score must be between 0 and 100")
    approval.status, approval.feedback, approval.reviewed_by, approval.reviewed_at = payload.status, payload.feedback, account.id, _now()
    if payload.score is not None:
        task = db.get(Task, approval.task_id) if approval.task_id else None
        evaluation = Evaluation(project_id=task.project_id if task and task.project_id else 1, task_id=approval.task_id, approval_id=approval.id, evaluator_id=account.id, score=payload.score, feedback=payload.feedback)
        db.add(evaluation)
    _notify_account(db, approval.requested_by, f"Approval {payload.status.lower()}", payload.feedback or f"Task #{approval.task_id} marked {payload.status}.")
    audit(db, account, "review", "approval", approval_id, payload.status)
    db.commit()
    db.refresh(approval)
    return approval

@router.get("/faculty/overview")
def faculty_overview(account=Depends(require_roles("admin", "faculty")), db: Session = Depends(get_db)):
    all_projects = db.scalars(select(Project).order_by(Project.id)).all()
    if account.role == "faculty":
        assigned = [p for p in all_projects if p.faculty_id == account.id or p.faculty_id is None]
        projects = assigned if assigned else all_projects
    else:
        projects = all_projects
    tasks = db.scalars(select(Task).order_by(Task.created_at.desc())).all()
    approvals = db.scalars(select(Approval).order_by(Approval.created_at.desc())).all()
    evaluations = db.scalars(select(Evaluation).order_by(Evaluation.created_at.desc())).all()
    milestones = db.scalars(select(Milestone).order_by(Milestone.id)).all()
    risks = db.scalars(select(Risk).order_by(Risk.id)).all()
    activity = db.scalars(select(Activity).order_by(Activity.created_at.desc()).limit(10)).all()
    team = db.scalars(select(User).where(User.role != "Faculty").order_by(User.id)).all()
    team_progress = []
    for member in team:
        owned = [task for task in tasks if task.owner == member.initials]
        done = len([task for task in owned if task.status in {"Done", "Completed"}])
        team_progress.append({"initials": member.initials, "name": member.name, "role": member.role, "total_tasks": len(owned), "completed_tasks": done, "progress": round(done / len(owned) * 100) if owned else 0, "allocation": member.allocation, "color": member.color})
    return {
        "faculty": {"name": _account_name(account, db), "role": account.role},
        "projects": [{"id": project.id, "name": project.name, "description": project.description or "", "status": project.status, "health_score": project.health_score, "target_date": project.target_date.isoformat() if project.target_date else None, "task_count": len(tasks)} for project in projects],
        "milestones": [{"id": m.id, "project_id": m.project_id, "name": m.name, "status": m.status, "date": m.due_date, "feedback": m.feedback} for m in milestones],
        "approvals": [{"id": item.id, "task_id": item.task_id, "status": item.status, "feedback": item.feedback, "created_at": item.created_at.isoformat()} for item in approvals],
        "evaluations": [{"id": item.id, "project_id": item.project_id, "task_id": item.task_id, "score": item.score, "feedback": item.feedback, "created_at": item.created_at.isoformat()} for item in evaluations],
        "team_progress": team_progress,
        "risks": [{"title": r.title, "owner": r.owner, "impact": r.impact, "probability": r.probability, "response": r.response, "color": r.color} for r in risks],
        "activity": [{"actor": a.actor, "message": a.message, "time_label": a.time_label} for a in activity],
    }

@router.post("/faculty/evaluations", response_model=EvaluationOut, status_code=201)
def create_evaluation(payload: EvaluationCreate, account=Depends(require_roles("admin", "faculty")), db: Session = Depends(get_db)):
    if not 0 <= payload.score <= 100:
        raise HTTPException(status_code=422, detail="Score must be between 0 and 100")
    evaluation = Evaluation(**payload.model_dump(), evaluator_id=account.id)
    db.add(evaluation)
    audit(db, account, "create", "evaluation", payload.task_id or payload.project_id or "workspace", f"Score {payload.score}")
    db.commit()
    db.refresh(evaluation)
    return evaluation

@router.get("/audit-logs")
def list_audit_logs(action: str | None = None, entity: str | None = None, account_id: int | None = None, account=Depends(require_roles("admin", "faculty")), db: Session = Depends(get_db)):
    query = select(AuditLog).order_by(AuditLog.created_at.desc()).limit(250)
    if action:
        query = query.where(AuditLog.action == action)
    if entity:
        query = query.where(AuditLog.entity == entity)
    if account_id:
        query = query.where(AuditLog.account_id == account_id)
    return [_audit_payload(item) for item in db.scalars(query).all()]

@router.get("/admin/overview")
def admin_overview(account=Depends(require_roles("admin")), db: Session = Depends(get_db)):
    accounts = db.scalars(select(Account).order_by(Account.created_at.desc())).all()
    activities = db.scalars(select(LoginActivity).order_by(LoginActivity.created_at.desc()).limit(100)).all()
    logs = db.scalars(select(AuditLog).order_by(AuditLog.created_at.desc()).limit(100)).all()
    return {
        "metrics": {
            "users": len(accounts),
            "pending_approvals": sum(1 for item in accounts if not item.is_approved),
            "active_users": sum(1 for item in accounts if item.is_active),
            "failed_logins_24h": sum(1 for item in activities if not item.successful),
        },
        "users": [_account_payload(item, db) for item in accounts],
        "login_activity": [_login_payload(item) for item in activities],
        "audit_logs": [_audit_payload(item) for item in logs],
    }

@router.get("/admin/users")
def admin_users(account=Depends(require_roles("admin")), db: Session = Depends(get_db)):
    return [_account_payload(item, db) for item in db.scalars(select(Account).order_by(Account.created_at.desc())).all()]

@router.patch("/admin/users/{account_id}")
def admin_update_user(account_id: int, payload: AdminAccountUpdate, account=Depends(require_roles("admin")), db: Session = Depends(get_db)):
    target = db.get(Account, account_id)
    if not target:
        raise HTTPException(status_code=404, detail="Account not found")
    if target.id == account.id and payload.is_active is False:
        raise HTTPException(status_code=400, detail="You cannot deactivate your own admin account")
    changes = payload.model_dump(exclude_none=True)
    if "role" in changes and changes["role"] not in {"admin", "faculty", "student"}:
        raise HTTPException(status_code=422, detail="Role must be admin, faculty or student")
    for key, value in changes.items():
        setattr(target, key, value)
    audit(db, account, "update", "account", target.id, ", ".join(f"{key}={value}" for key, value in changes.items()))
    db.commit(); db.refresh(target)
    return _account_payload(target, db)

@router.post("/admin/users/{account_id}/reset-password")
def admin_reset_password(account_id: int, payload: AdminPasswordReset, account=Depends(require_roles("admin")), db: Session = Depends(get_db)):
    target = db.get(Account, account_id)
    if not target:
        raise HTTPException(status_code=404, detail="Account not found")
    if len(payload.password) < 8:
        raise HTTPException(status_code=422, detail="Password must contain at least 8 characters")
    target.password_hash = hash_password(payload.password)
    target.password_reset_token_hash = None
    target.password_reset_expires_at = None
    audit(db, account, "reset_password", "account", target.id, target.email)
    db.commit()
    return {"message": f"Password reset for {target.email}"}

@router.get("/admin/login-activity")
def admin_login_activity(successful: bool | None = None, account=Depends(require_roles("admin")), db: Session = Depends(get_db)):
    query = select(LoginActivity).order_by(LoginActivity.created_at.desc()).limit(250)
    if successful is not None:
        query = query.where(LoginActivity.successful.is_(successful))
    return [_login_payload(item) for item in db.scalars(query).all()]

@router.get("/admin/audit-logs")
def admin_audit_logs(action: str | None = None, entity: str | None = None, account=Depends(require_roles("admin")), db: Session = Depends(get_db)):
    query = select(AuditLog).order_by(AuditLog.created_at.desc()).limit(250)
    if action:
        query = query.where(AuditLog.action == action)
    if entity:
        query = query.where(AuditLog.entity == entity)
    return [_audit_payload(item) for item in db.scalars(query).all()]

@router.post("/admin/backups")
def create_database_backup(account=Depends(require_roles("admin")), db: Session = Depends(get_db)):
    backup_dir = DB_PATH.parent / "backups"
    backup_dir.mkdir(parents=True, exist_ok=True)
    filename = f"campusflow-{datetime.utcnow().strftime('%Y%m%d-%H%M%S')}.db"
    destination = backup_dir / filename
    source = sqlite3.connect(DB_PATH)
    target = sqlite3.connect(destination)
    try:
        source.backup(target)
    finally:
        target.close(); source.close()
    audit(db, account, "backup", "database", filename, "SQLite database backup created")
    db.commit()
    return {"filename": filename, "path": str(destination), "created_at": datetime.utcnow().isoformat()}

def _account_payload(item: Account, db: Session):
    user = db.get(User, item.user_id) if item.user_id else None
    return {"id": item.id, "email": item.email, "name": user.name if user else item.email, "role": item.role, "is_active": item.is_active, "is_approved": item.is_approved, "created_at": item.created_at.isoformat(), "last_login_at": item.last_login_at.isoformat() if item.last_login_at else None}

def _login_payload(item: LoginActivity):
    return {"id": item.id, "email": item.email, "successful": item.successful, "ip_address": item.ip_address, "user_agent": item.user_agent or "Unknown browser", "created_at": item.created_at.isoformat()}

def _audit_payload(item: AuditLog):
    return {"id": item.id, "action": item.action, "entity": item.entity, "entity_id": item.entity_id, "detail": item.detail, "account_id": item.account_id, "created_at": item.created_at.isoformat()}

def collaboration_author(account, db):
    user = db.get(User, account.user_id) if account.user_id else None
    return user.name if user else account.email

def _ensure_project_access(project_id: int, account: Account, db: Session):
    project = db.get(Project, project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    if account.role in {"admin", "faculty"}:
        return project
    members = db.scalars(select(ProjectMember).where(ProjectMember.project_id == project_id)).all()
    if members and account.user_id and not any(m.user_id == account.user_id for m in members):
        # Allow default workspace project 1 for demo/newly registered students if no explicit restriction, otherwise enforce
        if project_id != 1:
            raise HTTPException(status_code=403, detail="You are not a member of this project")
    return project

@router.get("/projects/{project_id}/collaboration")
def collaboration_overview(project_id: int, account=Depends(get_current_account), db: Session = Depends(get_db)):
    _ensure_project_access(project_id, account, db)
    messages = db.scalars(select(CollaborationMessage).where(CollaborationMessage.project_id == project_id).order_by(CollaborationMessage.created_at)).all()
    announcements = db.scalars(select(Announcement).where(Announcement.project_id == project_id).order_by(Announcement.created_at.desc())).all()
    notes = db.scalars(select(SharedNote).where(SharedNote.project_id == project_id).order_by(SharedNote.updated_at.desc())).all()
    meetings = db.scalars(select(Meeting).where(Meeting.project_id == project_id).order_by(Meeting.created_at.desc())).all()
    decisions = db.scalars(select(DecisionLog).where(DecisionLog.project_id == project_id).order_by(DecisionLog.created_at.desc())).all()
    versions = db.scalars(select(VersionSnapshot).where(VersionSnapshot.project_id == project_id).order_by(VersionSnapshot.created_at.desc())).all()
    accounts_map = {a.id: _account_name(a, db) for a in db.scalars(select(Account)).all()}
    return {
        "messages": [{"id": item.id, "body": item.body, "author": accounts_map.get(item.account_id, "Project team"), "created_at": item.created_at.isoformat()} for item in messages],
        "announcements": [{"id": item.id, "title": item.title, "body": item.body, "created_at": item.created_at.isoformat()} for item in announcements],
        "notes": [{"id": item.id, "title": item.title, "body": item.body, "updated_at": item.updated_at.isoformat()} for item in notes],
        "meetings": [{"id": item.id, "title": item.title, "scheduled_for": item.scheduled_for, "attendees": item.attendees} for item in meetings],
        "decisions": [{"id": item.id, "title": item.title, "outcome": item.outcome, "rationale": item.rationale, "created_at": item.created_at.isoformat()} for item in decisions],
        "versions": [{"id": item.id, "label": item.label, "summary": item.summary, "created_at": item.created_at.isoformat()} for item in versions],
        "current_user": collaboration_author(account, db),
    }

@router.post("/projects/{project_id}/collaboration/messages", status_code=201)
def create_collaboration_message(project_id: int, payload: CollaborationMessageCreate, account=Depends(get_current_account), db: Session = Depends(get_db)):
    _ensure_project_access(project_id, account, db)
    message = CollaborationMessage(project_id=project_id, account_id=account.id, body=payload.body.strip())
    db.add(message); audit(db, account, "create", "collaboration_message", project_id, payload.body[:80]); db.commit(); db.refresh(message)
    return {"id": message.id, "body": message.body, "author": collaboration_author(account, db), "created_at": message.created_at.isoformat()}

@router.post("/projects/{project_id}/collaboration/announcements", status_code=201)
def create_announcement(project_id: int, payload: AnnouncementCreate, account=Depends(get_current_account), db: Session = Depends(get_db)):
    _ensure_project_access(project_id, account, db)
    item = Announcement(project_id=project_id, account_id=account.id, title=payload.title.strip(), body=payload.body.strip()); db.add(item); audit(db, account, "create", "announcement", project_id, item.title); db.commit(); db.refresh(item); return {"id": item.id, "title": item.title, "body": item.body, "created_at": item.created_at.isoformat()}

@router.post("/projects/{project_id}/collaboration/notes", status_code=201)
def create_note(project_id: int, payload: SharedNoteCreate, account=Depends(get_current_account), db: Session = Depends(get_db)):
    _ensure_project_access(project_id, account, db)
    item = SharedNote(project_id=project_id, account_id=account.id, title=payload.title.strip(), body=payload.body.strip()); db.add(item); audit(db, account, "create", "shared_note", project_id, item.title); db.commit(); db.refresh(item); return {"id": item.id, "title": item.title, "body": item.body, "updated_at": item.updated_at.isoformat()}

@router.post("/projects/{project_id}/collaboration/meetings", status_code=201)
def create_meeting(project_id: int, payload: MeetingCreate, account=Depends(get_current_account), db: Session = Depends(get_db)):
    _ensure_project_access(project_id, account, db)
    item = Meeting(project_id=project_id, account_id=account.id, title=payload.title.strip(), scheduled_for=payload.scheduled_for.strip(), attendees=payload.attendees.strip()); db.add(item); audit(db, account, "create", "meeting", project_id, item.title); db.commit(); db.refresh(item); return {"id": item.id, "title": item.title, "scheduled_for": item.scheduled_for, "attendees": item.attendees}

@router.post("/projects/{project_id}/collaboration/decisions", status_code=201)
def create_decision(project_id: int, payload: DecisionCreate, account=Depends(get_current_account), db: Session = Depends(get_db)):
    _ensure_project_access(project_id, account, db)
    item = DecisionLog(project_id=project_id, account_id=account.id, title=payload.title.strip(), outcome=payload.outcome.strip(), rationale=payload.rationale.strip()); db.add(item); audit(db, account, "create", "decision", project_id, item.title); db.commit(); db.refresh(item); return {"id": item.id, "title": item.title, "outcome": item.outcome, "rationale": item.rationale, "created_at": item.created_at.isoformat()}

@router.post("/projects/{project_id}/collaboration/versions", status_code=201)
def create_version(project_id: int, payload: VersionCreate, account=Depends(get_current_account), db: Session = Depends(get_db)):
    _ensure_project_access(project_id, account, db)
    item = VersionSnapshot(project_id=project_id, account_id=account.id, label=payload.label.strip(), summary=payload.summary.strip()); db.add(item); audit(db, account, "create", "version_snapshot", project_id, item.label); db.commit(); db.refresh(item); return {"id": item.id, "label": item.label, "summary": item.summary, "created_at": item.created_at.isoformat()}

@router.get("/reports/tasks.csv")
def export_task_report(account=Depends(get_current_account), db: Session = Depends(get_db)):
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["id", "title", "owner", "due", "status", "priority"])
    for task in db.scalars(select(Task).order_by(Task.id)).all():
        writer.writerow([task.id, task.title, task.owner, task.due, task.status, task.priority])
    return StreamingResponse(iter([output.getvalue()]), media_type="text/csv", headers={"Content-Disposition": "attachment; filename=campusflow-tasks-report.csv"})

@router.get("/reports/projects.csv")
def export_project_report(account=Depends(get_current_account), db: Session = Depends(get_db)):
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["id", "name", "status", "health_score", "target_date", "description"])
    for p in db.scalars(select(Project).order_by(Project.id)).all():
        writer.writerow([p.id, p.name, p.status, p.health_score, p.target_date.isoformat() if p.target_date else "", p.description or ""])
    return StreamingResponse(iter([output.getvalue()]), media_type="text/csv", headers={"Content-Disposition": "attachment; filename=campusflow-project-summary.csv"})

@router.get("/reports/weekly-progress.csv")
def export_weekly_progress_report(account=Depends(get_current_account), db: Session = Depends(get_db)):
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["member_initials", "member_name", "role", "total_tasks", "completed_tasks", "completion_pct", "allocation_pct"])
    tasks = db.scalars(select(Task)).all()
    for u in db.scalars(select(User).where(User.role != "Faculty").order_by(User.id)).all():
        owned = [t for t in tasks if t.owner == u.initials]
        done = sum(1 for t in owned if t.status in {"Done", "Completed"})
        pct = round(done / len(owned) * 100) if owned else 0
        writer.writerow([u.initials, u.name, u.role, len(owned), done, pct, u.allocation])
    return StreamingResponse(iter([output.getvalue()]), media_type="text/csv", headers={"Content-Disposition": "attachment; filename=campusflow-weekly-progress.csv"})

@router.get("/reports/faculty-evaluations.csv")
def export_faculty_evaluation_report(account=Depends(get_current_account), db: Session = Depends(get_db)):
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["evaluation_id", "project_id", "task_id", "score", "feedback", "created_at"])
    for ev in db.scalars(select(Evaluation).order_by(Evaluation.created_at.desc())).all():
        writer.writerow([ev.id, ev.project_id or "", ev.task_id or "", ev.score, ev.feedback, ev.created_at.isoformat()])
    return StreamingResponse(iter([output.getvalue()]), media_type="text/csv", headers={"Content-Disposition": "attachment; filename=campusflow-faculty-evaluations.csv"})

@router.get("/reports/summary")
def reports_summary(account=Depends(get_current_account), db: Session = Depends(get_db)):
    projects = db.scalars(select(Project).order_by(Project.id)).all()
    tasks = db.scalars(select(Task).order_by(Task.created_at.desc())).all()
    risks = db.scalars(select(Risk).order_by(Risk.id)).all()
    evaluations = db.scalars(select(Evaluation).order_by(Evaluation.created_at.desc())).all()
    milestones = db.scalars(select(Milestone).order_by(Milestone.id)).all()
    team = db.scalars(select(User).where(User.role != "Faculty").order_by(User.id)).all()
    weekly = []
    for u in team:
        owned = [t for t in tasks if t.owner == u.initials]
        done = sum(1 for t in owned if t.status in {"Done", "Completed"})
        weekly.append({"initials": u.initials, "name": u.name, "role": u.role, "total_tasks": len(owned), "completed_tasks": done, "completion_pct": round(done / len(owned) * 100) if owned else 0})
    return {
        "generated_at": _now().isoformat(),
        "projects": [{"id": p.id, "name": p.name, "status": p.status, "health_score": p.health_score, "target_date": p.target_date.isoformat() if p.target_date else None} for p in projects],
        "tasks": [{"id": t.id, "title": t.title, "owner": t.owner, "due": t.due, "status": t.status, "priority": t.priority} for t in tasks],
        "weekly_progress": weekly,
        "milestones": [{"id": m.id, "name": m.name, "status": m.status, "due_date": m.due_date} for m in milestones],
        "risks": [{"title": r.title, "owner": r.owner, "impact": r.impact, "response": r.response} for r in risks],
        "evaluations": [{"id": e.id, "task_id": e.task_id, "score": e.score, "feedback": e.feedback, "created_at": e.created_at.isoformat()} for e in evaluations],
    }

@router.get("/team", response_model=list[UserOut])
def list_team(account=Depends(get_current_account), db: Session = Depends(get_db)):
    return db.scalars(select(User).order_by(User.id)).all()

@router.get("/risks", response_model=list[RiskOut])
def list_risks(account=Depends(get_current_account), db: Session = Depends(get_db)):
    return db.scalars(select(Risk).order_by(Risk.id)).all()

@router.get("/activity", response_model=list[ActivityOut])
def list_activity(account=Depends(get_current_account), db: Session = Depends(get_db)):
    return db.scalars(select(Activity).order_by(Activity.created_at.desc()).limit(8)).all()

@router.get("/summary")
def summary(account=Depends(get_current_account), db: Session = Depends(get_db)):
    project = db.scalar(select(Project).order_by(Project.id))
    tasks = db.scalars(select(Task)).all()
    risks = db.scalars(select(Risk)).all()
    approvals = db.scalars(select(Approval)).all()
    total_tasks = len(tasks)
    completed_tasks = sum(1 for task in tasks if task.status.lower() in {"done", "completed"})
    open_risks = sum(1 for risk in risks if risk.response.lower() not in {"accepted", "closed", "resolved"})
    overdue_tasks = sum(1 for task in tasks if _is_overdue(task.due) and task.status.lower() not in {"done", "completed"})
    completion_score = round((completed_tasks / total_tasks) * 100) if total_tasks else 0
    schedule_score = max(0, 100 - overdue_tasks * 15)
    quality_score = max(0, 100 - open_risks * 10 - sum(1 for item in approvals if item.status.lower() == "rejected") * 10)
    health = round(completion_score * 0.45 + schedule_score * 0.35 + quality_score * 0.20)
    target_date = project.target_date if project else None
    days_to_milestone = max(0, (target_date - datetime.utcnow().date()).days) if target_date else None
    status = "At risk" if health < 50 else "Needs attention" if health < 75 else "On track"
    status_counts = {}
    for task in tasks:
        status_counts[task.status] = status_counts.get(task.status, 0) + 1
    return {
        "project": project.name if project else "CampusFlow",
        "health": health,
        "status": status,
        "total_tasks": total_tasks,
        "completed_tasks": completed_tasks,
        "open_risks": open_risks,
        "total_risks": len(risks),
        "overdue_tasks": overdue_tasks,
        "days_to_milestone": days_to_milestone,
        "target_date": target_date.isoformat() if target_date else None,
        "scope_score": completion_score,
        "schedule_score": schedule_score,
        "quality_score": quality_score,
        "status_counts": status_counts,
    }

def _is_overdue(value: str) -> bool:
    today = datetime.utcnow().date()
    normalized = value.strip().lower()
    if normalized == "today":
        return False
    if normalized == "tomorrow":
        return False
    try:
        due = datetime.strptime(f"{value} {today.year}", "%b %d %Y").date()
        return due < today
    except ValueError:
        return False
