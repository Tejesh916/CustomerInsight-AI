# ChurnIQ — CustomerInsight AI

**Predict Churn. Retain Customers. Grow Revenue.**

ChurnIQ is a full-stack AI-powered Customer Churn Prediction & Retention Analytics platform built on the existing [Customer-Churn-Prediction](https://github.com/Tejesh916/Customer-Churn-Prediction) machine learning repository (`ChurnPrediction.ipynb` and `Customer Churn (2).csv`).

---

## Architecture Overview

- **ML Pipeline (`ml/`)**: Reproducible, leak-free `scikit-learn` `ColumnTransformer` + classifier benchmarking (`Random Forest`, `Logistic Regression`, `Decision Tree`, `Support Vector Machine`, `K-Nearest Neighbors`) persisted to `artifacts/`.
- **Backend (`backend/`)**: FastAPI REST API serving real-time single & batch CSV churn predictions, per-customer driver attribution, cohort analytics, customer explorer pagination, model metrics, and non-destructive CSV data auditing.
- **Frontend (`frontend/`)**: React + Vite + Tailwind CSS + Recharts + Framer Motion enterprise SaaS dashboard with a marketing landing page and 8 interactive dashboard modules.

---

## Dataset & Model Foundation

- **Dataset**: `Customer Churn (2).csv` — **7,043 rows × 21 columns** (`customerID`, demographics, service subscriptions, contract & billing attributes, `MonthlyCharges`, `TotalCharges`, and `Churn` target: `5,174 No / 1,869 Yes`, `26.54%` churn rate).
- **Cleaning & Preprocessing**: Converts `TotalCharges` to numeric (handling 11 blank rows where `tenure == 0`), normalizes `SeniorCitizen` (`0/1` → `No/Yes`), standardizes numeric features (`tenure`, `MonthlyCharges`, `TotalCharges`), and one-hot encodes categorical features inside a `ColumnTransformer` fit strictly on the 70% training split.
- **Evaluated Models (Stratified 70/30 Split, n = 2,110 test accounts)**:
  - **Random Forest (500 trees, max_leaf_nodes=30)**: Accuracy `81.00%` · ROC-AUC `0.8582` · Selected Production Model
  - **Logistic Regression**: Accuracy `81.09%` · Churn F1 `0.6182` · ROC-AUC `0.8577`
  - **Support Vector Machine (SVC)**: Accuracy `80.85%` · ROC-AUC `0.8072`
  - **K-Nearest Neighbors (k=11)**: Accuracy `78.20%` · ROC-AUC `0.8163`
  - **Decision Tree (max_depth=6)**: Accuracy `78.10%` · ROC-AUC `0.8339`

---

## Local Development Setup

### 1. Train ML Artifacts & Start Backend (FastAPI)

```bash
# Create virtual environment and install dependencies
python -m venv backend/.venv
backend/.venv/Scripts/activate   # Windows
# source backend/.venv/bin/activate  # macOS/Linux

pip install -r backend/requirements.txt

# Train models and export artifacts to artifacts/
python -m ml.train

# Start FastAPI server
uvicorn backend.app.main:app --reload --host 127.0.0.1 --port 8000
```

### 2. Start Frontend (React + Vite)

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Open `http://127.0.0.1:5173`.

---

## Environment Variables

### Backend (`backend/.env.example`)
- `ALLOWED_ORIGINS`: Comma-separated list of allowed frontend origins (e.g. `https://churniq-frontend.onrender.com`)
- `HIGH_RISK_THRESHOLD`: Probability threshold for High Risk (default `0.60`)
- `MEDIUM_RISK_THRESHOLD`: Probability threshold for Medium Risk (default `0.35`)
- `MAX_UPLOAD_MB`: Maximum CSV upload size in MB (default `15`)

### Frontend (`frontend/.env.example`)
- `VITE_API_BASE_URL`: Full URL of the deployed FastAPI backend (e.g. `https://churniq-backend.onrender.com`)

---

## Render Deployment

The repository includes a ready-to-deploy [`render.yaml`](render.yaml) Blueprint:

1. **Backend (Render Web Service)**:
   - **Build Command**: `pip install -r backend/requirements.txt && python -m ml.train`
   - **Start Command**: `uvicorn backend.app.main:app --host 0.0.0.0 --port $PORT`
   - **Health Check Path**: `/api/health`
   - **Env Var**: `ALLOWED_ORIGINS=https://<your-frontend>.onrender.com`

2. **Frontend (Render Static Site)**:
   - **Build Command**: `cd frontend && npm install && npm run build`
   - **Publish Directory**: `frontend/dist`
   - **Env Var**: `VITE_API_BASE_URL=https://<your-backend>.onrender.com`
