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
    card_color: str = Field(default="#1e3a8a", pattern=r"^#[0-9a-fA-F]{6}$")
    orientation: str = Field(default="landscape", pattern=r"^(landscape|portrait)$")
    principal_name: str = ""
    principal_signature: str | None = Field(default=None, max_length=3_000_000)
    body_color: str = Field(default="#ffffff", pattern=r"^#[0-9a-fA-F]{6}$")
    label_color: str = Field(default="#475569", pattern=r"^#[0-9a-fA-F]{6}$")
    value_color: str = Field(default="#0f172a", pattern=r"^#[0-9a-fA-F]{6}$")


class School(BaseModel):
    id: str = Field(default_factory=new_id)
    name: str
    address: str = ""
    phone: str = ""
    email: str = ""
    logo: str | None = None
    card_color: str = "#1e3a8a"
    orientation: str = "landscape"
    principal_name: str = ""
    principal_signature: str | None = None
    body_color: str = "#ffffff"
    label_color: str = "#475569"
    value_color: str = "#0f172a"
    link_code: str
    created_at: datetime = Field(default_factory=utcnow)
    student_count: int = 0


class PublicSchool(BaseModel):
    """What the fill-link page needs — card customisation included, no admin-only fields."""

    name: str
    address: str
    logo: str | None = None
    link_code: str
    card_color: str = "#1e3a8a"
    orientation: str = "landscape"
    principal_name: str = ""
    principal_signature: str | None = None
    body_color: str = "#ffffff"
    label_color: str = "#475569"
    value_color: str = "#0f172a"
