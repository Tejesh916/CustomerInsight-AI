"""
Model loading, single/batch inference, local driver attribution,
and retention recommendation engine.
"""

from __future__ import annotations

import json
import sys
from pathlib import Path
from typing import Any

import joblib
import numpy as np
import pandas as pd

from app.config import (
    ARTIFACTS_DIR,
    FEATURE_IMPORTANCE_PATH,
    HIGH_RISK_THRESHOLD,
    MEDIUM_RISK_THRESHOLD,
    METRICS_PATH,
    PIPELINE_PATH,
    BASE_DIR,
)

if str(BASE_DIR) not in sys.path:
    sys.path.insert(0, str(BASE_DIR))

from ml.preprocessing import FEATURE_COLUMNS, prepare_inference_frame  # noqa: E402
from ml.train import train_and_evaluate  # noqa: E402


# Median/mode reference profile computed from Customer Churn (2).csv for local sensitivity attribution
REFERENCE_BASELINE: dict[str, Any] = {
    "tenure": 29,
    "MonthlyCharges": 70.35,
    "TotalCharges": 1397.48,
    "gender": "Male",
    "SeniorCitizen": "No",
    "Partner": "No",
    "Dependents": "No",
    "PhoneService": "Yes",
    "MultipleLines": "No",
    "InternetService": "Fiber optic",
    "OnlineSecurity": "No",
    "OnlineBackup": "No",
    "DeviceProtection": "No",
    "TechSupport": "No",
    "StreamingTV": "No",
    "StreamingMovies": "No",
    "Contract": "Month-to-month",
    "PaperlessBilling": "Yes",
    "PaymentMethod": "Electronic check",
}

FEATURE_LABELS: dict[str, str] = {
    "tenure": "Customer Tenure",
    "MonthlyCharges": "Monthly Charges",
    "TotalCharges": "Total Charges",
    "gender": "Gender",
    "SeniorCitizen": "Senior Citizen",
    "Partner": "Partner Status",
    "Dependents": "Dependents",
    "PhoneService": "Phone Service",
    "MultipleLines": "Multiple Lines",
    "InternetService": "Internet Service",
    "OnlineSecurity": "Online Security",
    "OnlineBackup": "Online Backup",
    "DeviceProtection": "Device Protection",
    "TechSupport": "Tech Support",
    "StreamingTV": "Streaming TV",
    "StreamingMovies": "Streaming Movies",
    "Contract": "Contract Type",
    "PaperlessBilling": "Paperless Billing",
    "PaymentMethod": "Payment Method",
}


class MLService:
    """Singleton service managing the trained scikit-learn pipeline and metadata."""

    def __init__(self) -> None:
        self.pipeline: Any = None
        self.model_key: str = ""
        self.model_name: str = ""
        self.trained_at: str = ""
        self.evaluation_metrics: dict[str, Any] = {}
        self.feature_importance: dict[str, Any] = {}
        self.loaded: bool = False

    def load_or_train(self) -> None:
        """Load persisted pipeline artifacts, or run ml.train if artifacts are absent."""
        ARTIFACTS_DIR.mkdir(parents=True, exist_ok=True)
        if (
            not PIPELINE_PATH.exists()
            or not METRICS_PATH.exists()
            or not FEATURE_IMPORTANCE_PATH.exists()
        ):
            train_and_evaluate()

        bundle = joblib.load(PIPELINE_PATH)
        self.pipeline = bundle["pipeline"]
        self.model_key = bundle["model_key"]
        self.model_name = bundle["model_name"]
        self.trained_at = bundle.get("trained_at", "")

        with open(METRICS_PATH, "r", encoding="utf-8") as f:
            self.evaluation_metrics = json.load(f)

        with open(FEATURE_IMPORTANCE_PATH, "r", encoding="utf-8") as f:
            self.feature_importance = json.load(f)

        self.loaded = True

    @staticmethod
    def classify_risk(probability: float) -> str:
        if probability >= HIGH_RISK_THRESHOLD:
            return "High"
        if probability >= MEDIUM_RISK_THRESHOLD:
            return "Medium"
        return "Low"

    @staticmethod
    def confidence_summary(probability: float) -> tuple[str, float]:
        """Statistical margin distance from the 0.50 classification decision boundary."""
        margin = abs(probability - 0.5) * 2.0
        confidence_score = round(0.5 + (margin * 0.5), 4)
        if margin >= 0.55:
            band = "High confidence (far from decision boundary)"
        elif margin >= 0.25:
            band = "Moderate confidence"
        else:
            band = "Borderline (near 50% decision threshold)"
        return band, confidence_score

    def _compute_local_drivers(
        self, record: dict[str, Any], base_prob: float
    ) -> list[dict[str, Any]]:
        """
        Compute genuine per-feature sensitivity impact by replacing each feature
        one-at-a-time with the dataset median/mode reference profile.
        """
        perturbed_rows: list[dict[str, Any]] = []
        changed_cols: list[str] = []

        for col in FEATURE_COLUMNS:
            row_copy = dict(record)
            baseline_val = REFERENCE_BASELINE[col]
            if str(row_copy.get(col)) == str(baseline_val):
                continue
            row_copy[col] = baseline_val
            perturbed_rows.append(row_copy)
            changed_cols.append(col)

        drivers: list[dict[str, Any]] = []
        if perturbed_rows:
            frame = prepare_inference_frame(perturbed_rows)
            probs = self.pipeline.predict_proba(frame)[:, 1]
            for col, alt_prob in zip(changed_cols, probs):
                delta = float(base_prob - float(alt_prob))
                val_str = str(record.get(col))
                label = FEATURE_LABELS.get(col, col)
                if delta > 0.005:
                    direction = "increases_risk"
                    explanation = f"{label} ({val_str}) increases predicted churn risk by {abs(delta) * 100:.1f} percentage points vs. typical profile."
                elif delta < -0.005:
                    direction = "decreases_risk"
                    explanation = f"{label} ({val_str}) lowers predicted churn risk by {abs(delta) * 100:.1f} percentage points vs. typical profile."
                else:
                    direction = "neutral"
                    explanation = f"{label} ({val_str}) has minimal marginal shift on this customer's score."

                drivers.append(
                    {
                        "feature": label,
                        "value": val_str,
                        "impact": round(delta, 4),
                        "direction": direction,
                        "explanation": explanation,
                    }
                )

        drivers.sort(key=lambda item: abs(item["impact"]), reverse=True)
        if not drivers:
            drivers.append(
                {
                    "feature": "Profile Baseline",
                    "value": "Typical",
                    "impact": 0.0,
                    "direction": "neutral",
                    "explanation": "Inputs closely match the dataset median/mode baseline profile.",
                }
            )
        return drivers[:6]

    @staticmethod
    def _build_recommendations(
        record: dict[str, Any], risk_level: str, prob: float
    ) -> list[dict[str, str]]:
        """Generate actionable retention recommendations grounded in customer attributes."""
        actions: list[dict[str, str]] = []

        if record.get("Contract") == "Month-to-month":
            actions.append(
                {
                    "title": "Contract Migration Incentive",
                    "priority": "High" if risk_level != "Low" else "Medium",
                    "rationale": "Month-to-month subscribers represent the highest-churn contract segment in the dataset.",
                    "suggested_action": "Offer a 10–15% loyalty discount or price-lock guarantee to transition onto a 1-year or 2-year agreement.",
                }
            )

        if int(record.get("tenure", 0)) <= 12:
            actions.append(
                {
                    "title": "Early-Lifecycle Onboarding Check-In",
                    "priority": "High",
                    "rationale": "Customers in their first 12 months show significantly elevated churn rates.",
                    "suggested_action": "Trigger proactive customer success outreach, billing walkthrough, and a 90-day satisfaction check-in.",
                }
            )

        if record.get("InternetService") != "No" and (
            record.get("OnlineSecurity") == "No" or record.get("TechSupport") == "No"
        ):
            actions.append(
                {
                    "title": "Security & Tech Support Bundle Trial",
                    "priority": "High" if prob >= 0.45 else "Medium",
                    "rationale": "Subscribers without Online Security or Tech Support churn at substantially higher rates than protected accounts.",
                    "suggested_action": "Provide a complimentary 3-month trial of Online Security and Priority Tech Support to increase product stickiness.",
                }
            )

        if record.get("PaymentMethod") == "Electronic check":
            actions.append(
                {
                    "title": "Auto-Pay Enrollment Offer",
                    "priority": "Medium",
                    "rationale": "Electronic check payments correlate with higher voluntary and involuntary churn than automatic payment methods.",
                    "suggested_action": "Offer a one-time $10 bill credit for switching to automatic bank transfer or credit card billing.",
                }
            )

        if float(record.get("MonthlyCharges", 0)) >= 75.0:
            actions.append(
                {
                    "title": "Plan Optimization & Value Review",
                    "priority": "Medium",
                    "rationale": "Higher monthly charges without multi-year lock-in increase price sensitivity.",
                    "suggested_action": "Audit unused streaming/add-on tiers and present a right-sized bundle with transparent value.",
                }
            )

        if not actions:
            actions.append(
                {
                    "title": "Loyalty Recognition & Advocacy",
                    "priority": "Low",
                    "rationale": "Customer exhibits strong retention signals and low churn risk.",
                    "suggested_action": "Maintain regular cadence, enroll in referral rewards, and monitor for future plan upgrade opportunities.",
                }
            )

        return actions[:4]

    def predict_single(self, payload: dict[str, Any]) -> dict[str, Any]:
        """Score a single customer using the loaded scikit-learn pipeline."""
        record = dict(payload)
        if record.get("TotalCharges") is None:
            record["TotalCharges"] = round(
                float(record["MonthlyCharges"]) * float(record["tenure"]), 2
            )

        frame = prepare_inference_frame([record])
        pred_label = int(self.pipeline.predict(frame)[0])
        proba = float(self.pipeline.predict_proba(frame)[0, 1])
        risk_level = self.classify_risk(proba)
        conf_band, conf_score = self.confidence_summary(proba)

        drivers = self._compute_local_drivers(record, proba)
        recommendations = self._build_recommendations(record, risk_level, proba)

        return {
            "customerID": record.get("customerID"),
            "prediction": "Likely to Churn" if pred_label == 1 else "Likely to Stay",
            "predicted_label": pred_label,
            "churn_probability": round(proba, 4),
            "retention_probability": round(1.0 - proba, 4),
            "risk_level": risk_level,
            "confidence_band": conf_band,
            "confidence_score": conf_score,
            "model_used": self.model_name,
            "top_drivers": drivers,
            "recommended_actions": recommendations,
        }

    def predict_batch(self, df: pd.DataFrame) -> pd.DataFrame:
        """Score a DataFrame of customers and return enriched predictions."""
        frame = prepare_inference_frame(df.to_dict(orient="records"))
        preds = self.pipeline.predict(frame)
        probs = self.pipeline.predict_proba(frame)[:, 1]

        out = df.copy()
        if "customerID" not in out.columns:
            out["customerID"] = [f"CUST-{i + 1:04d}" for i in range(len(out))]
        out["TotalCharges"] = frame["TotalCharges"].to_numpy()
        out["churn_probability"] = np.round(probs.astype(float), 4)
        out["predicted_label"] = preds.astype(int)
        out["prediction"] = np.where(
            out["predicted_label"] == 1, "Likely to Churn", "Likely to Stay"
        )
        out["risk_level"] = [self.classify_risk(float(p)) for p in probs]
        return out


ml_service = MLService()
