from typing import Dict, Any, List, Tuple, Optional
from app.models.analysis import ReadinessPillar
from app.services.benchmark_service import get_benchmark_by_title_or_id
from app.database import store, update_profile


def _skill_matches_project(req_name: str, tech_stack: List[str]) -> bool:
    req_lower = req_name.strip().lower()
    for tech in tech_stack or []:
        t_lower = str(tech).strip().lower()
        if not t_lower:
            continue
        if t_lower == req_lower or t_lower in req_lower or req_lower in t_lower:
            return True
    return False


def compute_skill_coverage_ratio(profile: Dict[str, Any], target_role: str) -> Tuple[float, int, int]:
    """
    Returns (coverage_ratio [0..1], matched_count, total_count) combining
    self-reported proficiency and project tech-stack evidence.
    """
    benchmark = get_benchmark_by_title_or_id(target_role)
    student_skills = profile.get("skills", [])
    student_projects = profile.get("projects", [])

    student_skill_map = {
        s.get("name", "").strip().lower(): s.get("proficiency", "intermediate")
        for s in student_skills
    }

    weight_map = {"critical": 3.0, "important": 2.0, "bonus": 1.0}
    proficiency_multiplier = {"beginner": 0.55, "intermediate": 0.85, "advanced": 1.0}

    total_weight = 0.0
    earned_weight = 0.0
    matched_count = 0

    for req in benchmark.core_skills:
        req_lower = req.name.strip().lower()
        w = weight_map.get(req.importance, 2.0)
        total_weight += w

        matched_prof = None
        for s_name, prof in student_skill_map.items():
            if s_name == req_lower or s_name in req_lower or req_lower in s_name:
                matched_prof = prof
                break

        used_in_project = any(
            _skill_matches_project(req.name, p.get("tech_stack", []))
            for p in student_projects
        )

        if matched_prof:
            matched_count += 1
            mult = proficiency_multiplier.get(matched_prof, 0.8)
            if used_in_project:
                mult = min(mult + 0.1, 1.0)
            earned_weight += w * mult
        elif used_in_project:
            # Partial evidence credit when used in a project but not yet added to skills
            earned_weight += w * 0.4

    ratio = (earned_weight / total_weight) if total_weight > 0 else 0.0
    return min(max(ratio, 0.0), 1.0), matched_count, len(benchmark.core_skills)


def compute_academic_points(education: Dict[str, Any]) -> Tuple[float, str]:
    """Converts CGPA (4.0, 10.0, or 100 scale) into up to 5.0 readiness points."""
    cgpa = (education or {}).get("cgpa")
    if cgpa is None:
        return 0.0, "Add your CGPA or percentage in Profile"

    try:
        val = float(cgpa)
    except (TypeError, ValueError):
        return 0.0, "Add a valid numeric CGPA in Profile"

    if val <= 0:
        return 0.0, "Add your CGPA or percentage in Profile"

    if val <= 4.0:
        ratio = val / 4.0
        detail = f"GPA {val:.2f} / 4.0"
    elif val <= 10.0:
        ratio = val / 10.0
        detail = f"CGPA {val:.2f} / 10.0"
    else:
        ratio = min(val, 100.0) / 100.0
        detail = f"Score {min(val, 100.0):.1f}%"

    return round(min(max(ratio, 0.0), 1.0) * 5.0, 1), detail


async def _get_action_plan_progress(user_id: str) -> Tuple[float, str]:
    plan_doc = await store.find_one("action_plans", {"user_id": user_id})

    if not plan_doc:
        return 0.0, "Start weekly sprints in Action Plan"

    pct = float(plan_doc.get("progress_percentage", 0.0) or 0.0)
    completed = int(plan_doc.get("completed_tasks", 0) or 0)
    total = int(plan_doc.get("total_tasks", 0) or 0)
    pts = round(min(max(pct / 100.0, 0.0), 1.0) * 15.0, 1)
    detail = f"{completed}/{total} sprint tasks ({round(pct)}%)" if total > 0 else "No tasks yet"
    return pts, detail


async def _get_interview_points(user_id: str) -> Tuple[float, str]:
    completed_scores: List[float] = []
    docs = await store.find_many("mock_interviews", {"user_id": user_id, "status": "completed"})
    completed_scores = [float(doc["overall_score"]) for doc in docs if doc.get("overall_score") is not None]

    if not completed_scores:
        return 0.0, "Complete a mock interview to unlock +10 pts"

    avg_score = sum(completed_scores) / len(completed_scores)
    pts = round(min(max(avg_score / 100.0, 0.0), 1.0) * 10.0, 1)
    detail = f"{len(completed_scores)} completed (avg {round(avg_score)}/100)"
    return pts, detail


async def calculate_composite_readiness(
    user_id: str,
    profile: Dict[str, Any],
    target_role: Optional[str] = None,
) -> Tuple[float, List[ReadinessPillar]]:
    """
    Computes a unified 0-100 readiness score across 5 evidence pillars:
      1. Core Skill Coverage (50 pts)
      2. Portfolio Projects & GitHub Sync (20 pts: 5/project max 15 + 5 GitHub)
      3. Action Plan Execution (15 pts)
      4. Mock Interview Performance (10 pts)
      5. Academic Standing (5 pts)
    """
    role = target_role or (profile.get("target_roles") or ["Full-Stack Developer"])[0]

    # 1. Core Skill Coverage (50 pts)
    skill_ratio, matched_count, total_core = compute_skill_coverage_ratio(profile, role)
    skill_pts = round(skill_ratio * 50.0, 1)

    # 2. Portfolio & GitHub Evidence (20 pts)
    projects_count = len(profile.get("projects", []))
    project_pts = min(projects_count * 5.0, 15.0)
    github_pts = 5.0 if profile.get("github_username") else 0.0
    portfolio_pts = round(project_pts + github_pts, 1)
    portfolio_detail = f"{projects_count} project{'s' if projects_count != 1 else ''}"
    if github_pts > 0:
        portfolio_detail += " + GitHub verified"

    # 3. Action Plan Execution (15 pts)
    plan_pts, plan_detail = await _get_action_plan_progress(user_id)

    # 4. Mock Interview Performance (10 pts)
    interview_pts, interview_detail = await _get_interview_points(user_id)

    # 5. Academic Standing (5 pts)
    academic_pts, academic_detail = compute_academic_points(profile.get("education", {}))

    breakdown = [
        ReadinessPillar(
            key="skills",
            label="Role Skill Coverage",
            earned=skill_pts,
            max_points=50.0,
            detail=f"{matched_count}/{total_core} skills matched for {role}",
        ),
        ReadinessPillar(
            key="portfolio",
            label="Portfolio & GitHub",
            earned=portfolio_pts,
            max_points=20.0,
            detail=portfolio_detail,
        ),
        ReadinessPillar(
            key="action_plan",
            label="Action Plan Execution",
            earned=plan_pts,
            max_points=15.0,
            detail=plan_detail,
        ),
        ReadinessPillar(
            key="interviews",
            label="Mock Interviews",
            earned=interview_pts,
            max_points=10.0,
            detail=interview_detail,
        ),
        ReadinessPillar(
            key="academics",
            label="Academic Standing",
            earned=academic_pts,
            max_points=5.0,
            detail=academic_detail,
        ),
    ]

    total = round(min(sum(p.earned for p in breakdown), 100.0), 1)
    return total, breakdown


async def sync_composite_readiness(
    user_id: str,
    profile: Dict[str, Any],
    target_role: Optional[str] = None,
) -> Tuple[float, List[ReadinessPillar], Dict[str, Any]]:
    total, breakdown = await calculate_composite_readiness(user_id, profile, target_role)
    updated_profile = await update_profile(user_id, {"readiness_score": total})
    return total, breakdown, updated_profile
