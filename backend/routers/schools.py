"""Admin-facing school management + per-school student roster (all routes admin-only)."""

import secrets

from fastapi import APIRouter, Depends, HTTPException
from pymongo import DESCENDING

from lib.db import db
from routers.auth import require_admin
from models.base import aware
from models.school import School, SchoolCreate
from models.student import Student

router = APIRouter(prefix="/schools", dependencies=[Depends(require_admin)])


def _school(doc: dict) -> School:
    data = {k: v for k, v in doc.items() if k != "_id"}
    if data.get("created_at") is not None:
        data["created_at"] = aware(data["created_at"])
    return School(**data)


def _student(doc: dict) -> Student:
    data = {k: v for k, v in doc.items() if k != "_id"}
    if data.get("created_at") is not None:
        data["created_at"] = aware(data["created_at"])
    return Student(**data)


async def _school_or_404(school_id: str) -> dict:
    doc = await db.schools.find_one({"id": school_id})
    if not doc:
        raise HTTPException(status_code=404, detail="School not found")
    return doc


@router.get("", response_model=list[School])
async def list_schools() -> list[School]:
    docs = await db.schools.find().sort("created_at", DESCENDING).to_list(500)
    result: list[School] = []
    for doc in docs:
        school = _school(doc)
        school.student_count = await db.students.count_documents({"school_id": school.id})
        result.append(school)
    return result


@router.post("", response_model=School, status_code=201)
async def create_school(body: SchoolCreate) -> School:
    school = School(**body.model_dump(), link_code=secrets.token_urlsafe(6))
    await db.schools.insert_one(school.model_dump())
    return school


@router.get("/{school_id}", response_model=School)
async def get_school(school_id: str) -> School:
    return _school(await _school_or_404(school_id))


@router.put("/{school_id}", response_model=School)
async def update_school(school_id: str, body: SchoolCreate) -> School:
    await _school_or_404(school_id)
    # Whitelisted fields only — link_code/id are never client-assignable.
    await db.schools.update_one({"id": school_id}, {"$set": body.model_dump()})
    return _school(await _school_or_404(school_id))


@router.delete("/{school_id}")
async def delete_school(school_id: str) -> dict[str, bool]:
    await _school_or_404(school_id)
    await db.students.delete_many({"school_id": school_id})
    await db.schools.delete_one({"id": school_id})
    return {"ok": True}


@router.get("/{school_id}/students", response_model=list[Student])
async def school_students(school_id: str) -> list[Student]:
    await _school_or_404(school_id)
    docs = await db.students.find({"school_id": school_id}).sort("created_at", DESCENDING).to_list(2000)
    return [_student(d) for d in docs]


@router.delete("/{school_id}/students/{student_id}")
async def delete_student(school_id: str, student_id: str) -> dict[str, bool]:
    await _school_or_404(school_id)
    result = await db.students.delete_one({"id": student_id, "school_id": school_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Student not found")
    return {"ok": True}
