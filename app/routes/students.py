
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import StudentRecord

router = APIRouter(
    prefix="/api/students",
    tags=["Students"]
)


# GET ALL STUDENTS
@router.get("")
def get_students(db: Session = Depends(get_db)):

    students = db.query(StudentRecord).order_by(
        StudentRecord.id
    ).all()

    return [
        {
            "id": student.id,
            "student_name": student.student_name,
            "attendance_percentage": student.attendance_percentage,
            "age_at_enrollment": student.age_at_enrollment,
            "target": student.target
        }
        for student in students
    ]


# GET COMPLETE STUDENT PROFILE
@router.get("/{student_id}")
def get_student(student_id: int, db: Session = Depends(get_db)):

    student = db.query(StudentRecord).filter(
        StudentRecord.id == student_id
    ).first()

    if student is None:
        raise HTTPException(
            status_code=404,
            detail="Student not found"
        )

    return {
        "id": student.id,
        "student_name": student.student_name,
        "attendance_percentage": student.attendance_percentage,
        "age_at_enrollment": student.age_at_enrollment,
        "target": student.target,

        "academic_details": {
            "course": student.course,
            "admission_grade": student.admission_grade,
            "previous_qualification_grade": student.previous_qualification_grade,

            "first_semester": {
                "enrolled": student.curricular_units_1st_sem_enrolled,
                "evaluations": student.curricular_units_1st_sem_evaluations,
                "approved": student.curricular_units_1st_sem_approved,
                "grade": student.curricular_units_1st_sem_grade
            },

            "second_semester": {
                "enrolled": student.curricular_units_2nd_sem_enrolled,
                "evaluations": student.curricular_units_2nd_sem_evaluations,
                "approved": student.curricular_units_2nd_sem_approved,
                "grade": student.curricular_units_2nd_sem_grade
            }
        },

        "personal_details": {
            "gender": student.gender,
            "marital_status": student.marital_status,
            "age_at_enrollment": student.age_at_enrollment,
            "scholarship_holder": student.scholarship_holder,
            "tuition_fees_up_to_date": student.tuition_fees_up_to_date,
            "debtor": student.debtor
        }
    }
