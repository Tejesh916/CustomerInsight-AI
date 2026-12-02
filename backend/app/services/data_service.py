"""CSV upload validation, data quality profiling, and safe export utilities."""

from __future__ import annotations

import io
from typing import Any

import pandas as pd

from ml.preprocessing import ALLOWED_CATEGORY_VALUES, FEATURE_COLUMNS


def analyze_uploaded_csv(raw_bytes: bytes, filename: str) -> dict[str, Any]:
    """Validate an uploaded CSV without mutating the repository's training dataset."""
    try:
        df = pd.read_csv(io.BytesIO(raw_bytes))
    except Exception as exc:
        raise ValueError(f"Unable to parse CSV file '{filename}': {exc}") from exc

    if df.empty:
        raise ValueError("Uploaded CSV contains no data rows.")

    columns = list(df.columns)
    missing_required = [col for col in FEATURE_COLUMNS if col not in columns]
    extra_columns = [col for col in columns if col not in FEATURE_COLUMNS and col not in {"customerID", "Churn"}]

    # Check blank strings in TotalCharges specifically (known dataset quirk)
    missing_values: dict[str, int] = {}
    for col in columns:
        series = df[col]
        null_cnt = int(series.isna().sum())
        if series.dtype == object:
            blank_cnt = int((series.astype(str).str.strip() == "").sum())
            missing_values[col] = max(null_cnt, blank_cnt)
        else:
            missing_values[col] = null_cnt

    # Check categorical domain warnings
    category_warnings: list[str] = []
    for col, allowed in ALLOWED_CATEGORY_VALUES.items():
        if col in df.columns:
            vals = set(df[col].dropna().astype(str).str.strip().unique())
            if col == "SeniorCitizen":
                allowed_set = set(allowed) | {"0", "1", "0.0", "1.0"}
            else:
                allowed_set = set(allowed)
            unexpected = sorted(vals - allowed_set - {"", "nan"})
            if unexpected:
                category_warnings.append(
                    f"Column '{col}' has unexpected categories: {unexpected[:5]}"
                )

    dtypes = {col: str(dtype) for col, dtype in df.dtypes.items()}
    duplicate_rows = int(df.duplicated().sum())
    duplicate_ids = (
        int(df["customerID"].duplicated().sum()) if "customerID" in df.columns else 0
    )

    preview_df = df.head(25).fillna("")
    preview_rows = preview_df.to_dict(orient="records")

    return {
        "filename": filename,
        "row_count": int(len(df)),
        "column_count": int(len(columns)),
        "columns": columns,
        "schema_valid": len(missing_required) == 0,
        "missing_required_columns": missing_required,
        "extra_columns": extra_columns,
        "missing_values": missing_values,
        "total_missing_cells": int(sum(missing_values.values())),
        "dtypes": dtypes,
        "duplicate_rows": duplicate_rows,
        "duplicate_customer_ids": duplicate_ids,
        "category_warnings": category_warnings,
        "preview": preview_rows,
        "processed_csv": df.to_csv(index=False),
    }
