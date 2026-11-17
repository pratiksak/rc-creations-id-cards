"""Admin auth: single seeded demo admin + httpOnly cookie sessions in Mongo."""

import hashlib
import os
import secrets
import uuid

from fastapi import APIRouter, Cookie, HTTPException, Response

from lib.db import db
from models.auth import LoginRequest, MeResponse
from models.base import utcnow

router = APIRouter(prefix="/auth")

SESSION_COOKIE = "scholarpass_session"


def hash_password(password: str, salt: str | None = None) -> str:
    salt = salt or secrets.token_hex(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode(), salt.encode(), 100_000).hex()
    return f"{salt}${digest}"


def verify_password(password: str, stored: str) -> bool:
    try:
        salt, _ = stored.split("$", 1)
    except ValueError:
        return False
    return secrets.compare_digest(hash_password(password, salt), stored)


async def ensure_default_admin() -> None:
    """Idempotent — guarantees the demo admin exists (admin / admin123)."""
    username = os.environ.get("ADMIN_USERNAME", "admin")
    password = os.environ.get("ADMIN_PASSWORD", "admin123")
    if await db.admins.find_one({"username": username}) is None:
        await db.admins.insert_one(
            {
                "id": str(uuid.uuid4()),
                "username": username,
                "password_hash": hash_password(password),
                "created_at": utcnow(),
            }
        )


async def require_admin(session_token: str | None = Cookie(default=None, alias=SESSION_COOKIE)) -> str:
    """Deny-by-default admin gate for every /api/schools route."""
    if not session_token:
        raise HTTPException(status_code=401, detail="Admin login required")
    session = await db.sessions.find_one({"token": session_token})
    if not session:
        raise HTTPException(status_code=401, detail="Admin login required")
    return str(session["admin_id"])


@router.post("/login", response_model=MeResponse)
async def login(body: LoginRequest, response: Response) -> MeResponse:
    admin = await db.admins.find_one({"username": body.username})
    if not admin or not verify_password(body.password, str(admin["password_hash"])):
        raise HTTPException(status_code=401, detail="Invalid username or password")
    token = secrets.token_urlsafe(32)
    await db.sessions.insert_one({"token": token, "admin_id": admin["id"], "created_at": utcnow()})
    response.set_cookie(SESSION_COOKIE, token, max_age=7 * 24 * 3600, httponly=True, samesite="lax")
    return MeResponse(username=str(admin["username"]))


@router.post("/logout")
async def logout(
    response: Response, session_token: str | None = Cookie(default=None, alias=SESSION_COOKIE)
) -> dict[str, bool]:
    if session_token:
        await db.sessions.delete_one({"token": session_token})
    response.delete_cookie(SESSION_COOKIE)
    return {"ok": True}


@router.get("/me", response_model=MeResponse)
async def me(session_token: str | None = Cookie(default=None, alias=SESSION_COOKIE)) -> MeResponse:
    if not session_token:
        raise HTTPException(status_code=401, detail="Admin login required")
    session = await db.sessions.find_one({"token": session_token})
    if not session:
        raise HTTPException(status_code=401, detail="Admin login required")
    admin = await db.admins.find_one({"id": session["admin_id"]})
    if not admin:
        raise HTTPException(status_code=401, detail="Admin login required")
    return MeResponse(username=str(admin["username"]))
