from uuid import uuid4
from app.core.db_identity import sign, bind_actor
from typing import Literal
from fastapi import APIRouter, HTTPException, Request, Depends, status, Response, Cookie
from fastapi.responses import JSONResponse
from pydantic import BaseModel, EmailStr
from slowapi import Limiter
from slowapi.util import get_remote_address
from sqlalchemy import text
from sqlalchemy.orm import Session
import logging
import secrets

from app.core.config import settings
from app.core.security import (
    create_access_token,
    verify_password,
    get_password_hash,
    get_current_user,
    get_current_user_id,
    get_authenticated_user,
    ACCESS_TOKEN_EXPIRE_MINUTES,
    oauth2_scheme,
)
from app.database import get_db
from app.models.user import User
from app.models.audit_log import AuditLog

logger = logging.getLogger("smartcare.audit")

router = APIRouter()

# Local limiter for auth endpoints (conservative limits to reduce brute-force risk)
limiter = Limiter(key_func=get_remote_address)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class RegisterRequest(BaseModel):
    email: EmailStr
    password: str
    full_name: str | None = None
    role: Literal["doctor", "patient"] = "patient"
    encrypted_master_key: str | None = None
    key_encryption_iv: str | None = None
    key_derivation_salt: str | None = None


def lookup(db, email):
    if db.bind.dialect.name == "postgresql":
        return db.query(User).from_statement(text("SELECT * FROM public.login_account(:email,:proof)")).params(email=email, proof=sign(db,"login",email)).first()
    return db.query(User).filter(User.email == email).first()


@router.post("/register")
def register(payload: RegisterRequest, db: Session = Depends(get_db)):
    existing = lookup(db, payload.email)
    if existing:
        raise HTTPException(status_code=409, detail="Email already registered")

    hashed = get_password_hash(payload.password)
    is_doctor = (payload.role == 'doctor')
    user = User(
        id=str(uuid4()),
        email=payload.email,
        hashed_password=hashed,
        full_name=payload.full_name or None,
        role=payload.role or 'patient',
        is_active=(not is_doctor)
    )
    if db.bind.dialect.name == "postgresql":
        bind_actor(db, user.id)
    db.add(user)
    db.flush()

    # Store wrapped master key in vault if provided
    if payload.encrypted_master_key:
        try:
            from app.models.vault_entry import VaultEntry
            ve = VaultEntry(
                user_id=str(user.id),
                encrypted_master_key=payload.encrypted_master_key,
                key_encryption_iv=payload.key_encryption_iv,
                key_derivation_salt=payload.key_derivation_salt
            )
            db.add(ve)
            db.flush()
        except Exception:
            db.rollback()
            raise HTTPException(500, "Account setup failed")

    if is_doctor:
        return {"message": "pending_verification"}

    recovery_key = secrets.token_hex(32)

    # Issue full-access token on registration
    token = create_access_token(subject=str(user.id), role=user.role, scopes=["full_access"])
    response = JSONResponse(content={
        "message": "created",
        "user": {"id": str(user.id), "email": user.email, "full_name": user.full_name, "role": user.role},
        "recovery_key": recovery_key,
        "access_token": token,
        "token_type": "bearer",
    })
    response.set_cookie(
        key="access_token",
        value=token,
        httponly=True,
        secure=True,
        samesite="none",
        max_age=ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        path="/",
    )
    return response


@router.post("/login")
@limiter.limit("5/minute")
def login(request: Request, payload: LoginRequest, db: Session = Depends(get_db)):
    user = lookup(db, payload.email)
    if not user or not user.is_active or not verify_password(payload.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Invalid credentials")

    account = {"id": str(user.id), "email": user.email, "full_name": user.full_name, "role": user.role}
    role = getattr(user, "role", "patient")

    # If user has MFA configured, issue a limited "pre_auth" token.
    # The client MUST complete /api/v1/mfa/verify to receive full_access.
    if getattr(user, "mfa_totp_secret", None):
        token = create_access_token(subject=str(user.id), role=role, scopes=["pre_auth"])
        mfa_required = True
    else:
        token = create_access_token(subject=str(user.id), role=role, scopes=["full_access"])
        mfa_required = False

    # Record immutable audit log for successful login via trusted security-definer function
    try:
        ip = None
        if getattr(request, "client", None):
            ip = getattr(request.client, "host", None)
        if db.bind and db.bind.dialect.name == "postgresql":
            bind_actor(db, user.id)
            db.execute(
                text("SELECT public.log_user_audit_event(:action, :res, :target, :ip)"),
                {"action": "MFA_CHALLENGE" if mfa_required else "LOGIN", "res": "auth", "target": str(user.id), "ip": ip}
            )
            db.commit()
    except Exception:
        db.rollback()
        logger.error("Login audit unavailable")
        raise HTTPException(503, "Sign-in unavailable") from None

    response = JSONResponse(content={
        "user": account,
        "mfa_required": mfa_required,
        "access_token": token,
    })
    response.set_cookie(
        key="access_token",
        value=token,
        httponly=True,
        secure=True,
        samesite="none",
        max_age=ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        path="/",
    )
    return response


@router.post("/logout")
def logout():
    response = JSONResponse(content={"message": "Logged out successfully"})
    response.delete_cookie(key="access_token", path="/", samesite="none", secure=True)
    return response


@router.get("/me")
def read_users_me(current_user: User = Depends(get_current_user)):
    """
    Returns the currently authenticated user profile.
    Requires full_access scope (MFA verified if enabled).
    """
    return {"user": {"id": str(current_user.id), "email": current_user.email, "full_name": current_user.full_name, "role": current_user.role}}