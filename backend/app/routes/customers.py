"""Customer Explorer endpoints with search, filtering, sorting, pagination, and profile inspection."""

from __future__ import annotations

from fastapi import APIRouter, HTTPException, Query

from app.services.analytics_service import analytics_service
from app.services.ml_service import ml_service
from ml.preprocessing import FEATURE_COLUMNS

router = APIRouter(prefix="/api/customers", tags=["Customers"])


@router.get("")
def list_customers(
    gender: str | None = Query(default=None),
    contract: str | None = Query(default=None),
    internet_service: str | None = Query(default=None),
    churn_status: str | None = Query(default=None),
    risk_tier: str | None = Query(default=None),
    min_tenure: int | None = Query(default=None, ge=0, le=120),
    max_tenure: int | None = Query(default=None, ge=0, le=120),
    min_charges: float | None = Query(default=None, ge=0),
    max_charges: float | None = Query(default=None, ge=0),
    search: str | None = Query(default=None),
    sort_by: str = Query(default="churn_probability"),
    sort_dir: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=15, ge=1, le=100),
) -> dict:
    return analytics_service.query_customers(
        gender=gender,
        contract=contract,
        internet_service=internet_service,
        churn_status=churn_status,
        risk_tier=risk_tier,
        min_tenure=min_tenure,
        max_tenure=max_tenure,
        min_charges=min_charges,
        max_charges=max_charges,
        search=search,
        sort_by=sort_by,
        sort_dir=sort_dir,
        page=page,
        page_size=page_size,
    )


@router.get("/{customer_id}")
def get_customer_profile(customer_id: str) -> dict:
    df = analytics_service.scored_df
    match = df[df["customerID"].astype(str) == customer_id]
    if match.empty:
        raise HTTPException(status_code=404, detail=f"Customer '{customer_id}' not found.")

    row = match.iloc[0].to_dict()
    feature_payload = {col: row[col] for col in FEATURE_COLUMNS}
    feature_payload["customerID"] = row["customerID"]
    detailed_prediction = ml_service.predict_single(feature_payload)
    detailed_prediction["actual_churn"] = row["Churn"]
    detailed_prediction["attributes"] = feature_payload
    return detailed_prediction
