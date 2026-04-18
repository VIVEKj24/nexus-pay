from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import numpy as np
import os
import joblib

app = FastAPI(title="NexusPay Fraud Detection API", version="1.0.0")

# Allow CORS from Next.js dev server
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# EXACT feature order from the training notebook:
# X = df.drop(["fraud", "user_id", "txn_id"], axis=1, errors='ignore')
# Original CSV columns: user_id, txn_id, is_first_transaction, time_gap,
#   coin_used_before_settlement, retry_count, failure_reason, account_age_days,
#   txn_amount, avg_user_amount, same_biller_failures, device_count, fraud
# After dropping fraud/user_id/txn_id and adding amount_deviation:
FEATURE_ORDER = [
    "is_first_transaction",
    "time_gap",
    "coin_used_before_settlement",
    "retry_count",
    "failure_reason",           # encoded as int (0-5) — called 'failure_reason' in training data
    "account_age_days",
    "txn_amount",
    "avg_user_amount",
    "same_biller_failures",
    "device_count",
    "amount_deviation",         # computed as txn_amount / avg_user_amount
]

# Load the pre-trained RandomForestClassifier model
model = None
model_path = os.path.join(os.path.dirname(__file__), "model.pkl")
try:
    if os.path.exists(model_path):
        model = joblib.load(model_path)
        print(f"✅ Loaded RandomForestClassifier model from {model_path}")
        print(f"   Model expects {model.n_features_in_} features")
    else:
        print(f"⚠️ model.pkl not found at {model_path}. Using mock scorer.")
except Exception as e:
    print(f"⚠️ Failed to load model: {e}. Using mock scorer.")


class FraudInput(BaseModel):
    features: dict


@app.post("/predict")
def predict(data: FraudInput):
    """
    Predict fraud probability for a transaction.
    
    Input: Feature dict with keys matching FEATURE_ORDER.
    The 'failure_reason_encoded' key is mapped to 'failure_reason'.
    The 'amount_deviation' is computed as txn_amount / avg_user_amount.
    
    Output: predicted_class ('fraud' | 'not_fraud') and score (0.0 - 1.0).
    """
    # Build the feature vector in the exact training order
    features = data.features
    
    # Map from API naming to model naming
    vector_values = []
    for f in FEATURE_ORDER:
        if f == "failure_reason":
            # The training used 'failure_reason' but our API sends 'failure_reason_encoded'
            val = features.get("failure_reason_encoded", features.get("failure_reason", 0))
        elif f == "amount_deviation":
            # Compute if not provided — training computed as txn_amount / avg_user_amount
            if "amount_deviation" in features:
                val = features["amount_deviation"]
            else:
                txn = float(features.get("txn_amount", 0))
                avg = float(features.get("avg_user_amount", 1))
                val = txn / avg if avg > 0 else 0
        elif f == "is_first_transaction":
            val = int(bool(features.get(f, 0)))
        elif f == "coin_used_before_settlement":
            val = int(bool(features.get(f, 0)))
        else:
            val = features.get(f, 0)
        vector_values.append(float(val))
    
    vector = np.array([vector_values])

    if model is not None:
        # Use the real pre-trained RandomForestClassifier
        try:
            score = float(model.predict_proba(vector)[0][1])
        except Exception as e:
            print(f"Model prediction error: {e}")
            # Fallback to mock
            score = _mock_score(features)
    else:
        score = _mock_score(features)

    predicted_class = "fraud" if score > 0.5 else "not_fraud"

    return {
        "predicted_class": predicted_class,
        "score": round(score, 4),
    }


def _mock_score(features: dict) -> float:
    """Fallback mock scorer when model is not available."""
    weights = {
        "same_biller_failures": 0.223,
        "amount_deviation": 0.221,
        "retry_count": 0.197,
        "device_count": 0.163,
        "time_gap": 0.136,
        "failure_reason_encoded": 0.038,
        "txn_amount": 0.014,
        "coin_used_before_settlement": 0.008,
        "is_first_transaction": 0.0001,
    }

    raw_score = 0
    raw_score += min(1, float(features.get("same_biller_failures", 0)) / 3) * weights["same_biller_failures"]
    
    amount_dev = features.get("amount_deviation")
    if amount_dev is None:
        txn = float(features.get("txn_amount", 0))
        avg = float(features.get("avg_user_amount", 1))
        amount_dev = txn / avg if avg > 0 else 0
    raw_score += min(1, float(amount_dev) / 2) * weights["amount_deviation"]
    
    raw_score += min(1, float(features.get("retry_count", 0)) / 3) * weights["retry_count"]
    raw_score += min(1, max(0, float(features.get("device_count", 1)) - 1) / 3) * weights["device_count"]
    raw_score += (1 if float(features.get("failure_reason_encoded", features.get("failure_reason", 0))) > 0 else 0) * weights["failure_reason_encoded"]
    raw_score += (1 if features.get("coin_used_before_settlement", 0) else 0) * weights["coin_used_before_settlement"]

    score = min(1.0, max(0.0, raw_score + np.random.uniform(-0.05, 0.05)))
    return float(score)


@app.get("/health")
def health():
    return {
        "status": "healthy",
        "model_loaded": model is not None,
        "feature_order": FEATURE_ORDER,
        "model_type": str(type(model).__name__) if model else None,
    }
