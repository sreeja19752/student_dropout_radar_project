
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import StudentRecord

router = APIRouter(
    prefix="/api/dashboard",
    tags=["Dashboard"]
)


@router.get("")
def get_dashboard_stats(db: Session = Depends(get_db)):

    total_students = db.query(StudentRecord).count()

    dropout_students = db.query(StudentRecord).filter(
        StudentRecord.target == "Dropout"
    ).count()

    enrolled_students = db.query(StudentRecord).filter(
        StudentRecord.target == "Enrolled"
    ).count()

    graduate_students = db.query(StudentRecord).filter(
        StudentRecord.target == "Graduate"
    ).count()

    return {
        "total_students": total_students,
        "dropout_students": dropout_students,
        "enrolled_students": enrolled_students,
        "graduate_students": graduate_students
    }
