"""Student models — one entry per student submitted via a school's fill link."""

from datetime import datetime

from pydantic import BaseModel, Field

from models.base import new_id, utcnow


class StudentCreate(BaseModel):
    name: str = Field(min_length=1)
    class_name: str = Field(min_length=1)
    roll_no: str = Field(min_length=1)
    dob: str = Field(min_length=1, pattern=r"^\d{4}-\d{2}-\d{2}$")
    photo: str | None = Field(default=None, max_length=3_000_000)
    submitted_by: str = Field(default="student", pattern=r"^(student|teacher|parent)$")


class Student(BaseModel):
    id: str = Field(default_factory=new_id)
    school_id: str
    name: str
    class_name: str
    roll_no: str
    dob: str
    photo: str | None = None
    submitted_by: str = "student"
    created_at: datetime = Field(default_factory=utcnow)


class ClassSummary(BaseModel):
    class_name: str
    count: int
