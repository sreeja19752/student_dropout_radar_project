
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func

from app.database import get_db
from app.models import StudentRecord

router = APIRouter()


@router.get("/api/risk-analysis")
def get_risk_analysis(db: Session = Depends(get_db)):

    total_students = db.query(StudentRecord).count()

    dropout_students = (
        db.query(StudentRecord)
        .filter(StudentRecord.target == "Dropout")
        .count()
    )

    enrolled_students = (
        db.query(StudentRecord)
        .filter(StudentRecord.target == "Enrolled")
        .count()
    )

    graduate_students = (
        db.query(StudentRecord)
        .filter(StudentRecord.target == "Graduate")
        .count()
    )

    def percentage(value):
        if total_students == 0:
            return 0
        return round((value / total_students) * 100, 2)

    return {
        "total_students": total_students,
        "dropout_students": dropout_students,
        "enrolled_students": enrolled_students,
        "graduate_students": graduate_students,
        "dropout_percentage": percentage(dropout_students),
        "enrolled_percentage": percentage(enrolled_students),
        "graduate_percentage": percentage(graduate_students)
    }
