from pydantic_settings import BaseSettings, SettingsConfigDict
from pydantic import model_validator
from typing import List
import os

class Settings(BaseSettings):
    PORT: int = 8005
    ENVIRONMENT: str = "development"
    SERVE_FRONTEND: bool = False
    FRONTEND_DIST: str = ""
    ENABLE_DEMO_ACCOUNT: bool = True
    CORS_ORIGINS: str = "http://localhost:5173,http://localhost:3000,http://127.0.0.1:5173"
    
    # PostgreSQL: leave empty only for temporary local development.
    DATABASE_URL: str = ""
    
    # JWT Auth
    JWT_SECRET: str = "dev-secret-key-studentpulse-ai-super-secure-token-2026"
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440 # 24 hours
    
    # Gemini AI
    GEMINI_API_KEY: str = ""
    GEMINI_MODEL: str = "gemini-2.5-flash"

    # Groq AI (Used for Interview Prep and Career Mentor)
    GROQ_API_KEY: str = ""
    GROQ_MODEL: str = "qwen/qwen3.8-27b"
    AI_REQUEST_TIMEOUT_SECONDS: float = 25.0
    AI_ANALYSIS_CACHE_SECONDS: int = 300

    # Optional server-only token for public GitHub API requests.
    GITHUB_TOKEN: str = ""

    model_config = SettingsConfigDict(
        env_file=os.path.join(os.path.dirname(os.path.dirname(__file__)), ".env"),
        env_file_encoding="utf-8",
        extra="ignore"
    )

    @model_validator(mode="after")
    def validate_production(self):
        if self.ENVIRONMENT.lower() == "production":
            if not self.DATABASE_URL:
                raise ValueError("Production requires DATABASE_URL for persistent storage")
            if len(self.JWT_SECRET) < 32 or self.JWT_SECRET.startswith("dev-secret-key-"):
                raise ValueError("Production requires a unique JWT_SECRET of at least 32 characters")
        return self

    @property
    def cors_origin_list(self) -> List[str]:
        return [origin.strip() for origin in self.CORS_ORIGINS.split(",") if origin.strip()]

settings = Settings()
