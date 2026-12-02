"""
Reproducible ML training, multi-model evaluation, and artifact export for ChurnIQ.
Run from project root:
    python -m ml.train
"""

from __future__ import annotations

import json
import shutil
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import joblib
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split
from sklearn.neighbors import KNeighborsClassifier
from sklearn.pipeline import Pipeline
from sklearn.svm import SVC
from sklearn.tree import DecisionTreeClassifier

from ml.evaluate import evaluate_classifier, extract_grouped_feature_importance
from ml.preprocessing import (
    FEATURE_COLUMNS,
    TARGET_COLUMN,
    build_preprocessor,
    clean_raw_dataframe,
)

ROOT_DIR = Path(__file__).resolve().parent.parent
PRIMARY_CSV = ROOT_DIR / "Customer Churn (2).csv"
DATA_DIR = ROOT_DIR / "data"
DATA_CSV = DATA_DIR / "customer_churn.csv"
ARTIFACTS_DIR = ROOT_DIR / "artifacts"
PIPELINE_PATH = ARTIFACTS_DIR / "churn_pipeline.joblib"
METRICS_PATH = ARTIFACTS_DIR / "evaluation_metrics.json"
FEATURE_IMPORTANCE_PATH = ARTIFACTS_DIR / "feature_importance.json"

# Exact baseline metrics reported in ChurnPrediction.ipynb (test_size=0.30, n=2110)
NOTEBOOK_BASELINE_RESULTS: list[dict[str, Any]] = [
    {
        "name": "Random Forest (Notebook)",
        "accuracy": 0.8137,
        "precision_churn": 0.71,
        "recall_churn": 0.51,
        "f1_churn": 0.59,
        "roc_auc": None,
        "notes": "Notebook Cell 43-44: 500 trees, max_leaf_nodes=30, LabelEncoder applied pre-split.",
    },
    {
        "name": "SVM (Notebook)",
        "accuracy": 0.8076,
        "precision_churn": 0.69,
        "recall_churn": 0.50,
        "f1_churn": 0.58,
        "roc_auc": None,
        "notes": "Notebook Cell 41-42: SVC(random_state=1), LabelEncoder applied pre-split.",
    },
    {
        "name": "Logistic Regression (Notebook)",
        "accuracy": 0.8043,
        "precision_churn": 0.65,
        "recall_churn": 0.57,
        "f1_churn": 0.61,
        "roc_auc": None,
        "notes": "Notebook Cell 47-48: default LogisticRegression(), LabelEncoder applied pre-split.",
    },
    {
        "name": "KNN (Notebook)",
        "accuracy": 0.7758,
        "precision_churn": 0.59,
        "recall_churn": 0.52,
        "f1_churn": 0.55,
        "roc_auc": None,
        "notes": "Notebook Cell 39-40: KNeighborsClassifier(n_neighbors=11), LabelEncoder applied pre-split.",
    },
]


def resolve_dataset_path() -> Path:
    """Resolve the source dataset path and ensure data/customer_churn.csv exists."""
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    if PRIMARY_CSV.exists():
        if not DATA_CSV.exists():
            shutil.copy2(PRIMARY_CSV, DATA_CSV)
        return PRIMARY_CSV
    if DATA_CSV.exists():
        return DATA_CSV
    raise FileNotFoundError(
        f"Dataset not found at {PRIMARY_CSV} or {DATA_CSV}."
    )


def train_and_evaluate() -> dict[str, Any]:
    """Train candidate models, evaluate on stratified 70/30 split, and save best pipeline."""
    dataset_path = resolve_dataset_path()
    raw_df = pd.read_csv(dataset_path)
    cleaned_df = clean_raw_dataframe(raw_df, drop_zero_tenure=True, require_target=True)

    X = cleaned_df[FEATURE_COLUMNS]
    y = cleaned_df[TARGET_COLUMN].to_numpy()

    X_train, X_test, y_train, y_test = train_test_split(
        X,
        y,
        test_size=0.30,
        random_state=40,
        stratify=y,
    )

    candidates: list[dict[str, Any]] = [
        {
            "key": "logistic_regression",
            "name": "Logistic Regression",
            "estimator": LogisticRegression(max_iter=1000, random_state=40),
            "description": (
                "Linear classification baseline over one-hot encoded categorical features "
                "and standardized numeric features. Delivers calibrated probabilities and "
                "transparent feature weights."
            ),
            "hyperparameters": {"max_iter": 1000, "solver": "lbfgs", "random_state": 40},
        },
        {
            "key": "random_forest",
            "name": "Random Forest",
            "estimator": RandomForestClassifier(
                n_estimators=500,
                oob_score=True,
                n_jobs=-1,
                random_state=50,
                max_features="sqrt",
                max_leaf_nodes=30,
            ),
            "description": (
                "Ensemble of 500 regularized decision trees matching the notebook's "
                "configuration (max_features='sqrt', max_leaf_nodes=30) with leak-free "
                "one-hot preprocessing."
            ),
            "hyperparameters": {
                "n_estimators": 500,
                "max_features": "sqrt",
                "max_leaf_nodes": 30,
                "oob_score": True,
                "random_state": 50,
            },
        },
        {
            "key": "decision_tree",
            "name": "Decision Tree",
            "estimator": DecisionTreeClassifier(
                max_depth=6,
                min_samples_leaf=20,
                random_state=40,
            ),
            "description": (
                "Interpretable depth-constrained tree classifier (imported in notebook "
                "Cell 2 and rigorously evaluated here with pruning to avoid overfitting)."
            ),
            "hyperparameters": {
                "max_depth": 6,
                "min_samples_leaf": 20,
                "random_state": 40,
            },
        },
        {
            "key": "svm",
            "name": "Support Vector Machine (SVC)",
            "estimator": SVC(probability=True, random_state=1),
            "description": (
                "RBF-kernel Support Vector Classifier with Platt probability scaling "
                "enabled for ROC-AUC and churn probability scoring."
            ),
            "hyperparameters": {"kernel": "rbf", "probability": True, "random_state": 1},
        },
        {
            "key": "knn",
            "name": "K-Nearest Neighbors",
            "estimator": KNeighborsClassifier(n_neighbors=11),
            "description": (
                "Distance-based neighbor classifier (k=11) over standardized numeric "
                "and one-hot encoded service attributes."
            ),
            "hyperparameters": {"n_neighbors": 11},
        },
    ]

    trained_pipelines: dict[str, Pipeline] = {}
    evaluations: list[dict[str, Any]] = []

    for spec in candidates:
        pipeline = Pipeline(
            steps=[
                ("preprocessor", build_preprocessor()),
                ("classifier", spec["estimator"]),
            ]
        )
        pipeline.fit(X_train, y_train)
        trained_pipelines[spec["key"]] = pipeline

        eval_result = evaluate_classifier(
            name=spec["name"],
            model_key=spec["key"],
            pipeline=pipeline,
            X_test=X_test,
            y_test=y_test,
            description=spec["description"],
            hyperparameters=spec["hyperparameters"],
        )
        evaluations.append(eval_result)

    # Select best validated model by ROC-AUC, then F1 (churn), then accuracy
    best_eval = max(
        evaluations,
        key=lambda item: (
            item["metrics"]["roc_auc"] or 0.0,
            item["metrics"]["f1_churn"],
            item["metrics"]["accuracy"],
        ),
    )
    best_key = best_eval["key"]
    best_pipeline = trained_pipelines[best_key]

    # Extract grouped feature importances from best model (and RF if different)
    best_importance = extract_grouped_feature_importance(best_pipeline)
    rf_importance = (
        extract_grouped_feature_importance(trained_pipelines["random_forest"])
        if "random_forest" in trained_pipelines
        else []
    )

    ARTIFACTS_DIR.mkdir(parents=True, exist_ok=True)
    joblib.dump(
        {
            "pipeline": best_pipeline,
            "model_key": best_key,
            "model_name": best_eval["name"],
            "feature_columns": FEATURE_COLUMNS,
            "trained_at": datetime.now(timezone.utc).isoformat(),
            "metrics": best_eval["metrics"],
        },
        PIPELINE_PATH,
    )

    payload = {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "dataset": {
            "source_file": dataset_path.name,
            "raw_rows": int(len(raw_df)),
            "cleaned_rows": int(len(cleaned_df)),
            "dropped_zero_tenure_rows": int(len(raw_df) - len(cleaned_df)),
            "train_rows": int(len(X_train)),
            "test_rows": int(len(X_test)),
            "split_strategy": "Stratified 70/30 split (random_state=40)",
            "preprocessing": (
                "Leak-free ColumnTransformer fit on training split only: "
                "Median imputation + StandardScaler for numeric features; "
                "Most-frequent imputation + OneHotEncoder(handle_unknown='ignore') for categorical features."
            ),
        },
        "selected_model": {
            "key": best_key,
            "name": best_eval["name"],
            "selection_criterion": "Highest validated Test ROC-AUC (tie-broken by Churn F1-score and Accuracy)",
            "metrics": best_eval["metrics"],
            "hyperparameters": best_eval["hyperparameters"],
        },
        "models": evaluations,
        "notebook_baseline_models": NOTEBOOK_BASELINE_RESULTS,
    }

    with open(METRICS_PATH, "w", encoding="utf-8") as f:
        json.dump(payload, f, indent=2)

    importance_payload = {
        "selected_model_name": best_eval["name"],
        "selected_model_importance": best_importance,
        "random_forest_importance": rf_importance,
    }
    with open(FEATURE_IMPORTANCE_PATH, "w", encoding="utf-8") as f:
        json.dump(importance_payload, f, indent=2)

    return payload


if __name__ == "__main__":
    summary = train_and_evaluate()
    print(f"Selected Model: {summary['selected_model']['name']}")
    print(f"Selected Metrics: {json.dumps(summary['selected_model']['metrics'], indent=2)}")
    for m in summary["models"]:
        print(
            f" - {m['name']}: acc={m['metrics']['accuracy']:.4f}, "
            f"prec={m['metrics']['precision_churn']:.4f}, "
            f"rec={m['metrics']['recall_churn']:.4f}, "
            f"f1={m['metrics']['f1_churn']:.4f}, "
            f"roc_auc={m['metrics']['roc_auc']}"
        )
