"""Auth models — single seeded demo admin, httpOnly cookie sessions."""

from pydantic import BaseModel


class LoginRequest(BaseModel):
    username: str
    password: str


class MeResponse(BaseModel):
    username: str
