import os
from fastapi import APIRouter, Depends, HTTPException
from app.core.security import require_role

router = APIRouter()


@router.post("/generate-notes")
def generate_notes(current_user=Depends(require_role(["doctor"]))):
    # Retired until a consented, appointment-scoped provider is configured.
    raise HTTPException(410, "External note generation is disabled")


@router.get("/config/ice-servers")
def get_ice_servers():
    """Returns a list of Free Public STUN servers.

    This requires NO credit card and works for most P2P connections.
    """
    # Robust list of free public STUN servers
    ice_servers = [
        {"urls": ["stun:stun.l.google.com:19302"]},
        {"urls": ["stun:stun1.l.google.com:19302"]},
        {"urls": ["stun:stun2.l.google.com:19302"]},
        {"urls": ["stun:stun3.l.google.com:19302"]},
        {"urls": ["stun:stun4.l.google.com:19302"]},
    ]
    return {"iceServers": ice_servers}


@router.get("/credentials")
def get_ice_credentials(current_user=Depends(require_role(["doctor", "patient"]))):
    """Return ICE configuration. If TURN server vars are configured, return TURN credentials too.

    Environment variables supported:
    - TURN_SERVER_URL (stun/turn URL)
    - TURN_USER
    - TURN_PASS
    If not provided, returns public STUN servers only.
    """
    ice_servers = [
        {"urls": ["stun:stun.l.google.com:19302"]},
        {"urls": ["stun:stun1.l.google.com:19302"]},
    ]

    turn_url = os.getenv("TURN_SERVER_URL")
    turn_user = os.getenv("TURN_USER")
    turn_pass = os.getenv("TURN_PASS")
    if turn_url and turn_user and turn_pass:
        # Single TURN server entry with credential
        ice_servers.append({"urls": [turn_url], "username": turn_user, "credential": turn_pass})

    return {"iceServers": ice_servers}
