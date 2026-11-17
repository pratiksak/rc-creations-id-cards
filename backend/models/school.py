"""School models. A school owns one public fill link (link_code)."""

from datetime import datetime

from pydantic import BaseModel, Field

from models.base import new_id, utcnow


class SchoolCreate(BaseModel):
    name: str = Field(min_length=1)
    address: str = ""
    phone: str = ""
    email: str = ""
    logo: str | None = Field(default=None, max_length=3_000_000)


class School(BaseModel):
    id: str = Field(default_factory=new_id)
    name: str
    address: str = ""
    phone: str = ""
    email: str = ""
    logo: str | None = None
    link_code: str
    created_at: datetime = Field(default_factory=utcnow)
    student_count: int = 0


class PublicSchool(BaseModel):
    """Only what the fill-link page needs — no admin-only fields."""

    name: str
    address: str
    logo: str | None = None
    link_code: str
