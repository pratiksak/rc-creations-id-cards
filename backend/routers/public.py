"""Public endpoints reached via a school's fill link — no login; the unguessable link is the credential."""

from fastapi import APIRouter, HTTPException

from lib.db import db
from models.base import aware
from models.school import PublicSchool
from models.student import Student, StudentCreate

router = APIRouter(prefix="/public")


async def _school_by_code(link_code: str) -> dict:
    doc = await db.schools.find_one({"link_code": link_code})
    if not doc:
        raise HTTPException(status_code=404, detail="This school link is invalid or has been removed")
    return doc


@router.get("/schools/{link_code}", response_model=PublicSchool)
async def get_school(link_code: str) -> PublicSchool:
    doc = await _school_by_code(link_code)
    return PublicSchool(
        name=doc["name"], address=doc.get("address", ""), logo=doc.get("logo"), link_code=doc["link_code"]
    )


@router.get("/schools/{link_code}/students", response_model=list[Student])
async def list_students(link_code: str) -> list[Student]:
    school = await _school_by_code(link_code)
    docs = await db.students.find({"school_id": school["id"]}).sort("created_at", 1).to_list(2000)
    result: list[Student] = []
    for doc in docs:
        data = {k: v for k, v in doc.items() if k != "_id"}
        if data.get("created_at") is not None:
            data["created_at"] = aware(data["created_at"])
        result.append(Student(**data))
    return result


@router.post("/schools/{link_code}/students", response_model=Student, status_code=201)
async def create_student(link_code: str, body: StudentCreate) -> Student:
    school = await _school_by_code(link_code)
    student = Student(school_id=school["id"], **body.model_dump())
    await db.students.insert_one(student.model_dump())
    return student
