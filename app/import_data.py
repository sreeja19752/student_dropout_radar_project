
from pathlib import Path
import pandas as pd
from sqlalchemy import inspect, text
from app.database import engine
from app import models


def import_students():

    csv_path = (
        Path(__file__).resolve().parent.parent
        / "data"
        / "students.csv"
    )

    if not csv_path.exists():
        print("ERROR: students.csv not found!")
        return

    df = pd.read_csv(csv_path)

    expected_columns = [
        column.name
        for column in models.StudentRecord.__table__.columns
        if column.name != "id"
    ]

    missing = set(expected_columns) - set(df.columns)

    if missing:
        print("ERROR: Missing CSV columns:", missing)
        return

    if not inspect(engine).has_table("student_records"):
        print("ERROR: student_records table does not exist.")
        print("Start FastAPI once to create the table.")
        return

    with engine.connect() as connection:
        count = connection.execute(
            text("SELECT COUNT(*) FROM student_records")
        ).scalar()

    if count > 0:
        print(f"Database already contains {count} records.")
        print("Import skipped to avoid duplicates.")
        return

    df = df[expected_columns]

    df.to_sql(
        name="student_records",
        con=engine,
        if_exists="append",
        index=False,
        chunksize=500
    )

    print("Student dataset imported successfully!")
    print("Total records imported:", len(df))


if __name__ == "__main__":
    import_students()
