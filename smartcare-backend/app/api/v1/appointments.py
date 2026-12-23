from fastapi import APIRouter, Depends, HTTPException, Header
from sqlalchemy import text
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError, OperationalError
from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime
from jose import jwt, JWTError
from ...core.config import settings
from ...database import get_db
import logging
import hmac
import hashlib

logger = logging.getLogger(__name__)


def _pseudonymize(value: str) -> str:
    try:
        key = getattr(settings, 'ENCRYPTION_KEY', '')
        if not key:
            return 'pseudonym-missing-key'
        return hmac.new(key.encode(), value.encode(), hashlib.sha256).hexdigest()
    except Exception:
        return 'pseudonym-error'

router = APIRouter()


# --- NEW: Notification Service (Mock) ---
class NotificationService:
    @staticmethod
    def send_confirmation(patient_id: str, doctor_id: int, time: datetime):
        # In production, replace this print with SendGrid/Twilio API calls
        # Log pseudonymized identifiers only
        pid = _pseudonymize(str(patient_id))
        did = _pseudonymize(str(doctor_id))
        logger.info(f"[NOTIFICATION] appointment confirmed pid={pid} did={did} at={time.isoformat()}")
# ----------------------------------------


from datetime import date, timezone
from typing import Literal
from uuid import uuid4
from app.core.security import get_current_user
from app.models.appointment import Appointment
from app.models.doctor import Doctor
from app.models.user import User
from app.core.encryption import encrypt_data, decrypt_data
from app.core.summary_keys import seal, unseal, SummaryUnavailable
from app.scheduling import ACTIVE, TRANSITIONS, slots


class AppointmentCreate(BaseModel):
    doctor_id: str = Field(min_length=1, max_length=128)
    appointment_time: datetime
    reason: Optional[str] = Field(None, max_length=1500)
    type: Literal["video"] = "video"


@router.get("/availability")
def availability(doctor_id: str, day: date, current_user=Depends(get_current_user), db=Depends(get_db)):
    if current_user.role != "patient":
        raise HTTPException(403, "Patient account required")
    if db.bind.dialect.name == "postgresql":
        doctor = db.execute(text("SELECT availability FROM public.doctor_directory WHERE user_id=:id"), {"id":doctor_id}).first()
        if not doctor:
            raise HTTPException(404, "Doctor unavailable")
        from datetime import timedelta
        windows = db.execute(text("SELECT * FROM public.busy_windows(:id,:day)"), {"id":doctor_id,"day":day}).scalars().all()
        return [t for t in slots(doctor.availability, day, datetime.now(timezone.utc))
                if not any(w.lower < t.replace(tzinfo=None) + timedelta(minutes=30)
                           and w.upper > t.replace(tzinfo=None) for w in windows)]
    doctor = db.query(Doctor).join(User).filter(
        Doctor.user_id == doctor_id, User.role == "doctor", User.verification == "verified", User.is_active.is_(True)
    ).first()
    if not doctor:
        raise HTTPException(404, "Doctor unavailable")
    times = slots(doctor.availability, day, datetime.now(timezone.utc))
    busy = db.query(Appointment.appointment_time).filter(
        (Appointment.doctor_id == doctor_id) | (Appointment.patient_id == current_user.id),
        Appointment.status.in_(ACTIVE), Appointment.appointment_time.in_(times)
    ).all()
    taken = {t if t.tzinfo else t.replace(tzinfo=timezone.utc) for t, in busy}
    return [t for t in times if t not in taken]


@router.post("/", status_code=201)
async def create_appointment(payload: AppointmentCreate, current_user=Depends(get_current_user), db=Depends(get_db)):
    user_id = current_user.id
    doctor_id_str = payload.doctor_id
    if not payload.appointment_time.tzinfo:
        raise HTTPException(422, "Timezone required")
    start = payload.appointment_time.astimezone(timezone.utc)
    if start not in availability(doctor_id_str, start.date(), current_user, db):
        raise HTTPException(409, "Slot unavailable")
    try:
        reason = "intake-v1:" + encrypt_data(payload.reason) if payload.reason else None
    except ValueError:
        raise HTTPException(503, "Intake storage unavailable") from None
    visit = Appointment(id=str(uuid4()), doctor_id=doctor_id_str, patient_id=user_id,
                        appointment_time=start, status="booked", reason=reason)
    try:
        db.add(visit)
        db.flush()
        row = (visit.id, doctor_id_str, user_id, start, "booked", visit.reason, visit.created_at)
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        if getattr(exc.orig, "sqlstate", None) in ("23505","23P01") or getattr(exc.orig, "pgcode", None) in ("23505","23P01") or "UNIQUE constraint failed" in str(exc.orig):
            raise HTTPException(409, "Slot unavailable") from None
        raise HTTPException(500, "Booking failed") from None

    except Exception:
        db.rollback()
        raise HTTPException(500, "Booking failed") from None

    # --- Trigger Notification ---
    try:
        NotificationService.send_confirmation(user_id, doctor_id_str, payload.appointment_time)
    except Exception:
        logger.warning('NotificationService failed to send confirmation')

    canonical_event = {
        "id": str(row[0]),
        "doctor_id": str(row[1]),
        "patient_id": str(row[2]),
        "appointment_time": row[3].isoformat() if row[3] is not None else None,
        "status": row[4],
        "created_at": row[6].isoformat() if row[6] is not None else None,
    }

    # Authoritative realtime broadcast: patient + assigned doctor only
    try:
        from app.realtime import publish_appointment
        await publish_appointment(
            canonical_event,
            {str(row[2]), str(row[1])},
            event_type="created",
        )
    except Exception:
        logger.exception("Failed to publish appointment creation event")

    return canonical_event


@router.get("/")
def get_user_appointments(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if current_user.role not in {"doctor", "patient"}:
        raise HTTPException(403, "Schedule unavailable")
    owner = Appointment.doctor_id if current_user.role == "doctor" else Appointment.patient_id
    rows = (
        db.query(Appointment)
        .filter(owner == current_user.id)
        .order_by(Appointment.appointment_time.asc())
        .all()
    )

    results = []
    for appt in rows:
        results.append({
            "id": str(appt.id),
            "doctor_id": appt.doctor_id,
            "patient_id": appt.patient_id,
            "appointment_time": appt.appointment_time.isoformat() if appt.appointment_time else None,
            "status": appt.status,
            "reason": decrypt_data(appt.reason[10:]) if (appt.reason or "").startswith("intake-v1:") else appt.reason,
            "created_at": appt.created_at.isoformat() if appt.created_at else None,
        })
    return results


class AppointmentStatusUpdate(BaseModel):
    status: str = Field(..., pattern="^(confirmed|cancelled|completed|booked)$")


@router.patch("/{appointment_id}", status_code=200)
async def update_appointment_status(
    appointment_id: str,
    payload: AppointmentStatusUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        appointment = db.query(Appointment).filter(Appointment.id == appointment_id).with_for_update(nowait=True).first()
    except OperationalError:
        raise HTTPException(409, "Visit is being updated. Retry shortly.") from None
    if not appointment:
        raise HTTPException(status_code=404, detail="Appointment not found")

    user_id = str(current_user.id)
    is_patient = current_user.role == "patient" and str(appointment.patient_id) == user_id
    is_doctor = current_user.role == "doctor" and str(appointment.doctor_id) == user_id
    if not (is_patient or is_doctor):
        raise HTTPException(status_code=403, detail="Not authorized for this appointment")

    # Patients may cancel their own appointment; clinicians may manage the
    # appointment lifecycle for an appointment they are assigned to.
    if is_patient and payload.status not in {"cancelled"}:
        raise HTTPException(status_code=403, detail="Patients may only cancel their own appointments")

    if payload.status == "completed" and appointment.appointment_time.replace(tzinfo=appointment.appointment_time.tzinfo or timezone.utc) > datetime.now(timezone.utc):
        raise HTTPException(409, "Appointment has not started")
    if payload.status not in TRANSITIONS.get(appointment.status, set()):
        raise HTTPException(409, "Invalid status transition")
    if appointment.status == "confirmed" and payload.status in {"completed", "cancelled"}:
        from app.api.v1.video import close_room
        await close_room(appointment)
    appointment.status = payload.status
    db.flush()

    event = {
        "id": str(appointment.id),
        "doctor_id": str(appointment.doctor_id),
        "patient_id": str(appointment.patient_id),
        "appointment_time": appointment.appointment_time.isoformat() if appointment.appointment_time else None,
        "status": appointment.status,
        "created_at": appointment.created_at.isoformat() if appointment.created_at else None,
    }

    if db.bind.dialect.name == "postgresql":
        db.execute(text("SELECT public.log_user_audit_event(:action,'appointment',:id,NULL)"),
                   {"action":payload.status.upper(), "id":appointment_id})
    db.commit()
    lifecycle_event = payload.status if payload.status in {"confirmed", "cancelled", "completed"} else "updated"

    try:
        from app.realtime import publish_appointment
        await publish_appointment(event, {event["patient_id"], event["doctor_id"]},
                                  event_type=lifecycle_event)
    except Exception:
        logger.warning("Appointment update broadcast failed")

    return event

class Summary(BaseModel):
    reason: str = Field(min_length=1, max_length=1500)
    observations: str = Field(min_length=1, max_length=4000)
    assessment: str = Field(min_length=1, max_length=4000)
    plan: str = Field(min_length=1, max_length=4000)
    follow_up: str = Field(min_length=1, max_length=1500)


def finished_visit(db, visit_id, user):
    visit = db.get(Appointment, visit_id)
    if not visit or visit.status != "completed" or (user.role, user.id) not in (
        ("doctor", visit.doctor_id), ("patient", visit.patient_id)
    ):
        raise HTTPException(404, "Completed visit unavailable")
    return visit


@router.post("/{appointment_id}/summary", status_code=201)
def write_summary(appointment_id: str, payload: Summary, current_user=Depends(get_current_user), db=Depends(get_db)):
    if current_user.role != "doctor":
        raise HTTPException(403, "Only the treating doctor may sign a summary")
    finished_visit(db, appointment_id, current_user)
    try:
        db.execute(text("""INSERT INTO consultation_notes (appointment_id,author_id,encrypted_body)
            VALUES (:id,:author,:body)"""), {"id":appointment_id,"author":current_user.id,
                                             "body":seal(appointment_id,current_user.id,payload.model_dump())})
        db.execute(text("SELECT public.log_user_audit_event('SIGN','summary',:id,NULL)"), {"id":appointment_id})
        db.commit()
    except SummaryUnavailable:
        db.rollback()
        raise HTTPException(503, "Summary storage unavailable") from None
    except IntegrityError:
        db.rollback()
        raise HTTPException(409, "Summary already signed")
    return {"signed":True}


@router.get("/{appointment_id}/summary")
def read_summary(appointment_id: str, current_user=Depends(get_current_user), db=Depends(get_db)):
    finished_visit(db, appointment_id, current_user)
    row = db.execute(text("SELECT * FROM consultation_notes WHERE appointment_id=:id"), {"id":appointment_id}).first()
    if not row:
        return None
    db.execute(text("SELECT public.log_user_audit_event('READ','summary',:id,NULL)"), {"id":appointment_id})
    try:
        fields = Summary.model_validate(unseal(appointment_id,row.author_id,row.encrypted_body))
    except (ValueError, SummaryUnavailable):
        raise HTTPException(503, "Summary temporarily unavailable") from None
    return {"author":row.author_id, "created_at":row.created_at, "fields":fields}
