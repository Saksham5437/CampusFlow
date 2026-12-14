import os
from datetime import datetime, timedelta, timezone
import bcrypt
import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import select
from sqlalchemy.orm import Session
from .campusflow_db import get_db
from .campusflow_models import Account, LoginActivity

JWT_SECRET = os.getenv("JWT_SECRET", "campusflow-local-development-secret-change-before-deploy-2026")
JWT_ALGORITHM = "HS256"
bearer = HTTPBearer(auto_error=False)

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()

def verify_password(password: str, password_hash: str) -> bool:
    return bcrypt.checkpw(password.encode(), password_hash.encode())

def create_access_token(account: Account) -> str:
    payload = {"sub": str(account.id), "role": account.role, "exp": datetime.now(timezone.utc) + timedelta(hours=8)}
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

def get_current_account(credentials: HTTPAuthorizationCredentials | None = Depends(bearer), db: Session = Depends(get_db)) -> Account:
    if not credentials:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Authentication required")
    try:
        payload = jwt.decode(credentials.credentials, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        account_id = int(payload["sub"])
    except (jwt.PyJWTError, KeyError, ValueError) as exc:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid or expired session") from exc
    account = db.scalar(select(Account).where(Account.id == account_id, Account.is_active.is_(True)))
    if not account:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Account is unavailable")
    if not account.is_approved:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Your account is awaiting administrator approval")
    return account

def record_login_activity(db: Session, email: str, account: Account | None, successful: bool, request=None):
    db.add(LoginActivity(
        account_id=account.id if account else None,
        email=email,
        successful=successful,
        ip_address=(request.client.host if request and request.client else "local"),
        user_agent=(request.headers.get("user-agent", "")[:255] if request else ""),
    ))

def require_roles(*roles: str):
    def dependency(account: Account = Depends(get_current_account)):
        if account.role not in roles:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Insufficient permissions")
        return account
    return dependency
