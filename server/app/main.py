from fastapi import FastAPI
from fastapi.responses import JSONResponse
from pathlib import Path
from app.web import mount_frontend
from app.services.ai_client import AIUnavailable
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
from app.config import settings
from app.database import connect_database, close_database, is_db_connected
from app.routes import auth, profile, skill_gap, dashboard, action_plan, interview, mentor, quiz, roadmaps
import logging

# Configure Logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s"
)
logger = logging.getLogger("studentpulse")

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    logger.info("Starting StudentPulse AI Backend...")
    await connect_database()
    yield
    # Shutdown
    logger.info("Shutting down StudentPulse AI Backend...")
    await close_database()

app = FastAPI(
    title="StudentPulse AI API",
    description="Your AI-Powered Career Readiness Companion API",
    version="1.0.0",
    lifespan=lifespan
)

@app.exception_handler(AIUnavailable)
async def ai_unavailable_handler(request, exc: AIUnavailable):
    headers = {"Retry-After": str(exc.retry_after)} if exc.retry_after else {}
    return JSONResponse(status_code=503, headers=headers, content={
        "detail": exc.message, "code": exc.code, "retry_after": exc.retry_after,
    })

# CORS Middleware for React Frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include All Routers
app.include_router(auth.router)
app.include_router(profile.router)
app.include_router(skill_gap.router)
app.include_router(dashboard.router)
app.include_router(action_plan.router)
app.include_router(interview.router)
app.include_router(mentor.router)
app.include_router(quiz.router)
app.include_router(roadmaps.router)

@app.get("/api/health")
async def health_check():
    return {
        "status": "healthy",
        "database_connected": is_db_connected(),
        "database_backend": "postgresql" if is_db_connected() else "memory",
        "gemini_api_configured": bool(settings.GEMINI_API_KEY),
        "environment": settings.ENVIRONMENT
    }


if settings.SERVE_FRONTEND:
    directory = Path(settings.FRONTEND_DIST) if settings.FRONTEND_DIST else Path(__file__).resolve().parents[2] / "client" / "dist"
    mount_frontend(app, directory)
else:
    @app.get("/")
    async def root():
        return {
            "message": "Welcome to StudentPulse AI API",
            "version": "1.0.0",
            "status": "online",
            "docs_url": "/docs"
        }
