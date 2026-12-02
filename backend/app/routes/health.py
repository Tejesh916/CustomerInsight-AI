"""Health check endpoint."""

from __future__ import annotations

from fastapi import APIRouter

from app.services.analytics_service import analytics_service
from app.services.ml_service import ml_service

router = APIRouter(prefix="/api", tags=["Health"])


@router.get("/health")
def health_check() -> dict:
    return {
        "status": "ok" if (ml_service.loaded and analytics_service.loaded) else "degraded",
        "model_loaded": ml_service.loaded,
        "model_name": ml_service.model_name,
        "dataset_loaded": analytics_service.loaded,
        "dataset_rows": int(len(analytics_service.scored_df)) if analytics_service.loaded else 0,
    }
