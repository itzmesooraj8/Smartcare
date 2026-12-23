import os
import unittest
from unittest.mock import patch, MagicMock, AsyncMock
from cryptography.fernet import Fernet
from fastapi import HTTPException
from app.api.v1 import auth, video
from app.core.summary_keys import seal, unseal, SummaryUnavailable


class VisitSecurity(unittest.IsolatedAsyncioTestCase):
    def test_key_change_and_restore(self):
        old, new = (Fernet.generate_key().decode() for _ in range(2))
        data = {"reason":"synthetic"}
        with patch.dict(os.environ, {"SUMMARY_ACTIVE_KEY":old},clear=True):
            original = seal("v","d",data)
            legacy = Fernet(old).encrypt(b'{"reason":"synthetic"}').decode()
            os.environ["SUMMARY_ACTIVE_KEY"] = new
            with self.assertRaises(SummaryUnavailable):
                unseal("v","d",original)
            os.environ["SUMMARY_PREVIOUS_KEYS"] = old
            self.assertEqual(unseal("v","d",legacy),data)
            rotated = seal("v","d",unseal("v","d",original))
            del os.environ["SUMMARY_PREVIOUS_KEYS"]
            self.assertEqual(unseal("v","d",rotated),data)
            for visit,author in [("other","d"),("v","other")]:
                with self.assertRaises(SummaryUnavailable):
                    unseal(visit,author,rotated)

    def test_login_requires_durable_audit(self):
        db=MagicMock()
        db.bind.dialect.name="postgresql"
        user=MagicMock(id="u",role="patient",is_active=True,mfa_totp_secret=None)
        payload=auth.LoginRequest(email="a@example.org",password="fixture")
        with patch.object(auth,"lookup",return_value=user), patch.object(auth,"verify_password",return_value=True), patch.object(auth,"bind_actor"), patch.object(auth,"create_access_token",return_value="unused"):
            for failure in (db.execute,db.commit):
                failure.side_effect=RuntimeError("audit unavailable")
                with self.assertRaises(HTTPException) as err:
                    auth.login.__wrapped__(MagicMock(),payload,db)
                self.assertEqual(err.exception.status_code,503)
                failure.side_effect=None
            self.assertEqual(db.rollback.call_count,2)

    async def test_disconnect_failure_is_visible(self):
        with patch.object(video,"credentials",return_value=("key","secret","url")), patch.object(video.api,"LiveKitAPI") as service:
            room=service.return_value.__aenter__.return_value.room
            room.remove_participant=AsyncMock(side_effect=TimeoutError())
            with self.assertRaises(HTTPException) as err:
                await video.close_room(MagicMock(id="v"))
            self.assertEqual(err.exception.status_code,503)
