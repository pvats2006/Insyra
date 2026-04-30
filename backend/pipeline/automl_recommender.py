import logging
import pandas as pd
import numpy as np
import time
from sklearn.model_selection import cross_val_score
from sklearn.preprocessing import LabelEncoder
from sklearn.linear_model import LogisticRegression, LinearRegression
from sklearn.ensemble import RandomForestClassifier, GradientBoostingClassifier, RandomForestRegressor, GradientBoostingRegressor

logger = logging.getLogger(__name__)

class AutoMLRecommender:
    def recommend_models(self, df, target_column, profile_results) -> dict:
        if target_column is None or target_column not in df.columns:
            logger.info("Target column not provided or not found. Using clustering mode heuristics.")
            return {
                "recommendations": [
                    {"model": "KMeans", "cv_score": 0.0, "reason": "Default clustering", "library": "scikit-learn"},
                    {"model": "DBSCAN", "cv_score": 0.0, "reason": "Density based clustering", "library": "scikit-learn"}
                ],
                "problem_type": "clustering",
                "evaluation_note": "No target column provided; clustering recommended."
            }

        clean_df = df.dropna()
        if len(clean_df) < 10:
            logger.warning("Not enough valid data rows after dropping NaNs.")
            return {
                "recommendations": [],
                "problem_type": "unknown",
                "evaluation_note": "Insufficient data."
            }

        y = clean_df[target_column]
        X = clean_df.drop(columns=[target_column])
        
        cat_cols = X.select_dtypes(include=['object', 'category', 'bool']).columns
        for col in cat_cols:
            le = LabelEncoder()
            try:
                X[col] = le.fit_transform(X[col].astype(str))
            except TypeError as e:
                logger.warning(f"TypeError encoding {col}: {e}")
            except ValueError as e:
                logger.warning(f"ValueError encoding {col}: {e}")
                
        if y.dtype == 'object' or y.nunique() < 20:
            problem_type = "classification"
            le_y = LabelEncoder()
            try:
                y = le_y.fit_transform(y.astype(str))
            except TypeError as e:
                logger.warning(f"TypeError encoding target: {e}")
            except ValueError as e:
                logger.warning(f"ValueError encoding target: {e}")
            
            models = [
                ("LogisticRegression", LogisticRegression(max_iter=200), "Linear baseline classifier"),
                ("RandomForestClassifier", RandomForestClassifier(n_estimators=50, random_state=42), "Robust ensemble classifier"),
                ("GradientBoostingClassifier", GradientBoostingClassifier(n_estimators=50, random_state=42), "High performance tree classifier")
            ]
            scoring = 'f1_weighted'
        else:
            problem_type = "regression"
            models = [
                ("LinearRegression", LinearRegression(), "Linear baseline regressor"),
                ("RandomForestRegressor", RandomForestRegressor(n_estimators=50, random_state=42), "Robust ensemble regressor"),
                ("GradientBoostingRegressor", GradientBoostingRegressor(n_estimators=50, random_state=42), "High performance tree regressor")
            ]
            scoring = 'r2'

        recommendations = []
        timeout_s = 30.0
        started_at = time.perf_counter()
        timed_out = False

        for name, model, reason in models:
            if (time.perf_counter() - started_at) >= timeout_s:
                timed_out = True
                logger.warning("AutoML evaluation exceeded time budget.")
                recommendations.append({
                    "model": name,
                    "cv_score": 0.0,
                    "reason": reason + " (Heuristic: skipped due to timeout)",
                    "library": "scikit-learn"
                })
                continue

            try:
                scores = cross_val_score(model, X, y, cv=3, scoring=scoring)
                cv_score = float(np.mean(scores))
                recommendations.append({
                    "model": name,
                    "cv_score": round(cv_score, 4),
                    "reason": reason,
                    "library": "scikit-learn"
                })
            except ValueError as e:
                logger.warning(f"ValueError evaluating {name}: {e}")
            except TypeError as e:
                logger.warning(f"TypeError evaluating {name}: {e}")

        if timed_out:
            evaluation_note = "Timeout reached. Returning partial heuristics."
            model_names = {r["model"] for r in recommendations}
            for name, _, reason in models:
                if name not in model_names:
                    recommendations.append({
                        "model": name,
                        "cv_score": 0.0,
                        "reason": reason + " (Heuristic: skipped due to timeout)",
                        "library": "scikit-learn"
                    })
        else:
            evaluation_note = "Completed full cross-validation."
            
        recommendations = sorted(recommendations, key=lambda x: x["cv_score"], reverse=True)[:3]

        return {
            "recommendations": recommendations,
            "problem_type": problem_type,
            "evaluation_note": evaluation_note
        }

    def get_recommendation_summary(self) -> str:
        return "AutoMLRecommender suggests top ML models based on 3-fold cross validation."
