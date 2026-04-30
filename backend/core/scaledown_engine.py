import logging
import math
from datetime import datetime
from pathlib import Path
import pandas as pd
import numpy as np
from scipy.stats import zscore

from config import SCALEDOWN_CONFIG, CLEANED_DIR
from core.data_loader import DataFramePassport

logger = logging.getLogger(__name__)

class ScaleDownEngine:
    def __init__(self):
        self.config = SCALEDOWN_CONFIG
        self.threshold = self.config.get("large_file_threshold", 100_000)
        self.sample_size = self.config.get("sample_size", 50_000)
        self.sampling_enabled = self.config.get("sampling_enabled", True)
        self.downcasting_enabled = self.config.get("downcasting_enabled", True)
        
        logger.info(f"ScaleDownEngine initialized [OK]. threshold={self.threshold}, sample_size={self.sample_size}")

    def analyze_file_metadata(self, file_path: Path) -> dict:
        if not file_path.exists():
            raise FileNotFoundError(f"File not found: {file_path}")
            
        file_size_mb = file_path.stat().st_size / (1024 * 1024)
        extension = file_path.suffix.lower()
        estimated_rows = 0
        
        if extension == '.csv':
            try:
                for chunk in pd.read_csv(file_path, chunksize=10000, usecols=[0]):
                    estimated_rows += len(chunk)
            except pd.errors.ParserError as e:
                logger.error(f"ParserError analyzing CSV: {e}")
                raise
        elif extension == '.parquet':
            try:
                import pyarrow.parquet as pq
                metadata = pq.read_metadata(file_path)
                estimated_rows = metadata.num_rows
            except OSError as e:
                raise ValueError(f"OS error reading Parquet metadata") from e
            except ValueError as e:
                raise ValueError(f"Value error reading Parquet metadata") from e
        elif extension in ['.xlsx', '.xls']:
            try:
                # Load only first sheet header to estimate
                df_header = pd.read_excel(file_path, nrows=0)
                cols = len(df_header.columns) if len(df_header.columns) > 0 else 1
                estimated_rows = int((file_size_mb * 1024 * 1024) / (cols * 8))
            except ValueError as e:
                raise ValueError(f"Error analyzing Excel: {e}")
        elif extension == '.json':
            try:
                estimated_rows = len(pd.read_json(file_path, orient='records', lines=True))
            except ValueError:
                estimated_rows = len(pd.read_json(file_path))
        else:
            raise ValueError(f"Unsupported extension: {extension}")
            
        return {
            "file_path": str(file_path),
            "file_size_mb": file_size_mb,
            "estimated_rows": estimated_rows,
            "extension": extension
        }

    def load_data(self, file_path: Path, force_full=False) -> DataFramePassport:
        metadata = self.analyze_file_metadata(file_path)
        estimated_rows = metadata["estimated_rows"]
        extension = metadata["extension"]
        
        is_sampled = False
        original_row_count = estimated_rows
        sampled_row_count = estimated_rows
        sampling_ratio = 1.0
        
        should_sample = (estimated_rows > self.threshold) and not force_full and self.sampling_enabled
        
        if not should_sample:
            logger.info(f"Loading full file: {file_path.name} ({estimated_rows} rows)")
            if extension == '.csv':
                df = pd.read_csv(file_path)
            elif extension == '.parquet':
                df = pd.read_parquet(file_path)
            elif extension in ['.xlsx', '.xls']:
                df = pd.read_excel(file_path)
            elif extension == '.json':
                try:
                    df = pd.read_json(file_path, orient='records', lines=True)
                except ValueError:
                    df = pd.read_json(file_path)
            else:
                raise ValueError(f"Unsupported extension: {extension}")
            original_row_count = len(df)
            sampled_row_count = len(df)
        else:
            logger.info(f"Streaming stratified sample for large file: {file_path.name} ({estimated_rows} rows)")
            is_sampled = True
            
            if extension == '.csv':
                chunk_size = 10000
                total_chunks = max(1, math.ceil(estimated_rows / chunk_size))
                sample_per_chunk = max(1, self.sample_size // total_chunks)
                
                sampled_chunks = []
                actual_original_rows = 0
                
                try:
                    for chunk in pd.read_csv(file_path, chunksize=chunk_size):
                        actual_original_rows += len(chunk)
                        if len(chunk) > sample_per_chunk:
                            sampled_chunks.append(chunk.sample(n=sample_per_chunk, random_state=42))
                        else:
                            sampled_chunks.append(chunk)
                            
                    df = pd.concat(sampled_chunks, ignore_index=True)
                    original_row_count = actual_original_rows
                except pd.errors.ParserError as e:
                    logger.error(f"ParserError loading CSV sample: {e}")
                    raise
            
            elif extension == '.parquet':
                import pyarrow.parquet as pq
                try:
                    parquet_file = pq.ParquetFile(file_path)
                    actual_original_rows = parquet_file.metadata.num_rows
                    num_row_groups = parquet_file.num_row_groups
                    sample_per_group = max(1, self.sample_size // num_row_groups) if num_row_groups > 0 else self.sample_size
                    
                    sampled_chunks = []
                    for i in range(num_row_groups):
                        chunk = parquet_file.read_row_group(i).to_pandas()
                        if len(chunk) > sample_per_group:
                            sampled_chunks.append(chunk.sample(n=sample_per_group, random_state=42))
                        else:
                            sampled_chunks.append(chunk)
                            
                    if sampled_chunks:
                        df = pd.concat(sampled_chunks, ignore_index=True)
                    else:
                        df = pd.DataFrame()
                    original_row_count = actual_original_rows
                except ValueError as e:
                    raise ValueError(f"Error reading Parquet sample") from e
                except OSError as e:
                    raise OSError(f"OS error reading Parquet sample") from e
            
            else:
                logger.info(f"File type {extension} does not support streaming. Loading full to sample.")
                if extension in ['.xlsx', '.xls']:
                    df = pd.read_excel(file_path)
                elif extension == '.json':
                    try:
                        df = pd.read_json(file_path, orient='records', lines=True)
                    except ValueError:
                        df = pd.read_json(file_path)
                else:
                    raise ValueError(f"Unsupported extension: {extension}")
                
                original_row_count = len(df)
                if original_row_count > self.sample_size:
                    df = df.sample(n=self.sample_size, random_state=42).reset_index(drop=True)
                    
            sampled_row_count = len(df)
            sampling_ratio = sampled_row_count / original_row_count if original_row_count > 0 else 1.0
            
        if self.downcasting_enabled:
            df = self.optimize_dtypes(df)
            
        passport = DataFramePassport(
            df=df,
            is_sampled=is_sampled,
            original_row_count=original_row_count,
            sampled_row_count=sampled_row_count,
            sampling_ratio=sampling_ratio
        )
        
        logger.info(f"Load complete [OK]. Passport mode: {'SAMPLED' if is_sampled else 'FULL'}")
        return passport

    def optimize_dtypes(self, df: pd.DataFrame) -> pd.DataFrame:
        start_mem = df.memory_usage(deep=True).sum() / 1024**2
        
        float_cols = df.select_dtypes(include=['float64']).columns
        if len(float_cols) > 0:
            df[float_cols] = df[float_cols].astype('float32')
            
        int_cols = df.select_dtypes(include=['int64']).columns
        if len(int_cols) > 0:
            df[int_cols] = df[int_cols].astype('int32')
            
        end_mem = df.memory_usage(deep=True).sum() / 1024**2
        logger.info(f"Optimized memory usage from {start_mem:.2f} MB to {end_mem:.2f} MB")
        
        return df

    def compute_statistical_summary(self, df: pd.DataFrame) -> dict:
        summary = {
            "shape": {"rows": int(df.shape[0]), "cols": int(df.shape[1])},
            "dtypes": {str(col): str(dtype) for col, dtype in df.dtypes.items()},
            "missing_counts": {},
        }
        
        for col, count in df.isnull().sum().items():
            summary["missing_counts"][str(col)] = int(count)
        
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
                    
        summary["describe"] = clean_desc
        
        return summary

    def analyze_data_quality(self, df: pd.DataFrame) -> dict:
        missing_total = int(df.isna().sum().sum())
        duplicate_count = int(df.duplicated().sum())

        numeric_cols = df.select_dtypes(include=[np.number]).columns.tolist()
        anomaly_count = 0
        anomaly_indices = []
        if numeric_cols:
            numeric_df = df[numeric_cols].dropna()
            if len(numeric_df) > 0:
                z_outliers = pd.Series(False, index=numeric_df.index)
                for col in numeric_cols:
                    scores = np.abs(zscore(numeric_df[col], nan_policy="omit"))
                    z_outliers = z_outliers | (scores > 3)
                anomaly_count = int(z_outliers.sum())
                anomaly_indices = [int(i) for i in numeric_df[z_outliers].index[:200]]

        return {
            "rows": int(len(df)),
            "columns": int(df.shape[1]),
            "missing_total": missing_total,
            "duplicate_rows": duplicate_count,
            "anomaly_count": anomaly_count,
            "anomaly_percentage": round((anomaly_count / len(df)) * 100, 2) if len(df) else 0.0,
            "anomaly_indices": anomaly_indices
        }

    def clean_dataframe(self, df: pd.DataFrame, cleaning_options: dict | None = None) -> tuple[pd.DataFrame, dict]:
        options = cleaning_options or {}
        missing_strategy = options.get("missing_strategy", "median_mode")
        duplicate_strategy = options.get("duplicate_strategy", "drop")
        anomaly_strategy = options.get("anomaly_strategy", "keep")

        cleaned = df.copy()

        # Missing values
        if missing_strategy == "drop_rows":
            cleaned = cleaned.dropna()
        elif missing_strategy == "median_mode":
            numeric_cols = cleaned.select_dtypes(include=[np.number]).columns
            cat_cols = cleaned.select_dtypes(exclude=[np.number]).columns
            for col in numeric_cols:
                median_val = cleaned[col].median()
                if pd.notna(median_val):
                    cleaned[col] = cleaned[col].fillna(median_val)
            for col in cat_cols:
                mode_vals = cleaned[col].mode(dropna=True)
                fill_val = mode_vals.iloc[0] if len(mode_vals) else "Unknown"
                cleaned[col] = cleaned[col].fillna(fill_val)

        # Duplicates
        if duplicate_strategy == "drop":
            cleaned = cleaned.drop_duplicates()

        # Anomaly processing
        anomaly_indices = []
        if anomaly_strategy in ("remove", "flag"):
            quality = self.analyze_data_quality(cleaned)
            anomaly_indices = quality.get("anomaly_indices", [])
            if anomaly_strategy == "remove" and anomaly_indices:
                cleaned = cleaned.drop(index=anomaly_indices, errors="ignore")
            elif anomaly_strategy == "flag":
                cleaned["anomaly_flag"] = cleaned.index.isin(anomaly_indices)

        cleaned = cleaned.reset_index(drop=True)
        before = self.analyze_data_quality(df)
        after = self.analyze_data_quality(cleaned)
        return cleaned, {
            "options": {
                "missing_strategy": missing_strategy,
                "duplicate_strategy": duplicate_strategy,
                "anomaly_strategy": anomaly_strategy
            },
            "before": before,
            "after": after
        }

    def save_cleaned_dataset(self, df: pd.DataFrame, job_id: str, source_extension: str = ".csv") -> str:
        CLEANED_DIR.mkdir(parents=True, exist_ok=True)
        ts = datetime.now().strftime("%Y%m%d_%H%M%S")
        ext = source_extension.lower() if source_extension else ".csv"
        out_ext = ".csv" if ext not in [".csv", ".json", ".parquet"] else ext
        output_path = CLEANED_DIR / f"{job_id}_cleaned_{ts}{out_ext}"

        if out_ext == ".parquet":
            df.to_parquet(output_path, index=False)
        elif out_ext == ".json":
            df.to_json(output_path, orient="records", lines=True)
        else:
            df.to_csv(output_path, index=False)
        return str(output_path)

    def get_cleaned_preview(self, df: pd.DataFrame, limit: int = 20) -> dict:
        preview_df = df.head(limit).copy()
        for col in preview_df.columns:
            preview_df[col] = preview_df[col].astype(str)
        return {
            "rows": int(df.shape[0]),
            "columns": int(df.shape[1]),
            "columns_list": [str(c) for c in df.columns.tolist()],
            "sample_rows": preview_df.to_dict(orient="records")
        }
