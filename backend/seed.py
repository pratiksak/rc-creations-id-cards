"""Idempotent demo seed: default admin + two schools with sample students.

Run: cd /app/backend && python seed.py
"""

import asyncio
import secrets

# Optional card fields for the demo students (filled only where still empty).
EXTRAS = {
    "Ananya Sharma": {"contact_no": "+91 98200 11223", "blood_group": "B+", "address": "Flat 4B, Sea Breeze Apts, Bandra West, Mumbai"},
    "Kabir Verma": {"contact_no": "+91 98190 44556", "blood_group": "O+", "address": ""},
    "Meera Iyer": {"contact_no": "", "blood_group": "A+", "address": "22 Pali Hill, Mumbai"},
    "Zoya Khan": {"contact_no": "+91 99110 77889", "blood_group": "AB+", "address": "18 Civil Lines, New Delhi 110054"},
    "Rohan Gupta": {"contact_no": "+91 98111 22334", "blood_group": "", "address": ""},
}

from lib.db import db, ensure_indexes
from models.school import School
from models.student import Student
from routers.auth import ensure_default_admin

GIRL_1 = "https://images.unsplash.com/photo-1578933301026-3e5e901126dc?crop=entropy&cs=srgb&fm=jpg&q=85&w=400"
GIRL_2 = "https://images.unsplash.com/photo-1612203304476-2ed23c55b5b9?crop=entropy&cs=srgb&fm=jpg&q=85&w=400"
GIRL_3 = "https://images.pexels.com/photos/29037348/pexels-photo-29037348.jpeg?auto=compress&cs=tinysrgb&w=400"
BOY_1 = "https://images.unsplash.com/photo-1610533289180-9d90161eba40?crop=entropy&cs=srgb&fm=jpg&q=85&w=400"
BOY_2 = "https://images.unsplash.com/photo-1655291443553-b603b9b8ef91?crop=entropy&cs=srgb&fm=jpg&q=85&w=400"
BOY_3 = "https://images.pexels.com/photos/38245944/pexels-photo-38245944.jpeg?auto=compress&cs=tinysrgb&w=400"
BOY_4 = "https://images.pexels.com/photos/39649563/pexels-photo-39649563.jpeg?auto=compress&cs=tinysrgb&w=400"

SCHOOLS: list[dict] = [
    {
        "school": {
            "name": "St. Xavier's Model High School",
            "address": "12 Hill Road, Bandra West, Mumbai 400050",
            "phone": "+91 22 6123 4567",
            "email": "office@stxaviermhs.edu.in",
            "logo": None,
            "card_color": "#1e3a8a",
            "orientation": "landscape",
            "principal_name": "Fr. Anton Rodrigues",
            "principal_signature": None,
        },
        "students": [
            {"name": "Ananya Sharma", "class_name": "10 · A", "roll_no": "22B451", "dob": "2010-06-15", "photo": GIRL_1},
            {"name": "Kabir Verma", "class_name": "10 · A", "roll_no": "22B452", "dob": "2010-11-02", "photo": BOY_1},
            {"name": "Meera Iyer", "class_name": "9 · B", "roll_no": "23A108", "dob": "2011-03-27", "photo": GIRL_2},
            {"name": "Arjun Nair", "class_name": "9 · B", "roll_no": "23A112", "dob": "2011-08-19", "photo": BOY_2},
        ],
    },
    {
        "school": {
            "name": "Delhi Public Academy",
            "address": "45 Civil Lines, New Delhi 110054",
            "phone": "+91 11 4455 6677",
            "email": "admin@dpa.ac.in",
            "logo": None,
            "card_color": "#0f766e",
            "orientation": "portrait",
            "principal_name": "Mrs. Sunita Sharma",
            "principal_signature": None,
        },
        "students": [
            {"name": "Zoya Khan", "class_name": "11 · Science", "roll_no": "21S007", "dob": "2009-01-23", "photo": GIRL_3},
            {"name": "Rohan Gupta", "class_name": "11 · Science", "roll_no": "21S013", "dob": "2009-07-08", "photo": BOY_3},
            {"name": "Dev Patel", "class_name": "12 · Commerce", "roll_no": "20C031", "dob": "2008-12-05", "photo": BOY_4},
        ],
    },
]


async def seed() -> None:
    await ensure_default_admin()
    await ensure_indexes()
    for entry in SCHOOLS:
        info = entry["school"]
        existing = await db.schools.find_one({"name": info["name"]})
        if existing:
            # upgrade older demo docs with the new card customisation fields
            await db.schools.update_one(
                {"id": existing["id"]},
                {"$set": {k: v for k, v in info.items() if k != "name"}},
            )
            print(f"updated: {info['name']} — fill code {existing['link_code']}")
            continue
        school = School(link_code=secrets.token_urlsafe(6), **info)
        await db.schools.insert_one(school.model_dump())
        for s in entry["students"]:
            await db.students.insert_one(Student(school_id=school.id, **s).model_dump())
        print(f"seeded {school.name}: fill code {school.link_code}")
    await seed_extras()


async def seed_extras() -> None:
    for name, extra in EXTRAS.items():
        await db.students.update_many(
            {"name": name, "contact_no": {"$exists": False}}, {"$set": extra}
        )


if __name__ == "__main__":
    asyncio.run(seed())
