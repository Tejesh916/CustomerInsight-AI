"""Automated API and ML integration tests for ChurnIQ backend."""

from __future__ import annotations

import io
import sys
from pathlib import Path

from fastapi.testclient import TestClient

BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.main import app  # noqa: E402


def test_full_api_workflow() -> None:
    with TestClient(app) as client:
        # 1. Health endpoint
        health = client.get("/api/health")
        assert health.status_code == 200
        h_data = health.json()
        assert h_data["status"] == "ok"
        assert h_data["model_loaded"] is True
        assert h_data["dataset_rows"] == 7043

        # 2. Dashboard summary (unfiltered and filtered)
        summary = client.get("/api/dashboard/summary")
        assert summary.status_code == 200
        s_data = summary.json()
        assert s_data["total_customers"] == 7043
        assert s_data["churned_customers"] == 1869
        assert s_data["active_customers"] == 5174

        filtered = client.get("/api/dashboard/summary?contract=Month-to-month")
        assert filtered.status_code == 200
        assert filtered.json()["total_customers"] == 3875

        # 3. Churn distribution & insights
        dist = client.get("/api/dashboard/churn-distribution")
        assert dist.status_code == 200
        d_data = dist.json()
        assert len(d_data["tenure_trend"]) == 7
        assert len(d_data["contract_analysis"]) == 3

        insights = client.get("/api/dashboard/insights")
        assert insights.status_code == 200
        assert len(insights.json()["patterns"]) >= 4

        # 4. Customer Explorer & Profile
        customers = client.get("/api/customers?page=1&page_size=10&risk_tier=High")
        assert customers.status_code == 200
        c_data = customers.json()
        assert len(c_data["items"]) <= 10
        first_id = c_data["items"][0]["customerID"]

        profile = client.get(f"/api/customers/{first_id}")
        assert profile.status_code == 200
        assert profile.json()["customerID"] == first_id

        # 5. Model performance & feature importance
        perf = client.get("/api/model/performance")
        assert perf.status_code == 200
        assert len(perf.json()["models"]) == 5

        imp = client.get("/api/model/feature-importance")
        assert imp.status_code == 200
        assert len(imp.json()["selected_model_importance"]) == 19

        # 6. Single prediction (including tenure=0 edge case)
        sample_payload = {
            "customerID": "TEST-9999",
            "gender": "Female",
            "SeniorCitizen": "No",
            "Partner": "No",
            "Dependents": "No",
            "tenure": 2,
            "PhoneService": "Yes",
            "MultipleLines": "No",
            "InternetService": "Fiber optic",
            "OnlineSecurity": "No",
            "OnlineBackup": "No",
            "DeviceProtection": "No",
            "TechSupport": "No",
            "StreamingTV": "Yes",
            "StreamingMovies": "Yes",
            "Contract": "Month-to-month",
            "PaperlessBilling": "Yes",
            "PaymentMethod": "Electronic check",
            "MonthlyCharges": 94.5,
            "TotalCharges": 189.0,
        }
        pred = client.post("/api/predict", json=sample_payload)
        assert pred.status_code == 200
        p_data = pred.json()
        assert p_data["prediction"] in {"Likely to Churn", "Likely to Stay"}
        assert 0.0 <= p_data["churn_probability"] <= 1.0
        assert len(p_data["top_drivers"]) > 0
        assert len(p_data["recommended_actions"]) > 0

        zero_tenure_payload = {**sample_payload, "tenure": 0, "TotalCharges": None}
        pred_zero = client.post("/api/predict", json=zero_tenure_payload)
        assert pred_zero.status_code == 200

        # 7. Batch prediction CSV
        csv_bytes = (
            "customerID,gender,SeniorCitizen,Partner,Dependents,tenure,PhoneService,"
            "MultipleLines,InternetService,OnlineSecurity,OnlineBackup,DeviceProtection,"
            "TechSupport,StreamingTV,StreamingMovies,Contract,PaperlessBilling,"
            "PaymentMethod,MonthlyCharges,TotalCharges\n"
            "B-001,Female,0,No,No,2,Yes,No,Fiber optic,No,No,No,No,Yes,Yes,Month-to-month,Yes,Electronic check,95.0,190.0\n"
            "B-002,Male,0,Yes,Yes,60,Yes,Yes,DSL,Yes,Yes,Yes,Yes,No,No,Two year,No,Credit card (automatic),55.0,3300.0\n"
        ).encode("utf-8")
        batch = client.post(
            "/api/predict/batch",
            files={"file": ("batch.csv", io.BytesIO(csv_bytes), "text/csv")},
        )
        assert batch.status_code == 200
        b_data = batch.json()
        assert b_data["total_rows"] == 2
        assert len(b_data["results"]) == 2
        assert "churn_probability" in b_data["csv_content"]

        # 8. Data upload audit (valid + invalid)
        upload = client.post(
            "/api/data/upload",
            files={"file": ("audit.csv", io.BytesIO(csv_bytes), "text/csv")},
        )
        assert upload.status_code == 200
        assert upload.json()["schema_valid"] is True
        assert upload.json()["row_count"] == 2

        bad_upload = client.post(
            "/api/data/upload",
            files={"file": ("bad.txt", io.BytesIO(b"hello"), "text/plain")},
        )
        assert bad_upload.status_code == 400
