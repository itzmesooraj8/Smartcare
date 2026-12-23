from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Header
from sqlalchemy.orm import Session
from jose import jwt, JWTError

from app.core.config import settings
from app.database import get_db
from app.models.user import User
from app.models.appointment import Appointment

router = APIRouter()


from app.core.security import require_role

require_admin = require_role(["admin"])


@router.get("/stats")
def get_stats(db: Session = Depends(get_db), _payload: User = Depends(require_admin)):
    db.execute(text("SELECT public.log_user_audit_event('ADMIN_STATS','dashboard',NULL,NULL)"))
    total_users = db.query(User).count()
    doctors = db.query(User).filter(getattr(User, 'role', None) == 'doctor').count()
    patients = db.query(User).filter(getattr(User, 'role', None) == 'patient').count()
    appointments = db.query(Appointment).count()
    return {
        "total_users": total_users,
        "doctors": doctors,
        "patients": patients,
        "appointments": appointments,
    }


@router.get("/users")
def list_users(db: Session = Depends(get_db), _payload: User = Depends(require_admin)):
    db.execute(text("SELECT public.log_user_audit_event('ADMIN_LIST','users',NULL,NULL)"))
    rows = db.query(User).all()
    result = []
    for u in rows:
        result.append({
            "id": u.id,
            "verification": u.verification,
            "is_active": u.is_active,
            "full_name": getattr(u, 'full_name', None) or u.email,
            "email": u.email,
            "role": getattr(u, 'role', None) or 'patient',
            "created_at": u.created_at.isoformat() if getattr(u, 'created_at', None) else None,
        })
    return result


@router.delete("/users/{user_id}")
def delete_user(user_id: str, db: Session = Depends(get_db), _payload: User = Depends(require_admin)):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    try:
        db.delete(user)
        db.commit()
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail="Could not delete user")
    return {"status": "deleted", "id": user_id}

from typing import Literal
from pydantic import BaseModel
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError


class Review(BaseModel):
    decision: Literal["under_review", "verified", "rejected"]


@router.post("/doctors/{user_id}/review")
def review(user_id: str, payload: Review, db: Session = Depends(get_db), admin: User = Depends(require_admin)):
    try:
        db.execute(text("SELECT public.review_doctor(:target,:decision)"),
                   {"target": user_id, "decision": payload.decision})
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(409, "Review state changed. Refresh and try again.")
    return {"verification": payload.decision}
