from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from sqlalchemy import inspect, text

from app.api.endpoints import ai, auth, campaigns, organization, public, reports, templates, users
from app.core.config import settings
from app.db.seed import seed_database
from app.db.session import Base, SessionLocal, engine


def _ensure_incremental_columns() -> None:
    """Idempotently add new columns to existing SQLite tables on startup."""
    inspector = inspect(engine)
    existing_tables = set(inspector.get_table_names())
    migrations = [
        ("users", "hierarchy_level", "VARCHAR(50) DEFAULT ''"),
        ("survey_responses", "assignment_id", "INTEGER REFERENCES evaluation_assignments(id) ON DELETE SET NULL"),
    ]
    with engine.begin() as conn:
        for table, column, col_def in migrations:
            if table not in existing_tables:
                continue
            cols = {c["name"] for c in inspector.get_columns(table)}
            if column not in cols:
                conn.execute(text(f"ALTER TABLE {table} ADD COLUMN {column} {col_def}"))


@asynccontextmanager
async def lifespan(_: FastAPI):
    Base.metadata.create_all(bind=engine)
    _ensure_incremental_columns()
    db = SessionLocal()
    try:
        seed_database(db)
    finally:
        db.close()
    yield


app = FastAPI(
    title="Estrella Guía — Plataforma de Clima Laboral y Evaluación 180°/360°",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
def health():
    return {"status": "ok", "ai_enabled": settings.ai_enabled}


app.include_router(auth.router)
app.include_router(organization.router)
app.include_router(users.router)
app.include_router(templates.router)
app.include_router(ai.router)
app.include_router(campaigns.router)
app.include_router(public.router)
app.include_router(reports.router)

# Optional static frontend mount for Docker single-container deployments
_FRONTEND_DIST = Path(__file__).resolve().parents[2] / "frontend" / "dist"
if _FRONTEND_DIST.is_dir():
    assets_dir = _FRONTEND_DIST / "assets"
    if assets_dir.is_dir():
        app.mount("/assets", StaticFiles(directory=str(assets_dir)), name="assets")

    @app.get("/{full_path:path}")
    def serve_spa(full_path: str):
        candidate = _FRONTEND_DIST / full_path
        if full_path and candidate.is_file():
            return FileResponse(str(candidate))
        return FileResponse(str(_FRONTEND_DIST / "index.html"))
