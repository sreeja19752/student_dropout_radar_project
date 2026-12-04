
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import StudentRecord, PredictionHistory
from app.services.ml_model import predict_student

router = APIRouter(
    prefix="/api/prediction",
    tags=["Prediction"]
)


@router.post("/{student_id}")
def predict_student_dropout(
    student_id: int,
    db: Session = Depends(get_db)
):
    # Find student in MySQL
    student = db.query(StudentRecord).filter(
        StudentRecord.id == student_id
    ).first()

    if student is None:
        raise HTTPException(
            status_code=404,
            detail="Student not found"
        )

    # Prepare student data for the ML model
    student_data = {
        column.name: getattr(student, column.name)
        for column in StudentRecord.__table__.columns
        if column.name not in ["id", "student_name", "target"]
        and getattr(student, column.name) is not None
    }

    try:
        result = predict_student(student_data)

        probabilities = result["probabilities"]

        dropout_probability = probabilities.get("Dropout", 0.0)
        enrolled_probability = probabilities.get("Enrolled", 0.0)
        graduate_probability = probabilities.get("Graduate", 0.0)

        # Save prediction in MySQL
        history = PredictionHistory(
            student_id=student.id,
            predicted_outcome=result["predicted_outcome"],
            dropout_probability=dropout_probability,
            enrolled_probability=enrolled_probability,
            graduate_probability=graduate_probability
        )

        db.add(history)
        db.commit()

        return {
            "student_id": student.id,
            "student_name": student.student_name,
            "predicted_outcome": result["predicted_outcome"],
            "dropout_probability": dropout_probability,
            "enrolled_probability": enrolled_probability,
            "graduate_probability": graduate_probability
        }

    except Exception as error:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail=f"Prediction failed: {str(error)}"
        )
