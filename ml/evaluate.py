"""
Model evaluation helpers for computing authentic classification metrics,
ROC curves, confusion matrices, and feature importances.
"""

from __future__ import annotations

from typing import Any

import numpy as np
from sklearn.metrics import (
    accuracy_score,
    average_precision_score,
    classification_report,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
    roc_auc_score,
    roc_curve,
)
from sklearn.pipeline import Pipeline

from ml.preprocessing import CATEGORICAL_FEATURES, FEATURE_COLUMNS, NUMERIC_FEATURES


def downsample_roc_points(
    fpr: np.ndarray, tpr: np.ndarray, max_points: int = 60
) -> list[dict[str, float]]:
    """Downsample ROC curve points for lightweight JSON charting."""
    n = len(fpr)
    if n <= max_points:
        indices = np.arange(n)
    else:
        indices = np.unique(np.linspace(0, n - 1, max_points, dtype=int))
    return [
        {"fpr": round(float(fpr[i]), 4), "tpr": round(float(tpr[i]), 4)}
        for i in indices
    ]


def evaluate_classifier(
    name: str,
    model_key: str,
    pipeline: Pipeline,
    X_test: Any,
    y_test: np.ndarray,
    description: str,
    hyperparameters: dict[str, Any],
) -> dict[str, Any]:
    """Compute exact test-set evaluation metrics without synthetic values."""
    y_pred = pipeline.predict(X_test)
    has_proba = hasattr(pipeline, "predict_proba")
    y_prob = pipeline.predict_proba(X_test)[:, 1] if has_proba else None

    cm = confusion_matrix(y_test, y_pred)
    report = classification_report(y_test, y_pred, output_dict=True)

    roc_auc: float | None = None
    pr_auc: float | None = None
    roc_points: list[dict[str, float]] = []

    if y_prob is not None:
        roc_auc = round(float(roc_auc_score(y_test, y_prob)), 4)
        pr_auc = round(float(average_precision_score(y_test, y_prob)), 4)
        fpr, tpr, _ = roc_curve(y_test, y_prob)
        roc_points = downsample_roc_points(fpr, tpr)

    return {
        "key": model_key,
        "name": name,
        "description": description,
        "hyperparameters": hyperparameters,
        "test_samples": int(len(y_test)),
        "metrics": {
            "accuracy": round(float(accuracy_score(y_test, y_pred)), 4),
            "precision_churn": round(float(precision_score(y_test, y_pred, pos_label=1)), 4),
            "recall_churn": round(float(recall_score(y_test, y_pred, pos_label=1)), 4),
            "f1_churn": round(float(f1_score(y_test, y_pred, pos_label=1)), 4),
            "precision_weighted": round(float(report["weighted avg"]["precision"]), 4),
            "recall_weighted": round(float(report["weighted avg"]["recall"]), 4),
            "f1_weighted": round(float(report["weighted avg"]["f1-score"]), 4),
            "roc_auc": roc_auc,
            "pr_auc": pr_auc,
        },
        "class_report": {
            "retained": {
                "precision": round(float(report["0"]["precision"]), 4),
                "recall": round(float(report["0"]["recall"]), 4),
                "f1_score": round(float(report["0"]["f1-score"]), 4),
                "support": int(report["0"]["support"]),
            },
            "churned": {
                "precision": round(float(report["1"]["precision"]), 4),
                "recall": round(float(report["1"]["recall"]), 4),
                "f1_score": round(float(report["1"]["f1-score"]), 4),
                "support": int(report["1"]["support"]),
            },
        },
        "confusion_matrix": {
            "tn": int(cm[0, 0]),
            "fp": int(cm[0, 1]),
            "fn": int(cm[1, 0]),
            "tp": int(cm[1, 1]),
            "matrix": [[int(cm[0, 0]), int(cm[0, 1])], [int(cm[1, 0]), int(cm[1, 1])]],
        },
        "roc_curve": roc_points,
    }


def extract_grouped_feature_importance(pipeline: Pipeline) -> list[dict[str, Any]]:
    """
    Aggregate encoded feature importances (from RandomForest feature_importances_
    or LogisticRegression absolute coefficients) back to the 19 original columns.
    """
    preprocessor = pipeline.named_steps["preprocessor"]
    classifier = pipeline.named_steps["classifier"]

    if hasattr(classifier, "feature_importances_"):
        raw_scores = np.asarray(classifier.feature_importances_, dtype=float)
        method = "Mean Decrease in Impurity (Gini Importance)"
    elif hasattr(classifier, "coef_"):
        raw_scores = np.abs(np.asarray(classifier.coef_[0], dtype=float))
        method = "Absolute Standardized Coefficient Magnitude"
    else:
        return []

    ohe = preprocessor.named_transformers_["cat"].named_steps["encoder"]
    cat_feature_names = ohe.get_feature_names_out(CATEGORICAL_FEATURES)

    grouped: dict[str, float] = {col: 0.0 for col in FEATURE_COLUMNS}

    # Numeric features appear first in ColumnTransformer
    idx = 0
    for col in NUMERIC_FEATURES:
        grouped[col] = float(raw_scores[idx])
        idx += 1

    # Map one-hot encoded columns back to parent categorical column
    for encoded_name in cat_feature_names:
        score = float(raw_scores[idx])
        idx += 1
        for col in CATEGORICAL_FEATURES:
            prefix = f"{col}_"
            if encoded_name.startswith(prefix):
                grouped[col] += score
                break

    total = sum(grouped.values()) or 1.0
    results = [
        {
            "feature": col,
            "importance": round(val / total, 4),
            "raw_score": round(val, 4),
            "method": method,
        }
        for col, val in grouped.items()
    ]
    results.sort(key=lambda item: item["importance"], reverse=True)
    return results
