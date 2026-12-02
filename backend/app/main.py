"""FastAPI application entrypoint for ChurnIQ."""

from __future__ import annotations

import sys
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

BACKEND_DIR = Path(__file__).resolve().parent.parent
BASE_DIR = BACKEND_DIR.parent
for p in (str(BACKEND_DIR), str(BASE_DIR)):
    if p not in sys.path:
        sys.path.insert(0, p)

from app.config import get_allowed_origins  # noqa: E402
from app.routes import customers, dashboard, data, health, model, predict  # noqa: E402
from app.services.analytics_service import analytics_service  # noqa: E402
from app.services.ml_service import ml_service  # noqa: E402


@asynccontextmanager
async def lifespan(_app: FastAPI):
    ml_service.load_or_train()
    analytics_service.load_and_score()
    yield


app = FastAPI(
    title="ChurnIQ — CustomerInsight AI API",
    description=(
        "Production ML inference and retention analytics API built on the "
        "Customer Churn Prediction dataset and scikit-learn pipeline."
    ),
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=get_allowed_origins(),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health.router)
app.include_router(dashboard.router)
app.include_router(customers.router)
app.include_router(model.router)
app.include_router(predict.router)
app.include_router(data.router)


@app.get("/")
def root() -> dict:
    return {
        "service": "ChurnIQ — CustomerInsight AI API",
        "docs": "/docs",
        "health": "/api/health",
    }
