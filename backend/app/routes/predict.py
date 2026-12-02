"""Single and batch ML prediction endpoints."""

from __future__ import annotations

import io

import pandas as pd
from fastapi import APIRouter, File, HTTPException, UploadFile

from app.config import MAX_UPLOAD_MB
from app.schemas.churn import BatchPredictionResponse, CustomerInput, PredictionResponse
from app.services.ml_service import ml_service
from ml.preprocessing import FEATURE_COLUMNS

router = APIRouter(prefix="/api", tags=["Prediction"])


@router.post("/predict", response_model=PredictionResponse)
def predict_customer_churn(customer: CustomerInput) -> dict:
    try:
        return ml_service.predict_single(customer.model_dump())
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Prediction failed: {exc}") from exc


@router.post("/predict/batch", response_model=BatchPredictionResponse)
async def predict_batch_csv(file: UploadFile = File(...)) -> dict:
    if not file.filename or not file.filename.lower().endswith(".csv"):
        raise HTTPException(status_code=400, detail="Please upload a valid .csv file.")

    raw_bytes = await file.read()
    if len(raw_bytes) > MAX_UPLOAD_MB * 1024 * 1024:
        raise HTTPException(
            status_code=413,
            detail=f"File exceeds {MAX_UPLOAD_MB} MB limit.",
        )

    try:
        df = pd.read_csv(io.BytesIO(raw_bytes))
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Invalid CSV format: {exc}") from exc

    if df.empty:
        raise HTTPException(status_code=400, detail="Uploaded CSV contains no rows.")

    missing_cols = [col for col in FEATURE_COLUMNS if col not in df.columns]
    if missing_cols:
        raise HTTPException(
            status_code=400,
            detail=f"CSV is missing required feature columns: {', '.join(missing_cols)}",
        )

    scored = ml_service.predict_batch(df)
    total = int(len(scored))
    high_cnt = int((scored["risk_level"] == "High").sum())
    med_cnt = int((scored["risk_level"] == "Medium").sum())
    low_cnt = int((scored["risk_level"] == "Low").sum())
    churn_cnt = int((scored["predicted_label"] == 1).sum())

    preview_rows = []
    for idx, row in scored.head(200).iterrows():
        preview_rows.append(
            {
                "row_index": int(idx) + 1,
                "customerID": str(row.get("customerID", f"CUST-{int(idx)+1:04d}")),
                "tenure": int(pd.to_numeric(row["tenure"], errors="coerce") or 0),
                "Contract": str(row["Contract"]),
                "InternetService": str(row["InternetService"]),
                "MonthlyCharges": round(float(pd.to_numeric(row["MonthlyCharges"], errors="coerce") or 0.0), 2),
                "TotalCharges": round(float(pd.to_numeric(row["TotalCharges"], errors="coerce") or 0.0), 2),
                "prediction": str(row["prediction"]),
                "churn_probability": round(float(row["churn_probability"]), 4),
                "risk_level": str(row["risk_level"]),
            }
        )

    return {
        "filename": file.filename,
        "total_rows": total,
        "high_risk_count": high_cnt,
        "medium_risk_count": med_cnt,
        "low_risk_count": low_cnt,
        "predicted_churn_count": churn_cnt,
        "predicted_churn_rate": round((churn_cnt / total) * 100.0, 2) if total else 0.0,
        "model_used": ml_service.model_name,
        "results": preview_rows,
        "csv_content": scored.to_csv(index=False),
    }
