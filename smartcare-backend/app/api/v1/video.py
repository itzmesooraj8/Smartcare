import os
from datetime import datetime, timezone, timedelta
from fastapi import APIRouter, Depends, HTTPException, Response
from livekit import api
from app.core.security import get_current_user
from app.database import get_db
from app.models.appointment import Appointment

router = APIRouter()


@router.get("/token/{appointment_id}")
def get_livekit_token(appointment_id: str, response: Response,
                      current_user=Depends(get_current_user), db=Depends(get_db)):
    visit = db.get(Appointment, appointment_id)
    if not visit or (current_user.role, current_user.id) not in (
        ("doctor", visit.doctor_id), ("patient", visit.patient_id)
    ):
        raise HTTPException(404, "Consultation unavailable")
    start = visit.appointment_time
    if start.tzinfo is None:
        start = start.replace(tzinfo=timezone.utc)
    now = datetime.now(timezone.utc)
    end = start + timedelta(minutes=visit.duration_minutes)
    if visit.status != "confirmed" or not start - timedelta(minutes=10) <= now < end:
        raise HTTPException(409, "Join a confirmed visit from 10 minutes before its start until its end.")
    key, secret, url = [os.getenv("LIVEKIT_" + name, "").strip()
                        for name in ("API_KEY", "API_SECRET", "URL")]
    if (not key or not secret or key.lower() == "devkey" or secret.lower() == "devsecret" or len(secret) < 32
            or not (url.startswith("wss://") or (os.getenv("ENVIRONMENT") == "test" and url == "ws://127.0.0.1:7880")) or "your-project" in url):
        raise HTTPException(503, "Video service unavailable")
    token = (api.AccessToken(key, secret)
             .with_identity(str(current_user.id))
             .with_ttl(min(timedelta(minutes=5), end - now))
             .with_grants(api.VideoGrants(room_join=True, room="visit-" + str(visit.id))))
    response.headers["Cache-Control"] = "no-store"
    return {"token": token.to_jwt(), "url": url}
