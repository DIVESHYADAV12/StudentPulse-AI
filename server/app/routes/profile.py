from fastapi import APIRouter, HTTPException, status, Depends, UploadFile, File, Form
from app.models.profile import (
    StudentProfile,
    ProfileUpdate,
    ProjectCreate,
    GitHubSyncRequest,
    GitHubSyncResponse,
    ImportGitHubProjectsRequest,
    ResumeTextRequest,
)
from app.core.dependencies import get_current_user
from app.database import get_or_create_profile, update_profile, store
from app.services.github_service import fetch_github_profile, GitHubUnavailable, normalize_github_username
from app.services.ai_service import analyze_skill_gap
from app.services.readiness_service import sync_composite_readiness
from app.services.resume_service import extract_text_from_upload, parse_resume_evidence
from typing import Dict, Any, Optional
from datetime import datetime
import uuid

router = APIRouter(prefix="/api/v1/profile", tags=["Student Profile"])


async def _fetch_github_or_error(username: str, user_id: Optional[str] = None):
    try:
        return await fetch_github_profile(username)
    except GitHubUnavailable as error:
        if user_id and error.reason == "rate_limited":
            saved = await get_or_create_profile(user_id)
            requested = normalize_github_username(username)
            if requested and (saved.get("github_username") or "").casefold() == requested.casefold() and saved.get("github_repos"):
                return GitHubSyncResponse(
                    username=saved["github_username"],
                    public_repos=len(saved["github_repos"]),
                    repositories=saved["github_repos"],
                    top_languages=list(dict.fromkeys(r["language"] for r in saved["github_repos"] if r.get("language")))[:6],
                    detected_skills=sorted({t for r in saved["github_repos"] for t in r.get("tech_stack", [])})[:25],
                    sync_status="saved",
                    retry_after=error.retry_after,
                    notice=f"GitHub is rate limited. Showing your previously saved repositories; no fresh sync was performed. Try again in {error.retry_after} seconds.",
                )
        detail = (f"GitHub's request limit has been reached. Try again in {error.retry_after} seconds. Your saved repositories have been preserved."
                  if error.reason == "rate_limited" else
                  "The server's GitHub token is invalid. Please ask the app owner to update GITHUB_TOKEN."
                  if error.reason == "token_invalid" else
                  "GitHub could not be reached. Please try again later. Your saved repositories have been preserved.")
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=detail,
            headers={"Retry-After": str(error.retry_after)} if error.retry_after else None,
        ) from None


@router.get("", response_model=StudentProfile)
async def get_my_profile(current_user: Dict[str, Any] = Depends(get_current_user)):
    profile = await get_or_create_profile(current_user["id"])
    return profile


@router.put("", response_model=StudentProfile)
async def update_my_profile(
    profile_data: ProfileUpdate,
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    update_fields = {}
    if profile_data.education is not None:
        update_fields["education"] = profile_data.education.model_dump()
    if profile_data.skills is not None:
        update_fields["skills"] = [s.model_dump() for s in profile_data.skills]
    if profile_data.target_roles is not None:
        update_fields["target_roles"] = profile_data.target_roles
    if profile_data.github_username is not None:
        update_fields["github_username"] = profile_data.github_username
    if profile_data.github_repos is not None:
        update_fields["github_repos"] = [r.model_dump() for r in profile_data.github_repos]
    if profile_data.certifications is not None:
        update_fields["certifications"] = profile_data.certifications

    updated = await update_profile(current_user["id"], update_fields)

    target_role = updated.get("target_roles", ["Full-Stack Developer"])[0]
    analysis = await analyze_skill_gap(updated, target_role)

    analysis_dict = analysis.model_dump()
    analysis_dict["user_id"] = current_user["id"]
    analysis_dict["created_at"] = datetime.utcnow()

    await store.insert("skill_analyses", analysis_dict)

    _, _, updated = await sync_composite_readiness(current_user["id"], updated, target_role)
    return updated


async def _apply_resume_evidence(
    user_id: str,
    text: str,
    filename: str,
    auto_add_skills: bool = True,
) -> Dict[str, Any]:
    parsed = parse_resume_evidence(text)
    profile = await get_or_create_profile(user_id)

    existing_skills = list(profile.get("skills", []))
    existing_lower = {s.get("name", "").strip().lower() for s in existing_skills}

    added_to_profile = []
    if auto_add_skills:
        for item in parsed["skill_objects"]:
            if item["name"].lower() not in existing_lower:
                existing_skills.append(
                    {
                        "name": item["name"],
                        "category": item["category"],
                        "proficiency": "intermediate",
                    }
                )
                existing_lower.add(item["name"].lower())
                added_to_profile.append(item["name"])

    existing_certs = list(profile.get("certifications", []))
    for cert in parsed["detected_certifications"]:
        if cert not in existing_certs:
            existing_certs.append(cert)

    update_fields = {
        "resume_filename": filename,
        "resume_skills": parsed["detected_skills"],
        "certifications": existing_certs,
        "resume_updated_at": datetime.utcnow(),
    }
    if auto_add_skills:
        update_fields["skills"] = existing_skills

    updated = await update_profile(user_id, update_fields)
    target_role = (updated.get("target_roles") or ["Full-Stack Developer"])[0]
    _, _, updated = await sync_composite_readiness(user_id, updated, target_role)

    return {
        "profile": updated,
        "parsed": {
            "filename": filename,
            "detected_skills": parsed["detected_skills"],
            "added_skills": added_to_profile,
            "detected_certifications": parsed["detected_certifications"],
        },
    }


@router.post("/upload-resume")
async def upload_resume_file(
    file: Optional[UploadFile] = File(None),
    resume_text: Optional[str] = Form(None),
    auto_add_skills: bool = Form(True),
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    extracted = ""
    filename = "resume.txt"

    if file is not None:
        raw_bytes = await file.read()
        if not raw_bytes:
            raise HTTPException(status_code=400, detail="Uploaded resume file is empty.")
        filename = file.filename or "resume.pdf"
        extracted = extract_text_from_upload(raw_bytes, filename)
    elif resume_text:
        extracted = resume_text.strip()
        filename = "pasted-resume.txt"

    if not extracted or len(extracted) < 15:
        raise HTTPException(
            status_code=400,
            detail="Could not extract readable text from the resume. Try a text-based PDF, .txt file, or paste your resume text.",
        )

    return await _apply_resume_evidence(current_user["id"], extracted, filename, auto_add_skills)


@router.post("/parse-resume-text")
async def parse_resume_text_endpoint(
    payload: ResumeTextRequest,
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    return await _apply_resume_evidence(
        current_user["id"],
        payload.resume_text,
        payload.filename,
        payload.auto_add_skills,
    )


@router.post("/projects", response_model=StudentProfile)
async def add_project(
    project_in: ProjectCreate,
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    profile = await get_or_create_profile(current_user["id"])
    new_project = project_in.model_dump()
    new_project["id"] = str(uuid.uuid4())[:8]

    projects = profile.get("projects", [])
    projects.append(new_project)

    updated = await update_profile(current_user["id"], {"projects": projects})
    target_role = updated.get("target_roles", ["Full-Stack Developer"])[0]
    _, _, updated = await sync_composite_readiness(current_user["id"], updated, target_role)
    return updated


@router.delete("/projects/{project_id}", response_model=StudentProfile)
async def delete_project(
    project_id: str,
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    profile = await get_or_create_profile(current_user["id"])
    projects = [p for p in profile.get("projects", []) if p.get("id") != project_id]

    updated = await update_profile(current_user["id"], {"projects": projects})
    target_role = updated.get("target_roles", ["Full-Stack Developer"])[0]
    _, _, updated = await sync_composite_readiness(current_user["id"], updated, target_role)
    return updated


@router.post("/sync-github", response_model=GitHubSyncResponse)
async def sync_github(
    payload: GitHubSyncRequest,
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    github_data = await _fetch_github_or_error(payload.username, current_user["id"])
    if not github_data:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"GitHub profile for '{payload.username}' could not be found or accessed",
        )

    if github_data.sync_status == "saved":
        return github_data
    repo_dicts = [r.model_dump() for r in github_data.repositories]
    updated = await update_profile(
        current_user["id"],
        {
            "github_username": github_data.username,
            "github_repos": repo_dicts,
        },
    )
    await sync_composite_readiness(current_user["id"], updated)
    return github_data


@router.post("/import-github-projects", response_model=StudentProfile)
async def import_github_projects(
    payload: ImportGitHubProjectsRequest,
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    profile = await get_or_create_profile(current_user["id"])
    github_repos = profile.get("github_repos", [])

    if not github_repos and profile.get("github_username"):
        fetched = await _fetch_github_or_error(profile["github_username"])
        if fetched:
            github_repos = [r.model_dump() for r in fetched.repositories]
            await update_profile(current_user["id"], {"github_repos": github_repos})

    existing_project_urls = {p.get("github_url") for p in profile.get("projects", []) if p.get("github_url")}
    existing_project_titles = {p.get("title", "").strip().lower() for p in profile.get("projects", [])}
    selected_names = set(payload.repo_names) if payload.repo_names else None
    updated_projects = list(profile.get("projects", []))

    for repo in github_repos:
        repo_name = repo.get("name", "")
        if selected_names is not None and repo_name not in selected_names:
            continue

        html_url = repo.get("html_url")
        if html_url in existing_project_urls or repo_name.strip().lower() in existing_project_titles:
            continue

        title = repo_name.replace("-", " ").replace("_", " ").title()
        description = repo.get("description") or (
            f"Open-source repository built with {', '.join(repo.get('tech_stack', [])[:3]) or 'code'}."
        )
        tech_stack = repo.get("tech_stack", [])
        if not tech_stack and repo.get("language"):
            tech_stack = [repo["language"]]

        updated_projects.append(
            {
                "id": str(uuid.uuid4())[:8],
                "title": title,
                "description": description,
                "tech_stack": tech_stack,
                "github_url": html_url,
                "live_url": None,
            }
        )

    updated = await update_profile(current_user["id"], {"projects": updated_projects})
    target_role = updated.get("target_roles", ["Full-Stack Developer"])[0]
    _, _, updated = await sync_composite_readiness(current_user["id"], updated, target_role)
    return updated
