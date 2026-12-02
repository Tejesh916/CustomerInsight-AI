"""Model performance and feature importance endpoints."""

from __future__ import annotations

from fastapi import APIRouter

from app.services.ml_service import ml_service

router = APIRouter(prefix="/api/model", tags=["Model"])


@router.get("/performance")
def get_model_performance() -> dict:
    return ml_service.evaluation_metrics


@router.get("/feature-importance")
def get_feature_importance() -> dict:
    return ml_service.feature_importance
