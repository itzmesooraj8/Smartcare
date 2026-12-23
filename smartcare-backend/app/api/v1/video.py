import os
from datetime import datetime, timezone, timedelta
from fastapi import APIRouter, Depends, HTTPException, Response
from livekit import api
from app.core.security import get_current_user
from app.database import get_db
from sqlalchemy.exc import OperationalError
from app.models.appointment import Appointment

router = APIRouter()


@router.get("/token/{appointment_id}")
async def get_livekit_token(appointment_id: str, response: Response,
                      current_user=Depends(get_current_user), db=Depends(get_db)):
    try:
        visit = db.get(Appointment, appointment_id, with_for_update={"nowait": True})
    except OperationalError:
        raise HTTPException(409, "Visit is being updated. Retry shortly.") from None
    if visit is None:
        # UPDATE policies hide terminal rows from FOR UPDATE. A plain RLS
        # read can distinguish a participant, but must never authorize a token.
        closed = db.get(Appointment, appointment_id, populate_existing=True)
        if closed and (current_user.role, current_user.id) in (
            ("doctor", closed.doctor_id), ("patient", closed.patient_id)
        ):
            raise HTTPException(409, "Visit is no longer joinable.")
        raise HTTPException(404, "Consultation unavailable")
    if (current_user.role, current_user.id) not in (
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
    key, secret, url = credentials()
    await ensure_room(visit, key, secret, url)
    token = (api.AccessToken(key, secret)
             .with_identity(str(current_user.id))
             .with_ttl(min(timedelta(seconds=60), end - now))
             .with_grants(api.VideoGrants(room_join=True, room="visit-" + str(visit.id))))
    response.headers["Cache-Control"] = "no-store"
    return {"token": token.to_jwt(), "url": url}


def credentials():
    key, secret, url = [os.getenv("LIVEKIT_" + name, "").strip()
                        for name in ("API_KEY", "API_SECRET", "URL")]
    if (not key or not secret or key.lower() == "devkey" or secret.lower() == "devsecret" or len(secret) < 32
            or not (url.startswith("wss://") or (os.getenv("ENVIRONMENT") == "test" and url == "ws://127.0.0.1:7880")) or "your-project" in url):
        raise HTTPException(503, "Video service unavailable")
    return key, secret, url


async def ensure_room(visit, key, secret, url):
    try:
        async with api.LiveKitAPI(url, key, secret) as client:
            await client.room.create_room(api.CreateRoomRequest(
                name="visit-" + visit.id, max_participants=2, empty_timeout=90))
    except api.TwirpError as exc:
        if exc.code != api.TwirpErrorCode.ALREADY_EXISTS:
            raise HTTPException(503, "Room setup unavailable") from None
    except Exception:
        raise HTTPException(503, "Room setup unavailable") from None


async def close_room(visit):
    # Self-hosted servers must disable automatic room creation. The application
    # creates rooms only while the visit is eligible, under the same row lock.
    key, secret, url = credentials()
    room = "visit-" + visit.id
    try:
        async with api.LiveKitAPI(url, key, secret) as client:
            for uid in (visit.patient_id, visit.doctor_id):
                try:
                    await client.room.remove_participant(api.RoomParticipantIdentity(
                        room=room, identity=str(uid)))
                except api.TwirpError as exc:
                    if exc.code != api.TwirpErrorCode.NOT_FOUND:
                        raise
            try:
                await client.room.delete_room(api.DeleteRoomRequest(room=room))
            except api.TwirpError as exc:
                if exc.code != api.TwirpErrorCode.NOT_FOUND:
                    raise
    except Exception:
        raise HTTPException(503, "Room closure not confirmed. Retry ending the visit.") from None
