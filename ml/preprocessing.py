"""
Shared feature schema, data cleaning, and scikit-learn preprocessing pipeline
derived from ChurnPrediction.ipynb and Customer Churn (2).csv.
"""

from __future__ import annotations

from typing import Any

import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.impute import SimpleImputer
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

NUMERIC_FEATURES: list[str] = ["tenure", "MonthlyCharges", "TotalCharges"]

CATEGORICAL_FEATURES: list[str] = [
    "gender",
    "SeniorCitizen",
    "Partner",
    "Dependents",
    "PhoneService",
    "MultipleLines",
    "InternetService",
    "OnlineSecurity",
    "OnlineBackup",
    "DeviceProtection",
    "TechSupport",
    "StreamingTV",
    "StreamingMovies",
    "Contract",
    "PaperlessBilling",
    "PaymentMethod",
]

FEATURE_COLUMNS: list[str] = NUMERIC_FEATURES + CATEGORICAL_FEATURES
TARGET_COLUMN = "Churn"
ID_COLUMN = "customerID"

ALLOWED_CATEGORY_VALUES: dict[str, list[str]] = {
    "gender": ["Female", "Male"],
    "SeniorCitizen": ["No", "Yes"],
    "Partner": ["No", "Yes"],
    "Dependents": ["No", "Yes"],
    "PhoneService": ["No", "Yes"],
    "MultipleLines": ["No", "Yes", "No phone service"],
    "InternetService": ["DSL", "Fiber optic", "No"],
    "OnlineSecurity": ["No", "Yes", "No internet service"],
    "OnlineBackup": ["No", "Yes", "No internet service"],
    "DeviceProtection": ["No", "Yes", "No internet service"],
    "TechSupport": ["No", "Yes", "No internet service"],
    "StreamingTV": ["No", "Yes", "No internet service"],
    "StreamingMovies": ["No", "Yes", "No internet service"],
    "Contract": ["Month-to-month", "One year", "Two year"],
    "PaperlessBilling": ["No", "Yes"],
    "PaymentMethod": [
        "Electronic check",
        "Mailed check",
        "Bank transfer (automatic)",
        "Credit card (automatic)",
    ],
}


def normalize_senior_citizen(series: pd.Series) -> pd.Series:
    """Normalize SeniorCitizen values from 0/1 or string into 'No'/'Yes'."""
    def _map_val(v: Any) -> str:
        if pd.isna(v):
            return "No"
        s = str(v).strip()
        if s in {"1", "1.0", "Yes", "yes", "True", "true"}:
            return "Yes"
        return "No"

    return series.map(_map_val)


def clean_raw_dataframe(
    df: pd.DataFrame,
    *,
    drop_zero_tenure: bool = False,
    require_target: bool = True,
) -> pd.DataFrame:
    """
    Clean raw dataset rows following the original notebook logic while avoiding
    data leakage and handling edge cases safely for inference.
    """
    cleaned = df.copy()

    # Coerce TotalCharges from string/object to numeric (handles 11 blank rows)
    if "TotalCharges" in cleaned.columns:
        cleaned["TotalCharges"] = pd.to_numeric(cleaned["TotalCharges"], errors="coerce")

    if "tenure" in cleaned.columns:
        cleaned["tenure"] = pd.to_numeric(cleaned["tenure"], errors="coerce")

    if "MonthlyCharges" in cleaned.columns:
        cleaned["MonthlyCharges"] = pd.to_numeric(cleaned["MonthlyCharges"], errors="coerce")

    if drop_zero_tenure and "tenure" in cleaned.columns:
        # Mirrors notebook cell 15: drops the 11 rows with tenure == 0 / NaN TotalCharges
        cleaned = cleaned[cleaned["tenure"] != 0].copy()
        cleaned = cleaned.dropna(subset=["TotalCharges"]).copy()
    else:
        # For inference / batch prediction, gracefully fill missing TotalCharges
        if "TotalCharges" in cleaned.columns and "MonthlyCharges" in cleaned.columns and "tenure" in cleaned.columns:
            missing_tc = cleaned["TotalCharges"].isna()
            if missing_tc.any():
                cleaned.loc[missing_tc, "TotalCharges"] = (
                    cleaned.loc[missing_tc, "MonthlyCharges"].fillna(0.0)
                    * cleaned.loc[missing_tc, "tenure"].fillna(0.0)
                )

    if "SeniorCitizen" in cleaned.columns:
        cleaned["SeniorCitizen"] = normalize_senior_citizen(cleaned["SeniorCitizen"])

    for col in CATEGORICAL_FEATURES:
        if col in cleaned.columns and col != "SeniorCitizen":
            cleaned[col] = cleaned[col].astype(str).str.strip()

    if require_target and TARGET_COLUMN in cleaned.columns:
        cleaned[TARGET_COLUMN] = (
            cleaned[TARGET_COLUMN]
            .astype(str)
            .str.strip()
            .map({"No": 0, "Yes": 1, "0": 0, "1": 1})
        )
        cleaned = cleaned.dropna(subset=[TARGET_COLUMN]).copy()
        cleaned[TARGET_COLUMN] = cleaned[TARGET_COLUMN].astype(int)

    return cleaned.reset_index(drop=True)


def build_preprocessor() -> ColumnTransformer:
    """
    Create a leak-free ColumnTransformer:
    - Numeric features: median imputation + StandardScaler
    - Categorical features: most-frequent imputation + OneHotEncoder
    """
    numeric_pipeline = Pipeline(
        steps=[
            ("imputer", SimpleImputer(strategy="median")),
            ("scaler", StandardScaler()),
        ]
    )

    categorical_pipeline = Pipeline(
        steps=[
            ("imputer", SimpleImputer(strategy="most_frequent")),
            (
                "encoder",
                OneHotEncoder(handle_unknown="ignore", sparse_output=False),
            ),
        ]
    )

    return ColumnTransformer(
        transformers=[
            ("num", numeric_pipeline, NUMERIC_FEATURES),
            ("cat", categorical_pipeline, CATEGORICAL_FEATURES),
        ],
        remainder="drop",
    )


def prepare_inference_frame(records: list[dict[str, Any]]) -> pd.DataFrame:
    """Build a strictly ordered DataFrame ready for pipeline.predict / predict_proba."""
    df = pd.DataFrame(records)
    for col in FEATURE_COLUMNS:
        if col not in df.columns:
            df[col] = np.nan
    cleaned = clean_raw_dataframe(df, drop_zero_tenure=False, require_target=False)
    return cleaned[FEATURE_COLUMNS]
