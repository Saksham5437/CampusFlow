from datetime import date, datetime
from pydantic import BaseModel, ConfigDict

class RegisterRequest(BaseModel):
    email: str
    password: str
    name: str
    role: str = "student"

class LoginRequest(BaseModel):
    email: str
    password: str

class AccountOut(BaseModel):
    id: int
    email: str
    role: str
    name: str | None = None
    model_config = ConfigDict(from_attributes=True)

class AuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    account: AccountOut

class TaskCreate(BaseModel):
    title: str
    owner: str = "AK"
    due: str = "Dec 12"
    status: str = "Todo"
    tone: str = "blue"
    priority: str = "Normal"
    project_id: int | None = None

class TaskUpdate(BaseModel):
    title: str | None = None
    owner: str | None = None
    due: str | None = None
    status: str | None = None
    tone: str | None = None
    priority: str | None = None
    project_id: int | None = None

class TaskOut(TaskCreate):
    id: int
    model_config = ConfigDict(from_attributes=True)

class SubtaskCreate(BaseModel):
    title: str
    completed: bool = False

class SubtaskOut(SubtaskCreate):
    id: int
    task_id: int
    model_config = ConfigDict(from_attributes=True)

class DependencyCreate(BaseModel):
    depends_on_task_id: int

class DependencyOut(DependencyCreate):
    id: int
    task_id: int
    model_config = ConfigDict(from_attributes=True)

class UserOut(BaseModel):
    id: int
    initials: str
    name: str
    role: str
    allocation: int
    color: str
    model_config = ConfigDict(from_attributes=True)

class RiskOut(BaseModel):
    title: str
    owner: str
    impact: str
    probability: str
    response: str
    color: str
    model_config = ConfigDict(from_attributes=True)

class ActivityOut(BaseModel):
    actor: str
    message: str
    time_label: str
    model_config = ConfigDict(from_attributes=True)

class ProjectCreate(BaseModel):
    name: str
    description: str = ""
    status: str = "On track"
    target_date: str | None = None
    faculty_id: int | None = None
    member_ids: list[int] | None = None

class ProjectUpdate(BaseModel):
    name: str | None = None
    description: str | None = None
    status: str | None = None
    target_date: str | None = None
    faculty_id: int | None = None
    member_ids: list[int] | None = None

class ProjectOut(BaseModel):
    id: int
    name: str
    description: str = ""
    status: str
    health_score: int
    target_date: date | None = None
    faculty_id: int | None = None
    model_config = ConfigDict(from_attributes=True)

class MilestoneCreate(BaseModel):
    name: str
    status: str = "Upcoming"
    due_date: str = "Dec 13"
    feedback: str = ""

class MilestoneUpdate(BaseModel):
    name: str | None = None
    status: str | None = None
    due_date: str | None = None
    feedback: str | None = None

class CommentCreate(BaseModel):
    body: str

class CommentOut(BaseModel):
    id: int
    task_id: int | None
    body: str
    created_at: datetime
    model_config = ConfigDict(from_attributes=True)

class NotificationOut(BaseModel):
    id: int
    title: str
    body: str
    is_read: bool
    created_at: datetime
    model_config = ConfigDict(from_attributes=True)

class ApprovalCreate(BaseModel):
    task_id: int

class ApprovalReview(BaseModel):
    status: str
    feedback: str = ""
    score: int | None = None

class ApprovalOut(BaseModel):
    id: int
    task_id: int | None
    status: str
    feedback: str
    model_config = ConfigDict(from_attributes=True)

class EvaluationCreate(BaseModel):
    project_id: int | None = None
    task_id: int | None = None
    score: int
    feedback: str = ""

class EvaluationOut(EvaluationCreate):
    id: int
    evaluator_id: int | None
    created_at: datetime
    model_config = ConfigDict(from_attributes=True)

class CollaborationMessageCreate(BaseModel):
    body: str

class AnnouncementCreate(BaseModel):
    title: str
    body: str

class SharedNoteCreate(BaseModel):
    title: str
    body: str

class MeetingCreate(BaseModel):
    title: str
    scheduled_for: str
    attendees: str = "Project team"

class DecisionCreate(BaseModel):
    title: str
    outcome: str
    rationale: str = ""

class VersionCreate(BaseModel):
    label: str
    summary: str

class AdminAccountUpdate(BaseModel):
    role: str | None = None
    is_active: bool | None = None
    is_approved: bool | None = None

class AdminPasswordReset(BaseModel):
    password: str
