from datetime import datetime, timedelta, timezone
import hashlib
import os
import secrets
from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy import select
from sqlalchemy.orm import Session
from ..auth import create_access_token, get_current_account, hash_password, record_login_activity, verify_password
from ..campusflow_db import get_db
from ..campusflow_models import Account, User
from ..campusflow_schemas import AccountOut, AuthResponse, LoginRequest, RegisterRequest

router = APIRouter(prefix="/api/auth", tags=["Authentication"])

@router.post("/register", response_model=AuthResponse, status_code=201)
def register(payload: RegisterRequest, db: Session = Depends(get_db)):
    email = payload.email.strip().lower()
    name = payload.name.strip()
    role = payload.role.strip().lower()
    if "@" not in email or "." not in email.split("@")[-1]:
        raise HTTPException(status_code=422, detail="Please enter a valid email address")
    if not name:
        raise HTTPException(status_code=422, detail="Name is required")
    if role not in {"student", "faculty"}:
        raise HTTPException(status_code=422, detail="Role must be student or faculty")
    if len(payload.password) < 8:
        raise HTTPException(status_code=422, detail="Password must contain at least 8 characters")
    if db.scalar(select(Account).where(Account.email == email)):
        raise HTTPException(status_code=409, detail="An account with this email already exists")
    initials = "".join(part[0] for part in name.split()[:2]).upper() or "CF"
    user = User(name=name, initials=initials[:4], role=role.title(), allocation=0, color="#6d5dfc")
    db.add(user)
    db.flush()
    account = Account(email=email, password_hash=hash_password(payload.password), role=role, user_id=user.id)
    db.add(account)
    db.commit()
    db.refresh(account)
    return AuthResponse(access_token=create_access_token(account), account=_account_out(account, db))

@router.post("/login", response_model=AuthResponse)
def login(payload: LoginRequest, request: Request, db: Session = Depends(get_db)):
    account = db.scalar(select(Account).where(Account.email == payload.email.strip().lower()))
    if not account or not verify_password(payload.password, account.password_hash):
        record_login_activity(db, payload.email.strip().lower(), account, False, request)
        db.commit()
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Email or password is incorrect")
    if not account.is_active:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="This account has been deactivated")
    if not account.is_approved:
        record_login_activity(db, account.email, account, False, request)
        db.commit()
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Your account is awaiting administrator approval")
    account.last_login_at = datetime.now(timezone.utc).replace(tzinfo=None)
    record_login_activity(db, account.email, account, True, request)
    db.commit()
    return AuthResponse(access_token=create_access_token(account), account=_account_out(account, db))

@router.post("/password-reset/request")
def request_password_reset(payload: LoginRequest, db: Session = Depends(get_db)):
    account = db.scalar(select(Account).where(Account.email == payload.email.strip().lower()))
    # The response is intentionally generic so the endpoint does not reveal registered emails.
    if account:
        raw_token = secrets.token_urlsafe(32)
        account.password_reset_token_hash = hashlib.sha256(raw_token.encode()).hexdigest()
        account.password_reset_expires_at = datetime.now(timezone.utc).replace(tzinfo=None) + timedelta(minutes=30)
        db.commit()
        if os.getenv("APP_ENV", "development") == "development":
            return {"message": "If the account exists, a reset link has been prepared.", "demo_token": raw_token}
        return {"message": "If the account exists, a reset link has been prepared."}
    return {"message": "If the account exists, a reset link has been prepared."}

@router.post("/password-reset/confirm")
def confirm_password_reset(payload: dict, db: Session = Depends(get_db)):
    email = str(payload.get("email", "")).strip().lower()
    token = str(payload.get("token", ""))
    password = str(payload.get("password", ""))
    account = db.scalar(select(Account).where(Account.email == email))
    token_hash = hashlib.sha256(token.encode()).hexdigest()
    now = datetime.now(timezone.utc).replace(tzinfo=None)
    if not account or not account.password_reset_token_hash or account.password_reset_token_hash != token_hash or not account.password_reset_expires_at or account.password_reset_expires_at < now:
        raise HTTPException(status_code=400, detail="The reset link is invalid or expired")
    if len(password) < 8:
        raise HTTPException(status_code=422, detail="Password must contain at least 8 characters")
    account.password_hash = hash_password(password)
    account.password_reset_token_hash = None
    account.password_reset_expires_at = None
    db.commit()
    return {"message": "Password updated successfully"}

@router.get("/me", response_model=AccountOut)
def me(account: Account = Depends(get_current_account), db: Session = Depends(get_db)):
    return _account_out(account, db)

def _account_out(account: Account, db: Session) -> AccountOut:
    user = db.get(User, account.user_id) if account.user_id else None
    return AccountOut(id=account.id, email=account.email, role=account.role, name=user.name if user else account.email)
