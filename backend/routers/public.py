"""Public endpoints reached via a school's fill link — no login; the unguessable link is the credential."""

from fastapi import APIRouter, HTTPException, Response

from lib.db import db
from lib.pdf_response import pdf_response
from models.base import aware
from models.school import PublicSchool, School
from models.student import Student, StudentCreate

router = APIRouter(prefix="/public")


async def _school_by_code(link_code: str) -> dict:
    doc = await db.schools.find_one({"link_code": link_code})
    if not doc:
        raise HTTPException(status_code=404, detail="This school link is invalid or has been removed")
    return doc


def _student(doc: dict) -> Student:
    data = {k: v for k, v in doc.items() if k != "_id"}
    if data.get("created_at") is not None:
        data["created_at"] = aware(data["created_at"])
    return Student(**data)


@router.get("/schools/{link_code}", response_model=PublicSchool)
async def get_school(link_code: str) -> PublicSchool:
    doc = await _school_by_code(link_code)
    return PublicSchool(**{k: v for k, v in doc.items() if k in PublicSchool.model_fields})


@router.get("/schools/{link_code}/students", response_model=list[Student])
async def list_students(link_code: str) -> list[Student]:
    school = await _school_by_code(link_code)
    docs = await db.students.find({"school_id": school["id"]}).sort("created_at", 1).to_list(2000)
    return [_student(d) for d in docs]


@router.post("/schools/{link_code}/students", response_model=Student, status_code=201)
async def create_student(link_code: str, body: StudentCreate) -> Student:
    school = await _school_by_code(link_code)
    student = Student(school_id=school["id"], **body.model_dump())
    await db.students.insert_one(student.model_dump())
    return student


@router.get("/schools/{link_code}/students/{student_id}/pdf")
async def student_pdf(link_code: str, student_id: str) -> Response:
    """The submitter downloads their own card as an A4 PDF at standard ID-card size."""
    school_doc = await _school_by_code(link_code)
    doc = await db.students.find_one({"id": student_id, "school_id": school_doc["id"]})
    if not doc:
        raise HTTPException(status_code=404, detail="Student not found")
    school = School(**{k: v for k, v in school_doc.items() if k != "_id"})
    student = _student(doc)
    return await pdf_response(school, [student], student.name)
