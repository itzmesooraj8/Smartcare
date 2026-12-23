"""Versioned clinical notes. Legacy notes may be read during key migration."""
import json
import os
from cryptography.fernet import Fernet, InvalidToken, MultiFernet


class SummaryUnavailable(Exception):
    pass


def keyring():
    # New installations use a dedicated key. Explicitly include the old
    # ENCRYPTION_KEY in SUMMARY_PREVIOUS_KEYS when moving legacy notes.
    active = os.getenv("SUMMARY_ACTIVE_KEY") or os.getenv("ENCRYPTION_KEY")
    if not active:
        raise SummaryUnavailable()
    previous = os.getenv("SUMMARY_PREVIOUS_KEYS", "").split(",")
    try:
        return MultiFernet([Fernet(active)] + [Fernet(k.strip()) for k in previous if k.strip()])
    except (ValueError, TypeError):
        raise SummaryUnavailable() from None


def seal(visit, author, fields):
    envelope = json.dumps({"visit":visit, "author":author, "fields":fields}).encode()
    return "v2:" + keyring().encrypt(envelope).decode()


def unseal(visit, author, token):
    try:
        body = json.loads(keyring().decrypt(token.removeprefix("v2:").encode()))
        if not token.startswith("v2:"):
            if "fields" in body or "visit" in body:
                raise SummaryUnavailable()
            return body
        if body["visit"] != visit or body["author"] != author:
            raise SummaryUnavailable()
        return body["fields"]
    except (InvalidToken, ValueError, TypeError, KeyError):
        raise SummaryUnavailable() from None
