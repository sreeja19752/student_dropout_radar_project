
from pathlib import Path
import pandas as pd
import joblib

from sklearn.ensemble import RandomForestClassifier
from sklearn.impute import SimpleImputer
from sklearn.pipeline import Pipeline
from sklearn.model_selection import train_test_split
from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix
)


# Project folder paths
BASE_DIR = Path(__file__).resolve().parents[2]
DATA_PATH = BASE_DIR / "data" / "students.csv"
MODEL_DIR = BASE_DIR / "models"
MODEL_PATH = MODEL_DIR / "student_dropout_model.pkl"


def train_model():

    print("Loading student dataset...")

    if not DATA_PATH.exists():
        raise FileNotFoundError("students.csv not found in data folder.")

    df = pd.read_csv(DATA_PATH)

    # Separate input features and target
    X = df.drop(columns=["target", "student_name"], errors="ignore")
    y = df["target"]

    X = X.select_dtypes(include=["number"])

    if X.empty:
        raise ValueError("No numeric features found.")

    print("Training Random Forest model...")

    X_train, X_test, y_train, y_test = train_test_split(
        X,
        y,
        test_size=0.2,
        random_state=42,
        stratify=y
    )

    model = Pipeline([
        ("imputer", SimpleImputer(strategy="median")),
        ("classifier", RandomForestClassifier(
            n_estimators=200,
            random_state=42,
            class_weight="balanced"
        ))
    ])

    model.fit(X_train, y_train)

    # Probability adjustment experiments
    probabilities = model.predict_proba(X_test)
    classes = model.classes_

    enrolled_index = list(classes).index("Enrolled")

    print("\nPROBABILITY ADJUSTMENT EXPERIMENTS")

    for factor in [1.0, 1.5, 2.0, 3.0]:

        adjusted_probabilities = probabilities.copy()

        adjusted_probabilities[:, enrolled_index] *= factor

        predictions = classes[
            adjusted_probabilities.argmax(axis=1)
        ]

        print(f"\nEnrolled probability factor: {factor}")

        print(
            "Accuracy:",
            round(accuracy_score(y_test, predictions) * 100, 2),
            "%"
        )

        print(classification_report(
            y_test,
            predictions,
            zero_division=0
        ))

        print("Confusion Matrix:")

        print(confusion_matrix(
            y_test,
            predictions,
            labels=["Dropout", "Enrolled", "Graduate"]
        ))

    # Evaluate and save the original trained model
    predictions = model.predict(X_test)

    accuracy = accuracy_score(y_test, predictions)

    print("\nMODEL TRAINING COMPLETED!")
    print("Original Model Accuracy:", round(accuracy * 100, 2), "%")

    print("\nOriginal Classification Report:")

    print(classification_report(
        y_test,
        predictions,
        zero_division=0
    ))

    print("\nOriginal Confusion Matrix:")

    print(confusion_matrix(
        y_test,
        predictions,
        labels=["Dropout", "Enrolled", "Graduate"]
    ))

    MODEL_DIR.mkdir(exist_ok=True)

    joblib.dump({
        "model": model,
        "features": list(X.columns)
    }, MODEL_PATH)

    print("\nModel saved successfully:", MODEL_PATH)

    return model


def load_model():

    if not MODEL_PATH.exists():
        train_model()

    saved_data = joblib.load(MODEL_PATH)

    return saved_data


def predict_student(student_data):

    saved_data = load_model()

    model = saved_data["model"]
    features = saved_data["features"]

    input_df = pd.DataFrame([student_data])

    input_df = input_df.reindex(columns=features)

    prediction = model.predict(input_df)[0]

    probabilities = model.predict_proba(input_df)[0]

    probability_result = {
        str(label): round(float(probability) * 100, 2)
        for label, probability in zip(
            model.classes_,
            probabilities
        )
    }

    return {
        "predicted_outcome": str(prediction),
        "probabilities": probability_result
    }
