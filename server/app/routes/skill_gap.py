from fastapi import APIRouter, Depends
from app.models.analysis import (
    RoleBenchmark,
    SkillGapAnalysisRequest,
    SkillGapAnalysisResponse,
)
from app.core.dependencies import get_current_user
from app.database import get_or_create_profile, store
from app.services.benchmark_service import get_all_benchmarks
from app.services.ai_service import analyze_skill_gap
from app.services.readiness_service import sync_composite_readiness
from typing import Dict, Any, List
from datetime import datetime

router = APIRouter(prefix="/api/v1/skill-gap", tags=["Skill Gap Analyzer"])


@router.get("/benchmarks", response_model=List[RoleBenchmark])
async def list_benchmarks():
    return get_all_benchmarks()


@router.post("/analyze", response_model=SkillGapAnalysisResponse)
async def run_analysis(
    payload: SkillGapAnalysisRequest,
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    profile = await get_or_create_profile(current_user["id"])
    analysis = await analyze_skill_gap(profile, payload.target_role)

    analysis_dict = analysis.model_dump()
    analysis_dict["user_id"] = current_user["id"]
    analysis_dict["created_at"] = datetime.utcnow()

    await store.insert("skill_analyses", analysis_dict)

    await sync_composite_readiness(current_user["id"], profile, payload.target_role)
    return analysis


@router.get("/latest", response_model=SkillGapAnalysisResponse)
async def get_latest_analysis(current_user: Dict[str, Any] = Depends(get_current_user)):
    profile = await get_or_create_profile(current_user["id"])
    target_role = profile.get("target_roles", ["Full-Stack Developer"])[0]

    analysis = await analyze_skill_gap(profile, target_role)
    analysis_dict = analysis.model_dump()
    analysis_dict["user_id"] = current_user["id"]
    analysis_dict["created_at"] = datetime.utcnow()

    await store.insert("skill_analyses", analysis_dict)

    await sync_composite_readiness(current_user["id"], profile, target_role)
    return analysis
