import logging
import pandas as pd
import numpy as np

logger = logging.getLogger(__name__)

class FeatureEngineer:
    def suggest_features(self, passport, target_column=None, profile_results=None) -> dict:
        df = passport.df if hasattr(passport, 'df') else passport
        logger.info("Generating feature engineering suggestions...")
        
        suggestions = []
        
        if profile_results is None:
            profile_results = {}
            
        numeric_cols = df.select_dtypes(include=[np.number]).columns.tolist()
        categorical_cols = df.select_dtypes(include=['object', 'category', 'bool']).columns.tolist()
        
        try:
            if numeric_cols:
                skew_series = df[numeric_cols].skew()
                for col in numeric_cols:
                    skew_val = skew_series[col]
                    if pd.notna(skew_val):
                        if abs(skew_val) > 2:
                            suggestions.append({
                                "column": str(col),
                                "suggestion": "Apply log transform",
                                "reason": f"Highly skewed distribution (skew={skew_val:.2f})",
                                "priority": "high"
                            })
                        elif abs(skew_val) > 1:
                            suggestions.append({
                                "column": str(col),
                                "suggestion": "Apply log transform",
                                "reason": f"Moderately skewed distribution (skew={skew_val:.2f})",
                                "priority": "medium"
                            })
        except ValueError as e:
            logger.warning(f"ValueError while computing skewness: {e}")
        except TypeError as e:
            logger.warning(f"TypeError while computing skewness: {e}")

        try:
            for col in categorical_cols:
                nunique = df[col].nunique()
                if nunique < 10:
                    suggestions.append({
                        "column": str(col),
                        "suggestion": "One-hot encode",
                        "reason": f"Low cardinality categorical ({nunique} unique values)",
                        "priority": "high"
                    })
        except TypeError as e:
            logger.warning(f"TypeError evaluating cardinality: {e}")
            
        try:
            missing_pct = (df.isnull().sum() / len(df)) * 100
            for col in df.columns:
                pct = missing_pct[col]
                if pd.notna(pct):
                    if pct > 30:
                        suggestions.append({
                            "column": str(col),
                            "suggestion": "Consider dropping column",
                            "reason": f"High missing values ({pct:.1f}%)",
                            "priority": "high"
                        })
                    elif pct > 5:
                        suggestions.append({
                            "column": str(col),
                            "suggestion": "Apply imputation",
                            "reason": f"Moderate missing values ({pct:.1f}%)",
                            "priority": "medium"
                        })
        except TypeError as e:
            logger.warning(f"TypeError checking missing values: {e}")

        if len(numeric_cols) > 1:
            try:
                corr_matrix = df[numeric_cols].corr().abs()
                upper = corr_matrix.where(np.triu(np.ones(corr_matrix.shape), k=1).astype(bool))
                for col1 in upper.columns:
                    for col2 in upper.index:
                        val = upper.loc[col2, col1]
                        if pd.notna(val) and val > 0.95:
                            suggestions.append({
                                "column": str(col1),
                                "suggestion": "Remove multicollinear feature",
                                "reason": f"Highly correlated with {col2} (r={val:.2f})",
                                "priority": "high"
                            })
            except ValueError as e:
                logger.warning(f"ValueError computing correlation for multicollinearity: {e}")
            except KeyError as e:
                logger.warning(f"KeyError accessing correlation matrix: {e}")

        logger.info("Feature suggestions complete [OK]")
        return {"suggestions": suggestions}

    def get_feature_summary(self) -> str:
        return "FeatureEngineer generates transformations, encoding, and imputation suggestions."
