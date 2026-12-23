from fastapi import APIRouter, Depends, HTTPException, Header
from sqlalchemy.orm import Session
from typing import List, Optional
from pydantic import BaseModel

from app.database import get_db
from app.models.doctor import Doctor
from app.models.user import User
from app.core.security import get_current_user

router = APIRouter()

# Pydantic Schemas
class DoctorResponse(BaseModel):
    id: int
    user_id: str
    name: str # from User
    email: Optional[str] = None
    avatar: Optional[str] = None # from User
    specialization: Optional[str] = None
    bio: Optional[str] = None
    consultation_fee: float = 0.0
    availability: Optional[dict] = None

    class Config:
        orm_mode = True

class UpdateDoctorProfile(BaseModel):
    specialization: Optional[str] = None
    bio: Optional[str] = None
    consultation_fee: Optional[float] = None
    availability: Optional[dict] = None # {"mon": ["09:00", "17:00"]}


@router.get("/", response_model=List[DoctorResponse])
def get_doctors(
    search: Optional[str] = None,
    specialization: Optional[str] = None,
    db: Session = Depends(get_db)
):
    if db.bind.dialect.name == "postgresql":
        from sqlalchemy import text
        rows = db.execute(text("""SELECT id,user_id,coalesce(full_name,'Doctor') AS name,specialization,bio,
          consultation_fee,availability FROM public.doctor_directory
          WHERE (:term IS NULL OR full_name ILIKE :term) AND (:spec IS NULL OR specialization ILIKE :spec)"""),
          {"term": f"%{search}%" if search else None, "spec": f"%{specialization}%" if specialization else None})
        return rows.mappings().all()
    query = db.query(Doctor).join(User).filter(User.role == "doctor", User.verification == "verified", User.is_active.is_(True))

    if search:
        query = query.filter(User.full_name.ilike(f"%{search}%"))
    if specialization:
        query = query.filter(Doctor.specialization.ilike(f"%{specialization}%"))

    doctors = query.all()

    # Map to response schema manually if needed, or rely on ORM mode if structure matches
    # Since we are flattening User fields into the response, we might need a helper or manual map
    results = []
    for d in doctors:
        results.append({
            "id": d.id,
            "user_id": d.user_id,
            "name": d.user.full_name or "Doctor",

            "avatar": getattr(d.user, "avatar", None),
            "specialization": d.specialization,
            "bio": d.bio,
            "consultation_fee": d.consultation_fee,
            "availability": d.availability
        })
    return results

@router.get("/hours")
def hours(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if current_user.role != "doctor":
        raise HTTPException(403, "Doctor account required")
    doctor = db.query(Doctor).filter(Doctor.user_id == current_user.id).first()
    return (doctor.availability or {}) if doctor else {}


@router.put("/profile")
def update_profile(
    payload: UpdateDoctorProfile,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if current_user.role != 'doctor':
        raise HTTPException(status_code=403, detail="Only doctors can update this profile")

    doctor = db.query(Doctor).filter(Doctor.user_id == current_user.id).first()

    # Auto-create profile if missing for a doctor user
    if not doctor:
        doctor = Doctor(user_id=current_user.id)
        db.add(doctor)

    if payload.specialization is not None:
        doctor.specialization = payload.specialization
    if payload.bio is not None:
        doctor.bio = payload.bio
    if payload.consultation_fee is not None:
        doctor.consultation_fee = payload.consultation_fee
    if payload.availability is not None:
        import re
        for day, window in payload.availability.items():
            if (day not in "mon tue wed thu fri sat sun".split()
                    or not isinstance(window, list) or len(window) != 2
                    or not all(isinstance(t, str) and re.fullmatch(r"(?:[01]\d|2[0-3]):(?:00|30)", t) for t in window)
                    or window[0] >= window[1]):
                raise HTTPException(422, "Invalid weekly hours")
        doctor.availability = payload.availability

    db.flush()
    return {"status": "success", "profile": {
        "specialization": doctor.specialization,
        "bio": doctor.bio
    }}
