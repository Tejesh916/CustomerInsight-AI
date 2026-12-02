"""
Dataset analytics, filtering, customer explorer pagination,
and statistical retention insights backed by real CSV data + ML scoring.
"""

from __future__ import annotations

from typing import Any

import numpy as np
import pandas as pd

from app.config import FALLBACK_DATASET_PATH, PRIMARY_DATASET_PATH
from app.services.ml_service import ml_service
from ml.preprocessing import FEATURE_COLUMNS, clean_raw_dataframe


class AnalyticsService:
    """In-memory scored dataset cache for fast interactive BI queries."""

    def __init__(self) -> None:
        self.raw_df: pd.DataFrame = pd.DataFrame()
        self.scored_df: pd.DataFrame = pd.DataFrame()
        self.loaded: bool = False

    def load_and_score(self) -> None:
        path = PRIMARY_DATASET_PATH if PRIMARY_DATASET_PATH.exists() else FALLBACK_DATASET_PATH
        raw = pd.read_csv(path)
        self.raw_df = raw

        cleaned = clean_raw_dataframe(raw, drop_zero_tenure=False, require_target=False)
        if "customerID" not in cleaned.columns:
            cleaned["customerID"] = [f"CUST-{i + 1:04d}" for i in range(len(cleaned))]

        scored = ml_service.predict_batch(cleaned)
        scored["Churn"] = raw["Churn"].astype(str).str.strip().values
        scored["tenure_raw"] = pd.to_numeric(raw["tenure"], errors="coerce").fillna(0).astype(int)
        scored["TotalCharges_missing"] = pd.to_numeric(raw["TotalCharges"], errors="coerce").isna()
        self.scored_df = scored
        self.loaded = True

    def filter_dataframe(
        self,
        *,
        gender: str | None = None,
        contract: str | None = None,
        internet_service: str | None = None,
        churn_status: str | None = None,
        risk_tier: str | None = None,
        min_tenure: int | None = None,
        max_tenure: int | None = None,
        min_charges: float | None = None,
        max_charges: float | None = None,
        search: str | None = None,
    ) -> pd.DataFrame:
        df = self.scored_df
        mask = pd.Series(True, index=df.index)

        if gender and gender != "All":
            mask &= df["gender"] == gender
        if contract and contract != "All":
            mask &= df["Contract"] == contract
        if internet_service and internet_service != "All":
            mask &= df["InternetService"] == internet_service
        if churn_status and churn_status != "All":
            mask &= df["Churn"] == churn_status
        if risk_tier and risk_tier != "All":
            mask &= df["risk_level"] == risk_tier
        if min_tenure is not None:
            mask &= df["tenure"] >= min_tenure
        if max_tenure is not None:
            mask &= df["tenure"] <= max_tenure
        if min_charges is not None:
            mask &= df["MonthlyCharges"] >= min_charges
        if max_charges is not None:
            mask &= df["MonthlyCharges"] <= max_charges
        if search and search.strip():
            q = search.strip().lower()
            mask &= (
                df["customerID"].astype(str).str.lower().str.contains(q, na=False)
                | df["Contract"].astype(str).str.lower().str.contains(q, na=False)
                | df["PaymentMethod"].astype(str).str.lower().str.contains(q, na=False)
                | df["InternetService"].astype(str).str.lower().str.contains(q, na=False)
            )

        return df[mask]

    def get_summary(self, **filters: Any) -> dict[str, Any]:
        df = self.filter_dataframe(**filters)
        total = int(len(df))
        if total == 0:
            return {
                "total_customers": 0,
                "churned_customers": 0,
                "active_customers": 0,
                "overall_churn_rate": 0.0,
                "high_risk_customers": 0,
                "medium_risk_customers": 0,
                "low_risk_customers": 0,
                "avg_monthly_charges": 0.0,
                "avg_tenure": 0.0,
                "monthly_revenue_at_risk": 0.0,
                "dataset_total_rows": int(len(self.scored_df)),
            }

        churned = int((df["Churn"] == "Yes").sum())
        active = total - churned
        high_risk = int((df["risk_level"] == "High").sum())
        medium_risk = int((df["risk_level"] == "Medium").sum())
        low_risk = int((df["risk_level"] == "Low").sum())
        revenue_at_risk = float(df.loc[df["risk_level"] == "High", "MonthlyCharges"].sum())

        return {
            "total_customers": total,
            "churned_customers": churned,
            "active_customers": active,
            "overall_churn_rate": round((churned / total) * 100.0, 2),
            "high_risk_customers": high_risk,
            "medium_risk_customers": medium_risk,
            "low_risk_customers": low_risk,
            "avg_monthly_charges": round(float(df["MonthlyCharges"].mean()), 2),
            "avg_tenure": round(float(df["tenure"].mean()), 1),
            "monthly_revenue_at_risk": round(revenue_at_risk, 2),
            "dataset_total_rows": int(len(self.scored_df)),
        }

    @staticmethod
    def _group_churn_stats(df: pd.DataFrame, col: str, order: list[str] | None = None) -> list[dict[str, Any]]:
        if df.empty:
            return []
        categories = order if order else list(df[col].dropna().unique())
        items: list[dict[str, Any]] = []
        for cat in categories:
            sub = df[df[col] == cat]
            total = int(len(sub))
            if total == 0 and order is not None:
                items.append(
                    {
                        "category": str(cat),
                        "total": 0,
                        "churned": 0,
                        "retained": 0,
                        "churn_rate": 0.0,
                        "avg_monthly_charges": 0.0,
                    }
                )
                continue
            if total == 0:
                continue
            churned = int((sub["Churn"] == "Yes").sum())
            retained = total - churned
            items.append(
                {
                    "category": str(cat),
                    "total": total,
                    "churned": churned,
                    "retained": retained,
                    "churn_rate": round((churned / total) * 100.0, 2),
                    "avg_monthly_charges": round(float(sub["MonthlyCharges"].mean()), 2),
                }
            )
        return items

    def get_churn_distribution(self, **filters: Any) -> dict[str, Any]:
        df = self.filter_dataframe(**filters)
        total = int(len(df))
        churned = int((df["Churn"] == "Yes").sum()) if total else 0
        retained = total - churned

        donut = [
            {
                "name": "Retained",
                "value": retained,
                "percentage": round((retained / total) * 100.0, 2) if total else 0.0,
            },
            {
                "name": "Churned",
                "value": churned,
                "percentage": round((churned / total) * 100.0, 2) if total else 0.0,
            },
        ]

        # Tenure cohort trend (real tenure months 0-72; dataset has no calendar date column)
        tenure_bins = [
            ("0-6 mo", 0, 6),
            ("7-12 mo", 7, 12),
            ("13-24 mo", 13, 24),
            ("25-36 mo", 25, 36),
            ("37-48 mo", 37, 48),
            ("49-60 mo", 49, 60),
            ("61-72 mo", 61, 72),
        ]
        tenure_trend: list[dict[str, Any]] = []
        for label, lo, hi in tenure_bins:
            sub = df[(df["tenure"] >= lo) & (df["tenure"] <= hi)]
            cnt = int(len(sub))
            ch = int((sub["Churn"] == "Yes").sum()) if cnt else 0
            ret = cnt - ch
            tenure_trend.append(
                {
                    "cohort": label,
                    "total": cnt,
                    "churned": ch,
                    "retained": ret,
                    "churn_rate": round((ch / cnt) * 100.0, 2) if cnt else 0.0,
                    "avg_predicted_risk": round(float(sub["churn_probability"].mean()) * 100.0, 2)
                    if cnt
                    else 0.0,
                }
            )

        charge_bins = [
            ("<$35", 0.0, 35.0),
            ("$35-$55", 35.0, 55.0),
            ("$55-$75", 55.0, 75.0),
            ("$75-$95", 75.0, 95.0),
            ("$95+", 95.0, 999.0),
        ]
        charges_analysis: list[dict[str, Any]] = []
        for label, lo, hi in charge_bins:
            sub = df[(df["MonthlyCharges"] >= lo) & (df["MonthlyCharges"] < hi)]
            cnt = int(len(sub))
            ch = int((sub["Churn"] == "Yes").sum()) if cnt else 0
            charges_analysis.append(
                {
                    "bracket": label,
                    "total": cnt,
                    "churned": ch,
                    "retained": cnt - ch,
                    "churn_rate": round((ch / cnt) * 100.0, 2) if cnt else 0.0,
                }
            )

        risk_distribution = []
        for level in ["Low", "Medium", "High"]:
            cnt = int((df["risk_level"] == level).sum()) if total else 0
            risk_distribution.append(
                {
                    "risk_level": level,
                    "count": cnt,
                    "percentage": round((cnt / total) * 100.0, 2) if total else 0.0,
                }
            )

        return {
            "total_filtered": total,
            "time_series_note": (
                "Customer Churn (2).csv contains tenure duration in months (0-72) rather than calendar dates; "
                "trends are plotted across customer tenure cohorts."
            ),
            "donut": donut,
            "tenure_trend": tenure_trend,
            "contract_analysis": self._group_churn_stats(
                df, "Contract", ["Month-to-month", "One year", "Two year"]
            ),
            "internet_service_analysis": self._group_churn_stats(
                df, "InternetService", ["Fiber optic", "DSL", "No"]
            ),
            "charges_analysis": charges_analysis,
            "demographic_analysis": {
                "senior_citizen": self._group_churn_stats(df, "SeniorCitizen", ["No", "Yes"]),
                "partner": self._group_churn_stats(df, "Partner", ["No", "Yes"]),
                "dependents": self._group_churn_stats(df, "Dependents", ["No", "Yes"]),
                "gender": self._group_churn_stats(df, "gender", ["Female", "Male"]),
            },
            "payment_method_analysis": self._group_churn_stats(
                df,
                "PaymentMethod",
                [
                    "Electronic check",
                    "Mailed check",
                    "Bank transfer (automatic)",
                    "Credit card (automatic)",
                ],
            ),
            "service_retention_analysis": {
                "online_security": self._group_churn_stats(
                    df, "OnlineSecurity", ["No", "Yes", "No internet service"]
                ),
                "tech_support": self._group_churn_stats(
                    df, "TechSupport", ["No", "Yes", "No internet service"]
                ),
                "paperless_billing": self._group_churn_stats(
                    df, "PaperlessBilling", ["No", "Yes"]
                ),
            },
            "risk_distribution": risk_distribution,
        }

    def get_insights(self, **filters: Any) -> dict[str, Any]:
        df = self.filter_dataframe(**filters)
        if df.empty:
            return {
                "sample_size": 0,
                "patterns": [],
                "recommendations": [],
                "methodology_note": "No rows match the selected filters.",
            }

        overall_rate = float((df["Churn"] == "Yes").mean()) * 100.0

        def rate_for(mask: pd.Series) -> tuple[float, int]:
            sub = df[mask]
            if sub.empty:
                return 0.0, 0
            return round(float((sub["Churn"] == "Yes").mean()) * 100.0, 2), int(len(sub))

        mtm_rate, mtm_n = rate_for(df["Contract"] == "Month-to-month")
        two_yr_rate, two_yr_n = rate_for(df["Contract"] == "Two year")
        early_rate, early_n = rate_for(df["tenure"] <= 12)
        loyal_rate, loyal_n = rate_for(df["tenure"] >= 48)
        echeck_rate, echeck_n = rate_for(df["PaymentMethod"] == "Electronic check")
        auto_rate, auto_n = rate_for(
            df["PaymentMethod"].isin(["Bank transfer (automatic)", "Credit card (automatic)"])
        )
        fiber_nosec_rate, fiber_nosec_n = rate_for(
            (df["InternetService"] == "Fiber optic") & (df["OnlineSecurity"] == "No")
        )
        sec_yes_rate, sec_yes_n = rate_for(df["OnlineSecurity"] == "Yes")
        high_charge_rate, high_charge_n = rate_for(df["MonthlyCharges"] >= 70.0)
        low_charge_rate, low_charge_n = rate_for(df["MonthlyCharges"] < 40.0)

        patterns = [
            {
                "id": "contract-risk",
                "title": "Month-to-Month Contracts Exhibit Highest Observed Churn",
                "metric": f"{mtm_rate:.1f}% churn",
                "comparison": f"vs. {two_yr_rate:.1f}% on Two-year contracts (n={mtm_n:,} vs {two_yr_n:,})",
                "severity": "high" if mtm_rate > overall_rate else "medium",
                "evidence": (
                    f"In the filtered sample (overall churn {overall_rate:.1f}%), month-to-month "
                    f"accounts churn at {mtm_rate:.1f}% compared with {two_yr_rate:.1f}% for two-year contracts."
                ),
                "causal_caution": "Observed association; customers uncertain about staying may self-select into flexible month-to-month plans.",
            },
            {
                "id": "tenure-cliff",
                "title": "First-Year Tenure Concentration",
                "metric": f"{early_rate:.1f}% churn (<=12 mo)",
                "comparison": f"vs. {loyal_rate:.1f}% for >=48 mo tenure (n={early_n:,} vs {loyal_n:,})",
                "severity": "high" if early_rate > overall_rate else "medium",
                "evidence": (
                    f"Early-tenure customers (0–12 months) experience {early_rate:.1f}% churn, "
                    f"dropping to {loyal_rate:.1f}% among accounts retained 48+ months."
                ),
                "causal_caution": "Survivorship effect contributes alongside onboarding friction—long-tenure cohorts retain inherently sticky accounts.",
            },
            {
                "id": "security-support-gap",
                "title": "Fiber Optic Without Security Add-Ons",
                "metric": f"{fiber_nosec_rate:.1f}% churn",
                "comparison": f"vs. {sec_yes_rate:.1f}% with Online Security enabled (n={fiber_nosec_n:,} vs {sec_yes_n:,})",
                "severity": "high",
                "evidence": (
                    f"Fiber optic subscribers lacking Online Security churn at {fiber_nosec_rate:.1f}%, "
                    f"substantially above the {sec_yes_rate:.1f}% rate for accounts with Online Security."
                ),
                "causal_caution": "Bundle adoption correlates with engagement; controlled A/B trials are needed to isolate causal retention lift.",
            },
            {
                "id": "payment-friction",
                "title": "Electronic Check Billing Pattern",
                "metric": f"{echeck_rate:.1f}% churn",
                "comparison": f"vs. {auto_rate:.1f}% on automatic billing (n={echeck_n:,} vs {auto_n:,})",
                "severity": "medium",
                "evidence": (
                    f"Electronic check accounts show {echeck_rate:.1f}% churn compared to "
                    f"{auto_rate:.1f}% for automatic bank transfer and credit card billing."
                ),
                "causal_caution": "Reflects correlation between manual payment methods, shorter tenure, and churn rather than proof that payment UI alone causes churn.",
            },
            {
                "id": "monthly-charge-sensitivity",
                "title": "Higher Monthly Charge Tier Sensitivity",
                "metric": f"{high_charge_rate:.1f}% churn (>=$70/mo)",
                "comparison": f"vs. {low_charge_rate:.1f}% under $40/mo (n={high_charge_n:,} vs {low_charge_n:,})",
                "severity": "medium",
                "evidence": (
                    f"Customers billed $70+/month churn at {high_charge_rate:.1f}% vs. "
                    f"{low_charge_rate:.1f}% for accounts below $40/month."
                ),
                "causal_caution": "Higher bills overlap heavily with Fiber optic plans; price sensitivity should be tested against service tier expectations.",
            },
        ]

        recommendations = [
            {
                "title": "Targeted 1-Year Contract Migration Offers",
                "target_segment": f"Month-to-month customers with churn probability >= 60% ({int(((df['Contract'] == 'Month-to-month') & (df['risk_level'] == 'High')).sum()):,} accounts)",
                "expected_lever": "Offer personalized 10–15% annual lock-in discount or waived upgrade fee.",
                "priority": "High",
            },
            {
                "title": "90-Day Early-Tenure Onboarding Program",
                "target_segment": f"Customers in months 1–12 ({early_n:,} accounts)",
                "expected_lever": "Proactive Customer Success check-ins, first-bill clarity, and service setup verification.",
                "priority": "High",
            },
            {
                "title": "Security & Tech Support Value Bundles",
                "target_segment": f"Fiber optic accounts missing Online Security ({fiber_nosec_n:,} accounts)",
                "expected_lever": "Complimentary 3-month Online Security + Tech Support trial to increase multi-product stickiness.",
                "priority": "High",
            },
            {
                "title": "Auto-Pay Migration Incentive",
                "target_segment": f"Electronic check payers ({echeck_n:,} accounts)",
                "expected_lever": "One-time bill credit for enrolling in automatic credit card or bank transfer billing.",
                "priority": "Medium",
            },
        ]

        return {
            "sample_size": int(len(df)),
            "overall_churn_rate": round(overall_rate, 2),
            "patterns": patterns,
            "recommendations": recommendations,
            "methodology_note": (
                "All metrics reflect statistical associations observed in Customer Churn (2).csv "
                "combined with model-predicted risk probabilities. Observational correlations do not "
                "establish direct causality; retention interventions should be validated via controlled A/B experiments."
            ),
        }

    def query_customers(
        self,
        *,
        gender: str | None = None,
        contract: str | None = None,
        internet_service: str | None = None,
        churn_status: str | None = None,
        risk_tier: str | None = None,
        min_tenure: int | None = None,
        max_tenure: int | None = None,
        min_charges: float | None = None,
        max_charges: float | None = None,
        search: str | None = None,
        sort_by: str = "churn_probability",
        sort_dir: str = "desc",
        page: int = 1,
        page_size: int = 20,
    ) -> dict[str, Any]:
        df = self.filter_dataframe(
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
        )

        allowed_sort = {
            "customerID",
            "tenure",
            "MonthlyCharges",
            "TotalCharges",
            "churn_probability",
            "Contract",
            "Churn",
            "risk_level",
        }
        col = sort_by if sort_by in allowed_sort else "churn_probability"
        ascending = sort_dir.lower() == "asc"
        df_sorted = df.sort_values(by=col, ascending=ascending, kind="mergesort")

        total = int(len(df_sorted))
        total_pages = max(1, (total + page_size - 1) // page_size)
        safe_page = max(1, min(page, total_pages))
        start = (safe_page - 1) * page_size
        end = start + page_size
        page_df = df_sorted.iloc[start:end]

        columns_to_return = [
            "customerID",
            *FEATURE_COLUMNS,
            "Churn",
            "prediction",
            "churn_probability",
            "risk_level",
        ]
        records = page_df[columns_to_return].to_dict(orient="records")

        return {
            "items": records,
            "total": total,
            "page": safe_page,
            "page_size": page_size,
            "total_pages": total_pages,
        }


analytics_service = AnalyticsService()
