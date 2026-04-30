import logging
import pandas as pd
import numpy as np

logger = logging.getLogger(__name__)

class EDAModule:
    def perform_eda(self, passport) -> dict:
        df = passport.df if hasattr(passport, 'df') else passport
        logger.info("Performing EDA...")

        numeric_cols = df.select_dtypes(include=[np.number]).columns.tolist()
        categorical_cols = df.select_dtypes(include=['object', 'category', 'bool']).columns.tolist()

        desc = df.describe(include='all').to_dict()
        clean_desc = {}
        for col, stats in desc.items():
            clean_desc[str(col)] = {}
            for stat_name, stat_val in stats.items():
                if pd.isna(stat_val):
                    clean_desc[str(col)][str(stat_name)] = None
                elif isinstance(stat_val, (np.integer, np.int64, np.int32)):
                    clean_desc[str(col)][str(stat_name)] = int(stat_val)
                elif isinstance(stat_val, (np.floating, np.float64, np.float32)):
                    clean_desc[str(col)][str(stat_name)] = float(stat_val)
                else:
                    clean_desc[str(col)][str(stat_name)] = str(stat_val)

        skewness = {}
        kurtosis = {}
        if len(numeric_cols) > 0:
            skew_series = df[numeric_cols].skew()
            kurt_series = df[numeric_cols].kurtosis()
            for col in numeric_cols:
                if pd.notna(skew_series[col]):
                    skewness[str(col)] = float(skew_series[col])
                if pd.notna(kurt_series[col]):
                    kurtosis[str(col)] = float(kurt_series[col])

        correlations = {}
        if len(numeric_cols) > 1:
            try:
                corr_matrix = df[numeric_cols].corr()
                for col1 in corr_matrix.columns:
                    correlations[str(col1)] = {}
                    for col2 in corr_matrix.index:
                        val = corr_matrix.loc[col2, col1]
                        if pd.notna(val):
                            correlations[str(col1)][str(col2)] = float(val)
            except ValueError as e:
                logger.warning(f"Failed to compute correlations: {e}")
            except TypeError as e:
                logger.warning(f"Failed to compute correlations: {e}")

        value_counts = {}
        for col in categorical_cols:
            try:
                counts = df[col].value_counts().head(20).to_dict()
                clean_counts = {}
                for k, v in counts.items():
                    clean_counts[str(k)] = int(v)
                value_counts[str(col)] = clean_counts
            except ValueError as e:
                logger.warning(f"Failed to compute value counts for {col}: {e}")
            except TypeError as e:
                logger.warning(f"TypeError computing value counts for {col}: {e}")

        outlier_summary = {}
        for col in numeric_cols:
            try:
                series = df[col].dropna()
                if len(series) > 0:
                    q1 = float(np.percentile(series, 25))
                    q3 = float(np.percentile(series, 75))
                    iqr = q3 - q1
                    lower_fence = q1 - 1.5 * iqr
                    upper_fence = q3 + 1.5 * iqr
                    outlier_count = int(((series < lower_fence) | (series > upper_fence)).sum())
                    
                    outlier_summary[str(col)] = {
                        "q1": q1,
                        "q3": q3,
                        "iqr": iqr,
                        "lower_fence": lower_fence,
                        "upper_fence": upper_fence,
                        "outlier_count": outlier_count
                    }
            except TypeError as e:
                logger.warning(f"TypeError computing outliers for {col}: {e}")
            except ValueError as e:
                logger.warning(f"ValueError computing outliers for {col}: {e}")

        logger.info("EDA completed [OK]")
        return {
            "descriptive_stats": clean_desc,
            "skewness": skewness,
            "kurtosis": kurtosis,
            "correlations": correlations,
            "value_counts": value_counts,
            "outlier_summary": outlier_summary
        }
