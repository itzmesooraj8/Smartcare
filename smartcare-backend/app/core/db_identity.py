"""Bind authenticated identities to exactly one PostgreSQL transaction."""
import hmac
import os
from sqlalchemy import text


def proof(purpose: str, xid: str, subject: str) -> str:
    key = bytes.fromhex(os.environ["RLS_IDENTITY_KEY"])
    if len(key) != 32:
        raise RuntimeError("Invalid RLS identity key")
    return hmac.digest(key, f"{purpose}:{xid}:{subject}".encode(), "sha256").hex()


def sign(db, purpose, subject):
    xid = db.execute(text("SELECT pg_current_xact_id()::text")).scalar_one()
    return proof(purpose, xid, subject)


def bind_actor(db, user_id):
    uid = str(user_id)
    db.execute(text("""SELECT set_config('app.current_user_id', :uid, true),
                       set_config('app.actor_proof', :proof, true)"""),
               {"uid": uid, "proof": sign(db, "actor", uid)})
    if db.execute(text("SELECT public.requesting_user_id()")).scalar_one() != uid:
        raise RuntimeError("Database identity check failed")
