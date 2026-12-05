"""Admin-facing school management, class-wise roster and A4 ID-card PDFs (all routes admin-only)."""

import secrets

from fastapi import APIRouter, Depends, HTTPException, Response
from pymongo import ASCENDING, DESCENDING

from lib.db import db
from lib.pdf_response import pdf_response
from models.base import aware
from models.school import School, SchoolCreate
from models.student import ClassSummary, Student, StudentCreate
from routers.auth import require_admin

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
    school = _school(await _school_or_404(school_id))
    school.student_count = await db.students.count_documents({"school_id": school.id})
    return school


@router.put("/{school_id}", response_model=School)
async def update_school(school_id: str, body: SchoolCreate) -> School:
    await _school_or_404(school_id)
    # Whitelisted fields only — link_code/id are never client-assignable.
    await db.schools.update_one({"id": school_id}, {"$set": body.model_dump()})
    return _school(await _school_or_404(school_id))


@router.delete("/{school_id}")
async def delete_school(school_id: str) -> dict[str, bool]:
    # Narrow hard delete, only from an explicit, confirmed admin action.
    await _school_or_404(school_id)
    await db.students.delete_many({"school_id": school_id})
    await db.schools.delete_one({"id": school_id})
    return {"ok": True}


@router.get("/{school_id}/classes", response_model=list[ClassSummary])
async def school_classes(school_id: str) -> list[ClassSummary]:
    await _school_or_404(school_id)
    rows = await db.students.aggregate(
        [
            {"$match": {"school_id": school_id}},
            {"$group": {"_id": "$class_name", "count": {"$sum": 1}}},
            {"$sort": {"_id": 1}},
        ]
    ).to_list(500)
    return [ClassSummary(class_name=r["_id"], count=r["count"]) for r in rows]


@router.get("/{school_id}/students", response_model=list[Student])
async def school_students(school_id: str, class_name: str | None = None) -> list[Student]:
    await _school_or_404(school_id)
    query: dict = {"school_id": school_id}
    if class_name:
        query["class_name"] = class_name
    docs = (
        await db.students.find(query)
        .sort([("class_name", ASCENDING), ("roll_no", ASCENDING)])
        .to_list(2000)
    )
    return [_student(d) for d in docs]


@router.put("/{school_id}/students/{student_id}", response_model=Student)
async def update_student(school_id: str, student_id: str, body: StudentCreate) -> Student:
    await _school_or_404(school_id)
    result = await db.students.update_one(
        {"id": student_id, "school_id": school_id}, {"$set": body.model_dump()}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Student not found")
    return _student(await db.students.find_one({"id": student_id, "school_id": school_id}))


@router.delete("/{school_id}/students/{student_id}")
async def delete_student(school_id: str, student_id: str) -> dict[str, bool]:
    # Narrow hard delete, only from an explicit, confirmed admin action.
    await _school_or_404(school_id)
    result = await db.students.delete_one({"id": student_id, "school_id": school_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Student not found")
    return {"ok": True}


@router.get("/{school_id}/pdf")
async def school_pdf(
    school_id: str, class_name: str | None = None, student_id: str | None = None
) -> Response:
    """A4 PDF of standard CR80 ID cards — whole school, one class, or one student."""
    school = _school(await _school_or_404(school_id))
    query: dict = {"school_id": school.id}
    if class_name:
        query["class_name"] = class_name
    if student_id:
        query["id"] = student_id
    docs = (
        await db.students.find(query)
        .sort([("class_name", ASCENDING), ("roll_no", ASCENDING)])
        .to_list(2000)
    )
    students = [_student(d) for d in docs]
    if not students:
        raise HTTPException(status_code=404, detail="No student entries for this selection")
    label = students[0].name if student_id else (f"class-{class_name}" if class_name else "")
    return await pdf_response(school, students, label)
