"""Dashboard analytics, distribution charts, and retention insights endpoints."""

from __future__ import annotations

from fastapi import APIRouter, Query

from app.services.analytics_service import analytics_service

router = APIRouter(prefix="/api/dashboard", tags=["Dashboard"])


def _extract_filters(
    gender: str | None,
    contract: str | None,
    internet_service: str | None,
    churn_status: str | None,
    risk_tier: str | None,
    min_tenure: int | None,
    max_tenure: int | None,
    min_charges: float | None,
    max_charges: float | None,
) -> dict:
    return {
        "gender": gender,
        "contract": contract,
        "internet_service": internet_service,
        "churn_status": churn_status,
        "risk_tier": risk_tier,
        "min_tenure": min_tenure,
        "max_tenure": max_tenure,
        "min_charges": min_charges,
        "max_charges": max_charges,
    }


@router.get("/summary")
def dashboard_summary(
    gender: str | None = Query(default=None),
    contract: str | None = Query(default=None),
    internet_service: str | None = Query(default=None),
    churn_status: str | None = Query(default=None),
    risk_tier: str | None = Query(default=None),
    min_tenure: int | None = Query(default=None, ge=0, le=120),
    max_tenure: int | None = Query(default=None, ge=0, le=120),
    min_charges: float | None = Query(default=None, ge=0),
    max_charges: float | None = Query(default=None, ge=0),
) -> dict:
    filters = _extract_filters(
        gender,
        contract,
        internet_service,
        churn_status,
        risk_tier,
        min_tenure,
        max_tenure,
        min_charges,
        max_charges,
    )
    return analytics_service.get_summary(**filters)


@router.get("/churn-distribution")
def dashboard_churn_distribution(
    gender: str | None = Query(default=None),
    contract: str | None = Query(default=None),
    internet_service: str | None = Query(default=None),
    churn_status: str | None = Query(default=None),
    risk_tier: str | None = Query(default=None),
    min_tenure: int | None = Query(default=None, ge=0, le=120),
    max_tenure: int | None = Query(default=None, ge=0, le=120),
    min_charges: float | None = Query(default=None, ge=0),
    max_charges: float | None = Query(default=None, ge=0),
) -> dict:
    filters = _extract_filters(
        gender,
        contract,
        internet_service,
        churn_status,
        risk_tier,
        min_tenure,
        max_tenure,
        min_charges,
        max_charges,
    )
    return analytics_service.get_churn_distribution(**filters)


@router.get("/insights")
def dashboard_insights(
    gender: str | None = Query(default=None),
    contract: str | None = Query(default=None),
    internet_service: str | None = Query(default=None),
    churn_status: str | None = Query(default=None),
    risk_tier: str | None = Query(default=None),
    min_tenure: int | None = Query(default=None, ge=0, le=120),
    max_tenure: int | None = Query(default=None, ge=0, le=120),
    min_charges: float | None = Query(default=None, ge=0),
    max_charges: float | None = Query(default=None, ge=0),
) -> dict:
    filters = _extract_filters(
        gender,
        contract,
        internet_service,
        churn_status,
        risk_tier,
        min_tenure,
        max_tenure,
        min_charges,
        max_charges,
    )
    return analytics_service.get_insights(**filters)
