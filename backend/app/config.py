"""Application configuration loaded from environment variables."""

from __future__ import annotations

import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent.parent
ARTIFACTS_DIR = Path(os.getenv("ARTIFACTS_DIR", str(BASE_DIR / "artifacts")))
PIPELINE_PATH = ARTIFACTS_DIR / "churn_pipeline.joblib"
METRICS_PATH = ARTIFACTS_DIR / "evaluation_metrics.json"
FEATURE_IMPORTANCE_PATH = ARTIFACTS_DIR / "feature_importance.json"

PRIMARY_DATASET_PATH = BASE_DIR / "Customer Churn (2).csv"
FALLBACK_DATASET_PATH = BASE_DIR / "data" / "customer_churn.csv"

HIGH_RISK_THRESHOLD = float(os.getenv("HIGH_RISK_THRESHOLD", "0.60"))
MEDIUM_RISK_THRESHOLD = float(os.getenv("MEDIUM_RISK_THRESHOLD", "0.35"))

MAX_UPLOAD_MB = int(os.getenv("MAX_UPLOAD_MB", "15"))


def get_allowed_origins() -> list[str]:
    raw = os.getenv(
        "ALLOWED_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173,http://127.0.0.1:4173",
    )
    origins = [o.strip() for o in raw.split(",") if o.strip()]
    return origins or ["*"]
