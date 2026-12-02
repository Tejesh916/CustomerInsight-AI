"""Dataset upload validation and scored dataset export endpoints."""

from __future__ import annotations

from fastapi import APIRouter, File, HTTPException, Response, UploadFile

from app.config import MAX_UPLOAD_MB
from app.services.analytics_service import analytics_service
from app.services.data_service import analyze_uploaded_csv

router = APIRouter(prefix="/api/data", tags=["Data Management"])


@router.post("/upload")
async def upload_and_audit_csv(file: UploadFile = File(...)) -> dict:
    if not file.filename or not file.filename.lower().endswith(".csv"):
        raise HTTPException(status_code=400, detail="Only .csv files are supported.")

    raw_bytes = await file.read()
    if len(raw_bytes) > MAX_UPLOAD_MB * 1024 * 1024:
        raise HTTPException(
            status_code=413,
            detail=f"Uploaded file exceeds {MAX_UPLOAD_MB} MB limit.",
        )

    try:
        return analyze_uploaded_csv(raw_bytes, file.filename)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.get("/export")
def export_scored_dataset() -> Response:
    csv_text = analytics_service.scored_df.to_csv(index=False)
    return Response(
        content=csv_text,
        media_type="text/csv",
        headers={
            "Content-Disposition": "attachment; filename=churniq_scored_customers.csv"
        },
    )
