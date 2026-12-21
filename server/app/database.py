from app.config import settings
from app.storage import store
from typing import Dict, Any, Optional
from datetime import datetime
import uuid
import logging

logger = logging.getLogger("studentpulse.database")

# Pre-seeded demo account hash for password 'password123'
DEMO_PASSWORD_HASH = "$2b$12$u9.vTiLQOxGNybKUB3wMMe4OkgCgtj.3n1DPNbH/Y3rc88Bh9LYMq"

# Default demo account/profile for local development
demo_seed: Dict[str, Dict[str, Any]] = {
    "users": {
        "demo-student-id": {
            "id": "demo-student-id",
            "email": "student@university.edu",
            "full_name": "Alex Chen (Demo Student)",
            "hashed_password": DEMO_PASSWORD_HASH,
            "is_active": True,
            "created_at": datetime.utcnow()
        }
    },
    "student_profiles": {
        "demo-student-id": {
            "id": "demo-profile-id",
            "user_id": "demo-student-id",
            "education": {
                "university": "State University",
                "degree": "B.Tech Computer Science",
                "grad_year": 2026,
                "cgpa": 3.8
            },
            "skills": [
                {"name": "Python", "category": "languages", "proficiency": "intermediate"},
                {"name": "JavaScript", "category": "languages", "proficiency": "intermediate"},
                {"name": "React", "category": "frameworks", "proficiency": "intermediate"},
                {"name": "FastAPI", "category": "frameworks", "proficiency": "beginner"},
                {"name": "SQL", "category": "databases", "proficiency": "beginner"}
            ],
            "projects": [
                {
                    "id": "demo-proj-1",
                    "title": "Student Career Readiness Platform",
                    "description": "Built full-stack companion with FastAPI and React to benchmark skills.",
                    "tech_stack": ["React", "FastAPI", "Tailwind CSS"],
                    "github_url": "https://github.com/alexchen/career-pulse",
                    "live_url": "http://localhost:5173"
                }
            ],
            "target_roles": ["Full-Stack Developer", "Backend Developer"],
            "github_username": "alexchen",
            "readiness_score": 42.5,
            "updated_at": datetime.utcnow()
        }
    },
    "role_benchmarks": {},
    "skill_analyses": {},
    "mock_interviews": {},
    "action_plans": {},
    "chat_sessions": {},
    "quiz_sessions": {}
}


async def connect_database():
    await store.connect(settings.DATABASE_URL)
    if not settings.ENABLE_DEMO_ACCOUNT:
        return
    existing = await store.find_one("users", {"email": "student@university.edu"})
    if not existing:
        await store.insert("users", demo_seed["users"]["demo-student-id"])
        await store.insert("student_profiles", demo_seed["student_profiles"]["demo-student-id"])


async def close_database():
    await store.close()


def is_db_connected() -> bool:
    return store.pool is not None


async def find_user_by_email(email: str) -> Optional[Dict[str, Any]]:
    return await store.find_one("users", {"email": email.lower()})


async def find_user_by_id(user_id: str) -> Optional[Dict[str, Any]]:
    return await store.find_one("users", {"id": user_id})


async def insert_user(user_data: Dict[str, Any]) -> Dict[str, Any]:
    data = {**user_data, "email": user_data["email"].lower(), "created_at": datetime.utcnow()}
    return await store.insert("users", data)


async def get_or_create_profile(user_id: str) -> Dict[str, Any]:
    profile = await store.find_one("student_profiles", {"user_id": user_id})
    if profile:
        return profile
    default_profile = {
        "id": str(uuid.uuid4()), "user_id": user_id,
        "education": {"university": "State University", "degree": "Computer Science", "grad_year": 2026, "cgpa": 3.8},
        "skills": [
            {"name": "Python", "category": "languages", "proficiency": "intermediate"},
            {"name": "JavaScript", "category": "languages", "proficiency": "intermediate"},
            {"name": "React", "category": "frameworks", "proficiency": "intermediate"},
        ],
        "projects": [], "target_roles": ["Full-Stack Developer"],
        "github_username": None, "readiness_score": 38.0, "updated_at": datetime.utcnow(),
    }
    return await store.replace("student_profiles", {"user_id": user_id}, default_profile)


async def update_profile(user_id: str, update_dict: Dict[str, Any]) -> Dict[str, Any]:
    profile = await get_or_create_profile(user_id)
    profile.update(update_dict)
    profile["updated_at"] = datetime.utcnow()
    return await store.replace("student_profiles", {"user_id": user_id}, profile)
