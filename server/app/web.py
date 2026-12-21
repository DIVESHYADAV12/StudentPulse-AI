"""Serve the compiled React application from the same origin as the API."""
from pathlib import Path

from fastapi import HTTPException
from fastapi.responses import FileResponse


def mount_frontend(app, directory: Path):
    root = directory.resolve()
    index = root / "index.html"
    if not index.is_file():
        raise RuntimeError("Frontend build missing. Build client/dist before enabling SERVE_FRONTEND.")

    # Register after API routes. Unknown API endpoints must never return SPA HTML.
    @app.get("/{path:path}", include_in_schema=False)
    async def frontend(path: str):
        if path.split("/", 1)[0] in {"api", "docs", "redoc", "openapi.json"}:
            raise HTTPException(status_code=404, detail="Not found")
        candidate = (root / path).resolve()
        if not candidate.is_relative_to(root):
            raise HTTPException(status_code=404, detail="Not found")
        if candidate.is_file():
            cache = "public, max-age=31536000, immutable" if path.startswith("assets/") else "no-cache"
            return FileResponse(candidate, headers={"Cache-Control": cache})
        if path.startswith("assets/") or Path(path).suffix:
            raise HTTPException(status_code=404, detail="Not found")
        return FileResponse(index, headers={"Cache-Control": "no-cache"})
