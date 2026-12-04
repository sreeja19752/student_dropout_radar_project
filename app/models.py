
from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey
from sqlalchemy.sql import func
from app.database import Base


class StudentRecord(Base):
    __tablename__ = "student_records"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)

    student_name = Column(String(100))
    attendance_percentage = Column(Float)

    marital_status = Column(Integer)
    application_mode = Column(Integer)
    application_order = Column(Integer)
    course = Column(Integer)
    daytime_evening_attendance = Column(Integer)

    previous_qualification_grade = Column(Float)
    admission_grade = Column(Float)

    displaced = Column(Integer)
    educational_special_needs = Column(Integer)
    debtor = Column(Integer)
    tuition_fees_up_to_date = Column(Integer)
    gender = Column(Integer)
    scholarship_holder = Column(Integer)
    age_at_enrollment = Column(Integer)
    international = Column(Integer)

    curricular_units_1st_sem_enrolled = Column(Integer)
    curricular_units_1st_sem_evaluations = Column(Integer)
    curricular_units_1st_sem_approved = Column(Integer)
    curricular_units_1st_sem_grade = Column(Float)

    curricular_units_2nd_sem_enrolled = Column(Integer)
    curricular_units_2nd_sem_evaluations = Column(Integer)
    curricular_units_2nd_sem_approved = Column(Integer)
    curricular_units_2nd_sem_grade = Column(Float)

    unemployment_rate = Column(Float)
    inflation_rate = Column(Float)
    gdp = Column(Float)

    target = Column(String(30))


class PredictionHistory(Base):
    __tablename__ = "prediction_history"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)

    student_id = Column(
        Integer,
        ForeignKey("student_records.id"),
        nullable=False
    )

    predicted_outcome = Column(String(30), nullable=False)
    dropout_probability = Column(Float)
    enrolled_probability = Column(Float)
    graduate_probability = Column(Float)

    created_at = Column(DateTime, server_default=func.now())
