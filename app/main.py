
from fastapi import FastAPI, Depends
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from sqlalchemy.orm import Session
from sqlalchemy import text
from pathlib import Path

from app.database import engine, Base, get_db, SessionLocal
from app import models
from app.routes.prediction import router as prediction_router
from app.routes.dashboard import router as dashboard_router
from app.routes.students import router as students_router
from app.routes.risk_analysis import router as risk_analysis_router

app = FastAPI(
    title="Student Dropout Radar",
    description="AI-powered Student Dropout Prediction System",
    version="1.0.0",
    telemetry={"logs": False}
)


# Create database tables
@app.on_event("startup")
def startup():
    Base.metadata.create_all(bind=engine)

    # Seed the database from the bundled CSV only when it is empty.
    # Existing production records are never overwritten.
    try:
        from app.models import StudentRecord
        from app.import_data import import_students
        with SessionLocal() as db:
            has_records = db.query(StudentRecord).first() is not None
        if not has_records:
            import_students()
    except Exception as exc:
        # Keep the web process available so deployment logs can be inspected.
        print(f"Initial student-data import skipped/failed: {exc}")


# Connect frontend files
BASE_DIR = Path(__file__).resolve().parent

app.mount(
    "/static",
    StaticFiles(directory=BASE_DIR / "static"),
    name="static"
)


# Connect API routes
app.include_router(prediction_router)
app.include_router(dashboard_router)
app.include_router(students_router)
app.include_router(risk_analysis_router)


# Display dashboard homepage
@app.get("/")
def home():
    return FileResponse(BASE_DIR / "static" / "index.html")


@app.get("/api/health")
def health_check(db: Session = Depends(get_db)):
    db.execute(text("SELECT 1"))

    return {
        "status": "healthy",
        "backend": "FastAPI",
        "database": "MySQL connected"
    }


@app.get("/api")
def api_home():
    return {
        "project": "Student Dropout Radar",
        "message": "API is working successfully"
    }
