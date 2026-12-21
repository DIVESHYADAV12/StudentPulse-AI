import json
import asyncio
import time
from collections import OrderedDict
import logging
from typing import Dict, Any, List
from app.config import settings
from app.models.ai_responses import AnalysisAdvice
from app.services.ai_client import AIUnavailable, gemini_json
from app.models.analysis import (
    SkillGapAnalysisResponse,
    AnalyzedSkill,
    RoleBenchmark,
)
from app.services.benchmark_service import get_benchmark_by_title_or_id
from app.services.readiness_service import _skill_matches_project
import uuid
from datetime import datetime

logger = logging.getLogger("studentpulse.ai")


_advice_cache = OrderedDict()
_analysis_lock = asyncio.Lock()


async def _cached_advice(profile, role, prompt):
    # Include owner + evidence, but not changing timestamps/readiness fields.
    key = json.dumps({"user_id": profile.get("user_id"), "role": role,
                      "skills": profile.get("skills", []), "projects": profile.get("projects", [])},
                     sort_keys=True, default=str)
    try:
        async with asyncio.timeout(settings.AI_REQUEST_TIMEOUT_SECONDS):
            async with _analysis_lock:
                cached = _advice_cache.get(key)
                if cached and cached[0] > time.monotonic():
                    _advice_cache.move_to_end(key)
                    return cached[1]
                advice = await gemini_json(prompt, AnalysisAdvice)
                _advice_cache[key] = (time.monotonic() + settings.AI_ANALYSIS_CACHE_SECONDS, advice)
                _advice_cache.move_to_end(key)
                while len(_advice_cache) > 128:
                    _advice_cache.popitem(last=False)
                return advice
    except TimeoutError:
        raise AIUnavailable('ai_timeout') from None


async def analyze_skill_gap(profile: Dict[str, Any], target_role: str) -> SkillGapAnalysisResponse:
    """
    Evaluates a student's profile (skills + project tech-stack evidence) against an
    industry benchmark role. Uses Gemini Flash if configured, or deterministic fallback.
    """
    benchmark: RoleBenchmark = get_benchmark_by_title_or_id(target_role)

    student_skills = profile.get("skills", [])
    student_projects = profile.get("projects", [])

    student_skill_map = {
        s.get("name", "").strip().lower(): s.get("proficiency", "intermediate")
        for s in student_skills
    }

    analyzed_skills: List[AnalyzedSkill] = []
    matched_count = 0
    total_weight = 0.0
    earned_weight = 0.0

    weight_map = {"critical": 3.0, "important": 2.0, "bonus": 1.0}
    proficiency_multiplier = {"beginner": 0.55, "intermediate": 0.85, "advanced": 1.0}

    for req in benchmark.core_skills:
        req_name_lower = req.name.strip().lower()
        w = weight_map.get(req.importance, 2.0)
        total_weight += w

        found = False
        matched_proficiency = None
        for s_name, prof in student_skill_map.items():
            if s_name == req_name_lower or s_name in req_name_lower or req_name_lower in s_name:
                found = True
                matched_proficiency = prof
                break

        evidenced_projects = [
            p.get("title", "Project")
            for p in student_projects
            if _skill_matches_project(req.name, p.get("tech_stack", []))
        ]

        if found:
            matched_count += 1
            mult = proficiency_multiplier.get(matched_proficiency, 0.8)
            if evidenced_projects:
                mult = min(mult + 0.1, 1.0)
            earned_weight += w * mult

            rec_msg = (
                f"Evidenced by project ({evidenced_projects[0]}). Keep sharpening advanced patterns."
                if evidenced_projects
                else f"Good proficiency in {req.name}. Reinforce by applying it in a portfolio project."
            )

            analyzed_skills.append(
                AnalyzedSkill(
                    name=req.name,
                    category=req.category,
                    status="matched" if mult >= 0.8 else "developing",
                    proficiency=matched_proficiency,
                    importance=req.importance,
                    recommendation=rec_msg,
                    evidenced_by_projects=evidenced_projects,
                )
            )
        else:
            if evidenced_projects:
                earned_weight += w * 0.4
                rec_msg = (
                    f"Detected in your project '{evidenced_projects[0]}', but not listed in your Skills Inventory. "
                    f"Add {req.name} to your Profile to claim full credit."
                )
            else:
                rec_msg = f"Crucial for {benchmark.role_title}. {req.description}"

            analyzed_skills.append(
                AnalyzedSkill(
                    name=req.name,
                    category=req.category,
                    status="missing",
                    proficiency=None,
                    importance=req.importance,
                    recommendation=rec_msg,
                    evidenced_by_projects=evidenced_projects,
                )
            )

    skill_score = (earned_weight / total_weight * 100) if total_weight > 0 else 0.0
    project_bonus = min(len(student_projects) * 5.0, 15.0)
    role_match_pct = min(round(skill_score + project_bonus, 1), 98.0)

    missing_count = len(benchmark.core_skills) - matched_count

    ai_notice = "Live AI is not configured. Showing your calculated skill assessment."
    if settings.GEMINI_API_KEY and len(settings.GEMINI_API_KEY) > 5:
        try:
            prompt = f"""
You are a senior tech hiring manager evaluating a college student for the role of '{benchmark.role_title}'.
Student Profile:
- Current Skills: {[s.get('name') for s in student_skills]}
- Projects Built: {[p.get('title') for p in student_projects]}
- Benchmark Required Skills: {[s.name for s in benchmark.core_skills]}
- Calculated Role Match: {role_match_pct}%

Provide a concise JSON response with:
1. "ai_summary": A motivating, realistic 2-sentence executive summary of their readiness.
2. "priority_action_items": An array of 3 specific technical action items they should do this month to close gaps.
3. "recommended_project_ideas": An array of 2 practical portfolio project ideas tailored to their missing skills.

Return ONLY raw valid JSON, no markdown backticks.
"""
            advice = await _cached_advice(profile, benchmark.role_title, prompt)
            ai_data = advice.model_dump()

            return SkillGapAnalysisResponse(
                id=str(uuid.uuid4())[:8],
                target_role=benchmark.role_title,
                readiness_percentage=role_match_pct,
                matched_skills_count=matched_count,
                missing_skills_count=missing_count,
                analyzed_skills=analyzed_skills,
                ai_generated=True,
                ai_summary=ai_data.get(
                    "ai_summary",
                    f"You currently match {matched_count} out of {len(benchmark.core_skills)} core skills for {benchmark.role_title}.",
                ),
                priority_action_items=ai_data.get(
                    "priority_action_items",
                    [
                        f"Bridge missing skills: {', '.join([s.name for s in analyzed_skills if s.status == 'missing'][:3])}",
                        "Build a capstone project demonstrating end-to-end implementation.",
                        "Practice technical interview explanations for core concepts.",
                    ],
                ),
                recommended_project_ideas=ai_data.get(
                    "recommended_project_ideas", benchmark.recommended_projects[:2]
                ),
                created_at=datetime.utcnow(),
            )
        except AIUnavailable as exc:
            ai_notice = exc.message + " Showing your calculated skill assessment."
            logger.warning("Live skill advice unavailable: %s", exc.code)

    missing_all = [s.name for s in analyzed_skills if s.status == "missing"]
    missing_str = ", ".join(missing_all) if missing_all else "advanced tooling and cloud practices"

    summary = (
        f"You match {matched_count} out of {len(benchmark.core_skills)} core requirements for {benchmark.role_title}. "
        f"Your strongest leverage will come from closing gaps in {missing_str}."
    )

    action_items = [
        f"Prioritize mastering {missing_str} through hands-on project work.",
        "Deepen proficiency in existing tools from Intermediate to Advanced with automated tests.",
        "Document and publish your projects with clear GitHub READMEs and live links.",
    ]

    return SkillGapAnalysisResponse(
        id=str(uuid.uuid4())[:8],
        target_role=benchmark.role_title,
        readiness_percentage=role_match_pct,
        matched_skills_count=matched_count,
        missing_skills_count=missing_count,
        analyzed_skills=analyzed_skills,
        ai_summary=summary,
        ai_generated=False,
        ai_notice=ai_notice,
        priority_action_items=action_items,
        recommended_project_ideas=benchmark.recommended_projects,
        created_at=datetime.utcnow(),
    )
