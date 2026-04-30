import logging
import pandas as pd
import numpy as np

logger = logging.getLogger(__name__)

class ProfilerAgent:
    def profile(self, passport, metadata: dict = None) -> dict:
        df = passport.df if hasattr(passport, 'df') else passport
        
        logger.info("Starting data profiling...")
        
        shape = {"rows": int(df.shape[0]), "columns": int(df.shape[1])}
        
        numeric_columns = df.select_dtypes(include=[np.number]).columns.tolist()
        categorical_columns = df.select_dtypes(include=['object', 'category', 'bool']).columns.tolist()
        datetime_columns = df.select_dtypes(include=['datetime64', 'timedelta64']).columns.tolist()
        
        missing_values = {str(col): int(count) for col, count in df.isnull().sum().items()}
        missing_percentage = {str(col): float(pct) for col, pct in (df.isnull().sum() / len(df) * 100).items()}
        
        data_types = {str(col): str(dtype) for col, dtype in df.dtypes.items()}
        cardinality = {str(col): int(nunique) for col, nunique in df.nunique().items()}
        
        relationships = {"high_correlations": []}
        if len(numeric_columns) > 1:
            try:
                corr_matrix = df[numeric_columns].corr().abs()
                upper = corr_matrix.where(np.triu(np.ones(corr_matrix.shape), k=1).astype(bool))
                
                for col1 in upper.columns:
                    for col2 in upper.index:
                        val = upper.loc[col2, col1]
                        if pd.notna(val) and val > 0.7:
                            orig_val = df[col1].corr(df[col2])
                            relationships["high_correlations"].append({
                                "column1": str(col1),
                                "column2": str(col2),
                                "correlation": float(orig_val)
                            })
            except Exception as e:
                logger.warning(f"Failed to compute correlations: {e}")
                
        memory_mb = float(df.memory_usage(deep=True).sum() / (1024 * 1024))
        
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
                    
        result = {
            "shape": shape,
            "numeric_columns": numeric_columns,
            "categorical_columns": categorical_columns,
            "datetime_columns": datetime_columns,
            "missing_values": missing_values,
            "missing_percentage": missing_percentage,
            "data_types": data_types,
            "cardinality": cardinality,
            "relationships": relationships,
            "memory_mb": memory_mb,
            "descriptive_stats": clean_desc
        }
        
        logger.info("Profiling complete [OK]")
        return result
        
    def get_summary(self) -> str:
        return "ProfilerAgent computes data shapes, missing values, cardinality, and high correlations."
