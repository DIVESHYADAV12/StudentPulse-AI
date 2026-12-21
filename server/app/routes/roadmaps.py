from fastapi import APIRouter, Depends, HTTPException
from typing import Dict, Any
from app.core.dependencies import get_current_user
from app.database import get_or_create_profile
from app.services.roadmap_service import get_evaluated_roadmaps, get_evaluated_roadmap_by_id

router = APIRouter(prefix="/api/v1/roadmaps", tags=["Industry IT Roadmaps"])


@router.get("")
async def list_industry_roadmaps(current_user: Dict[str, Any] = Depends(get_current_user)):
    profile = await get_or_create_profile(current_user["id"])
    return get_evaluated_roadmaps(profile)


@router.get("/{roadmap_id}")
async def get_industry_roadmap_detail(
    roadmap_id: str,
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    profile = await get_or_create_profile(current_user["id"])
    result = get_evaluated_roadmap_by_id(roadmap_id, profile)
    if not result:
        raise HTTPException(status_code=404, detail="Roadmap not found")
    return result
