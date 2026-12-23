import unittest
from datetime import datetime, timedelta, timezone
from unittest.mock import patch, AsyncMock
from fastapi import HTTPException, Response
from sqlalchemy import create_engine
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError
from app.database import Base
from app.api.v1 import appointments as visits, video
from app.models.user import User
from app.models.doctor import Doctor
from app.models.appointment import Appointment


class VisitTests(unittest.IsolatedAsyncioTestCase):
    def setUp(self):
        engine = create_engine("sqlite://")
        Base.metadata.create_all(engine, tables=[User.__table__, Doctor.__table__, Appointment.__table__])
        self.db = Session(engine)
        self.addCleanup(engine.dispose)
        self.addCleanup(self.db.close)
        self.p, self.d, self.other = [
            User(id=i, role=r, verification="verified", email=i+"@example.org", hashed_password="unused")
            for i, r in [("p","patient"), ("d","doctor"), ("other","patient")]
        ]
        self.db.add_all([self.p, self.d, self.other])
        self.db.add(Doctor(user_id="d", availability={k:["09:00","10:00"] for k in "mon tue wed thu fri sat sun".split()}))
        self.db.commit()
        self.day = datetime.now(timezone.utc).date() + timedelta(days=1)
        self.start = visits.availability("d", self.day, self.p, self.db)[0]
        self.request = visits.AppointmentCreate(doctor_id="d", appointment_time=self.start)
        broadcast = patch("app.realtime.publish_appointment", new_callable=AsyncMock)
        broadcast.start()
        self.addCleanup(broadcast.stop)

    async def test_schedule_and_rebooking(self):
        event = await visits.create_appointment(self.request, self.p, self.db)
        self.assertEqual(len(visits.get_user_appointments(self.d, self.db)), 1)
        self.assertEqual(visits.get_user_appointments(self.other, self.db), [])
        with self.assertRaises(HTTPException) as err:
            await visits.create_appointment(self.request, self.other, self.db)
        self.assertEqual(err.exception.status_code, 409)
        self.db.add(Appointment(patient_id="other",doctor_id="d",appointment_time=self.start))
        with self.assertRaises(IntegrityError):
            self.db.commit()
        self.db.rollback()
        cancel = visits.AppointmentStatusUpdate(status="cancelled")
        with self.assertRaises(HTTPException):
            await visits.update_appointment_status(event["id"], cancel, self.other, self.db)
        await visits.update_appointment_status(event["id"], cancel, self.p, self.db)
        await visits.create_appointment(self.request, self.other, self.db)

    def test_roles_and_hours(self):
        from app.api.v1.auth import RegisterRequest
        from app.api.v1.doctors import hours, update_profile, UpdateDoctorProfile
        from app.api.v1.admin import require_admin
        from pydantic import ValidationError
        with self.assertRaises(ValidationError):
            RegisterRequest(email="x@example.org", password="example", role="admin")
        with self.assertRaises(HTTPException):
            require_admin(self.p)
        with self.assertRaises(HTTPException):
            hours(self.p, self.db)
        with self.assertRaises(HTTPException):
            update_profile(UpdateDoctorProfile(availability={"mon":["10:00","09:00"]}), self.d, self.db)
        update_profile(UpdateDoctorProfile(availability={}), self.d, self.db)
        self.assertEqual(visits.availability("d", self.day, self.p, self.db), [])

    async def test_private_intake(self):
        from cryptography.fernet import Fernet
        with patch.dict("os.environ", ENCRYPTION_KEY=Fernet.generate_key().decode()):
            self.request.reason = "Private concern"
            event = await visits.create_appointment(self.request, self.p, self.db)
            self.assertNotIn("reason", event)
            self.assertNotIn("Private concern", self.db.get(Appointment, event["id"]).reason)
            self.assertEqual(visits.get_user_appointments(self.d, self.db)[0]["reason"], "Private concern")

    async def test_room(self):
        event = await visits.create_appointment(self.request, self.p, self.db)
        create_room = patch.object(video, "ensure_room", new_callable=AsyncMock)
        create_room.start()
        self.addCleanup(create_room.stop)
        async def join(user):
            return await video.get_livekit_token(event["id"], Response(), user, self.db)
        confirm = visits.AppointmentStatusUpdate(status="confirmed")
        await visits.update_appointment_status(event["id"], confirm, self.d, self.db)
        with self.assertRaises(HTTPException) as early:
            await join(self.p)
        self.assertEqual(early.exception.status_code, 409)
        self.db.get(Appointment,event["id"]).appointment_time = datetime.now(timezone.utc)
        self.db.commit()
        with self.assertRaises(HTTPException) as denied:
            await join(self.other)
        self.assertEqual(denied.exception.status_code, 404)
        with patch.dict("os.environ", {}, clear=True):
            with self.assertRaises(HTTPException) as missing:
                await join(self.p)
            self.assertEqual(missing.exception.status_code, 503)
        with patch.dict("os.environ", LIVEKIT_API_KEY="test", LIVEKIT_API_SECRET="x"*40, LIVEKIT_URL="wss://example.org"):
            from jose import jwt
            claims = jwt.decode((await join(self.p))["token"], "x"*40, algorithms=["HS256"])
            self.assertEqual(claims["sub"], self.p.id)
            self.assertEqual(claims["video"]["room"], "visit-"+event["id"])
            self.assertTrue(claims["video"]["roomJoin"])
            self.assertFalse(claims["video"].get("roomAdmin", False))
            self.assertLessEqual(claims["exp"]-claims["nbf"], 60)
            self.assertTrue((await join(self.d))["token"])
            with self.assertRaises(HTTPException):
                await join(User(id="unrelated",role="doctor"))
            with patch.dict("os.environ", LIVEKIT_API_KEY="devkey", ENVIRONMENT="production"):
                with self.assertRaises(HTTPException) as dev:
                    await join(self.p)
                self.assertEqual(dev.exception.status_code,503)
            for status in ("cancelled","completed"):
                self.db.get(Appointment,event["id"]).status=status
                self.db.commit()
                for user in (self.p,self.d):
                    with self.assertRaises(HTTPException) as ended:
                        await join(user)
                    self.assertEqual(ended.exception.status_code,409)
