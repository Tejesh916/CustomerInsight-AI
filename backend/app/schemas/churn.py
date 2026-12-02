"""Pydantic v2 request and response schemas for ChurnIQ API."""

from __future__ import annotations

from typing import Any, Literal

from pydantic import BaseModel, Field, field_validator


class CustomerInput(BaseModel):
    customerID: str | None = Field(default=None, description="Optional customer identifier")
    gender: Literal["Female", "Male"]
    SeniorCitizen: Literal["No", "Yes", 0, 1]
    Partner: Literal["No", "Yes"]
    Dependents: Literal["No", "Yes"]
    tenure: int = Field(ge=0, le=120)
    PhoneService: Literal["No", "Yes"]
    MultipleLines: Literal["No", "Yes", "No phone service"]
    InternetService: Literal["DSL", "Fiber optic", "No"]
    OnlineSecurity: Literal["No", "Yes", "No internet service"]
    OnlineBackup: Literal["No", "Yes", "No internet service"]
    DeviceProtection: Literal["No", "Yes", "No internet service"]
    TechSupport: Literal["No", "Yes", "No internet service"]
    StreamingTV: Literal["No", "Yes", "No internet service"]
    StreamingMovies: Literal["No", "Yes", "No internet service"]
    Contract: Literal["Month-to-month", "One year", "Two year"]
    PaperlessBilling: Literal["No", "Yes"]
    PaymentMethod: Literal[
        "Electronic check",
        "Mailed check",
        "Bank transfer (automatic)",
        "Credit card (automatic)",
    ]
    MonthlyCharges: float = Field(ge=0.0, le=500.0)
    TotalCharges: float | None = Field(default=None, ge=0.0, le=50000.0)

    @field_validator("SeniorCitizen", mode="before")
    @classmethod
    def normalize_senior(cls, v: Any) -> str:
        if isinstance(v, bool):
            return "Yes" if v else "No"
        s = str(v).strip()
        if s in {"1", "Yes", "yes", "True", "true"}:
            return "Yes"
        if s in {"0", "No", "no", "False", "false"}:
            return "No"
        raise ValueError("SeniorCitizen must be 'Yes', 'No', 1, or 0")


class FeatureDriver(BaseModel):
    feature: str
    value: str
    impact: float
    direction: Literal["increases_risk", "decreases_risk", "neutral"]
    explanation: str


class RetentionAction(BaseModel):
    title: str
    priority: Literal["High", "Medium", "Low"]
    rationale: str
    suggested_action: str


class PredictionResponse(BaseModel):
    customerID: str | None = None
    prediction: Literal["Likely to Churn", "Likely to Stay"]
    predicted_label: int
    churn_probability: float
    retention_probability: float
    risk_level: Literal["Low", "Medium", "High"]
    confidence_band: str
    confidence_score: float
    model_used: str
    top_drivers: list[FeatureDriver]
    recommended_actions: list[RetentionAction]


class BatchPredictionItem(BaseModel):
    row_index: int
    customerID: str
    tenure: int
    Contract: str
    InternetService: str
    MonthlyCharges: float
    TotalCharges: float
    prediction: Literal["Likely to Churn", "Likely to Stay"]
    churn_probability: float
    risk_level: Literal["Low", "Medium", "High"]


class BatchPredictionResponse(BaseModel):
    filename: str
    total_rows: int
    high_risk_count: int
    medium_risk_count: int
    low_risk_count: int
    predicted_churn_count: int
    predicted_churn_rate: float
    model_used: str
    results: list[BatchPredictionItem]
    csv_content: str
