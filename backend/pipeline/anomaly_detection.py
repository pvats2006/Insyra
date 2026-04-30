import logging
import pandas as pd
import numpy as np
from scipy.stats import zscore
from sklearn.ensemble import IsolationForest

logger = logging.getLogger(__name__)

class AnomalyDetector:
    def detect_anomalies(self, passport) -> dict:
        df = passport.df if hasattr(passport, 'df') else passport
        logger.info("Starting anomaly detection...")
        
        numeric_cols = df.select_dtypes(include=[np.number]).columns.tolist()
        
        if not numeric_cols:
            logger.info("No numeric columns found for anomaly detection.")
            return {
                "zscore_anomalies": {},
                "isolation_forest_count": 0,
                "total_anomalies": 0,
                "anomaly_percentage": 0.0,
                "anomaly_indices": []
            }
            
        clean_df = df[numeric_cols].dropna()
        if len(clean_df) == 0:
            logger.warning("No valid rows left after dropping NaNs in numeric columns.")
            return {
                "zscore_anomalies": {},
                "isolation_forest_count": 0,
                "total_anomalies": 0,
                "anomaly_percentage": 0.0,
                "anomaly_indices": []
            }

        zscore_anomalies = {}
        global_zscore_outliers = pd.Series(False, index=clean_df.index)
        
        try:
            for col in numeric_cols:
                z_scores = np.abs(zscore(clean_df[col]))
                outliers = z_scores > 3
                zscore_anomalies[str(col)] = int(outliers.sum())
                global_zscore_outliers = global_zscore_outliers | outliers
        except ValueError as e:
            raise ValueError(f"Value error during Z-score computation: {e}") from e

        try:
            iso_forest = IsolationForest(contamination=0.05, random_state=42)
            preds = iso_forest.fit_predict(clean_df)
            iso_outliers = (preds == -1)
            isolation_forest_count = int(iso_outliers.sum())
        except ValueError as e:
            raise ValueError(f"Value error during Isolation Forest computation: {e}") from e
            
        combined_anomalies = global_zscore_outliers | iso_outliers
        total_anomalies = int(combined_anomalies.sum())
        
        anomaly_percentage = float(round((total_anomalies / len(df)) * 100, 2))
        anomaly_indices = [int(idx) for idx in clean_df[combined_anomalies].index[:100]]
        
        logger.info("Anomaly detection completed [OK]")
        return {
            "zscore_anomalies": zscore_anomalies,
            "isolation_forest_count": isolation_forest_count,
            "total_anomalies": total_anomalies,
            "anomaly_percentage": anomaly_percentage,
            "anomaly_indices": anomaly_indices
        }

    def get_anomaly_report(self) -> str:
        return "AnomalyDetector identifies anomalies using Z-score and Isolation Forest."
