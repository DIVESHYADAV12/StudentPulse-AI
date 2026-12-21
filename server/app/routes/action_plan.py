from fastapi import APIRouter, HTTPException, Depends
from app.models.action_plan import ActionPlan, TaskToggleRequest, CustomTaskCreate, PlanTask
from app.core.dependencies import get_current_user
from app.database import get_or_create_profile, store
from app.services.action_plan_service import generate_action_plan, recalculate_plan_progress
from app.services.readiness_service import sync_composite_readiness
from typing import Dict, Any
import uuid

router = APIRouter(prefix="/api/v1/action-plan", tags=["Personalized Action Plan"])


async def _save_plan(user_id: str, plan: ActionPlan) -> ActionPlan:
    updated_dict = plan.model_dump()
    updated_dict["user_id"] = user_id

    stored = await store.replace("action_plans", {"user_id": user_id}, updated_dict)
    plan.id = stored["id"]

    profile = await get_or_create_profile(user_id)
    await sync_composite_readiness(user_id, profile)
    return plan


@router.get("/current", response_model=ActionPlan)
async def get_current_plan(current_user: Dict[str, Any] = Depends(get_current_user)):
    user_id = current_user["id"]
    profile = await get_or_create_profile(user_id)
    target_role = profile.get("target_roles", ["Full-Stack Developer"])[0]

    plan_dict = await store.find_one("action_plans", {"user_id": user_id})
    if plan_dict:
        return ActionPlan(**plan_dict)
    new_plan = generate_action_plan(user_id, profile, target_role)
    stored = await store.replace("action_plans", {"user_id": user_id}, new_plan.model_dump())
    return ActionPlan(**stored)


@router.post("/generate", response_model=ActionPlan)
async def regenerate_plan(current_user: Dict[str, Any] = Depends(get_current_user)):
    user_id = current_user["id"]
    profile = await get_or_create_profile(user_id)
    target_role = profile.get("target_roles", ["Full-Stack Developer"])[0]

    new_plan = generate_action_plan(user_id, profile, target_role)
    return await _save_plan(user_id, new_plan)


@router.post("/tasks", response_model=ActionPlan)
async def add_custom_task(
    payload: CustomTaskCreate,
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    user_id = current_user["id"]
    active_plan = await get_current_plan(current_user)

    if not active_plan.weeks:
        raise HTTPException(status_code=400, detail="Action plan has no weeks")

    target_week = next(
        (w for w in active_plan.weeks if w.week_number == payload.week_number),
        active_plan.weeks[0],
    )

    # Avoid duplicate custom tasks for the same skill_name
    if payload.skill_name:
        skill_lower = payload.skill_name.strip().lower()
        for w in active_plan.weeks:
            for t in w.tasks:
                if t.is_custom and t.skill_name and t.skill_name.strip().lower() == skill_lower:
                    return active_plan

    new_task = PlanTask(
        id=str(uuid.uuid4())[:8],
        title=payload.title.strip(),
        category=payload.category if payload.category in ("theory", "project", "practice", "interview") else "practice",
        description=payload.description,
        resource_url=payload.resource_url,
        skill_name=payload.skill_name.strip() if payload.skill_name else None,
        is_custom=True,
        estimated_minutes=payload.estimated_minutes,
        is_completed=False,
        points=payload.points,
    )
    target_week.tasks.append(new_task)

    updated_plan = recalculate_plan_progress(active_plan)
    return await _save_plan(user_id, updated_plan)


@router.patch("/tasks/{task_id}", response_model=ActionPlan)
async def toggle_task(
    task_id: str,
    payload: TaskToggleRequest,
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    user_id = current_user["id"]
    active_plan = await get_current_plan(current_user)

    found = False
    for week in active_plan.weeks:
        for task in week.tasks:
            if task.id == task_id:
                task.is_completed = payload.is_completed
                found = True
                break
        if found:
            break

    if not found:
        raise HTTPException(status_code=404, detail="Task not found in active action plan")

    updated_plan = recalculate_plan_progress(active_plan)
    return await _save_plan(user_id, updated_plan)


@router.delete("/tasks/{task_id}", response_model=ActionPlan)
async def delete_custom_task(
    task_id: str,
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    user_id = current_user["id"]
    active_plan = await get_current_plan(current_user)

    removed = False
    for week in active_plan.weeks:
        before = len(week.tasks)
        week.tasks = [t for t in week.tasks if t.id != task_id]
        if len(week.tasks) < before:
            removed = True
            break

    if not removed:
        raise HTTPException(status_code=404, detail="Task not found in active action plan")

    updated_plan = recalculate_plan_progress(active_plan)
    return await _save_plan(user_id, updated_plan)
