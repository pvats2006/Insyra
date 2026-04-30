import pandas as pd
from dataclasses import dataclass
import logging
from pathlib import Path
from typing import Union

logger = logging.getLogger(__name__)

@dataclass
class DataFramePassport:
    df: pd.DataFrame
    is_sampled: bool
    original_row_count: int
    sampled_row_count: int
    sampling_ratio: float

    def warn_if_unsampled_large(self, threshold: int = 100_000):
        if not self.is_sampled and self.original_row_count > threshold:
            logger.warning(
                f"Dataset size ({self.original_row_count} rows) exceeds threshold "
                f"({threshold}) without sampling. Performance may be degraded."
            )

    def __repr__(self):
        rows, cols = self.df.shape
        mode = "SAMPLED" if self.is_sampled else "FULL"
        mem_usage_mb = self.df.memory_usage(deep=True).sum() / (1024 * 1024)
        return f"{rows} x {cols} [{mode}, ratio={self.sampling_ratio:.3f}, {mem_usage_mb:.1f} MB]"


class DataLoader:
    def load_file(self, path: Union[str, Path]) -> pd.DataFrame:
        path = Path(path)
        ext = path.suffix.lower()
        
        if ext == '.csv':
            return pd.read_csv(path)
        elif ext in ['.xlsx', '.xls']:
            return pd.read_excel(path)
        elif ext == '.parquet':
            return pd.read_parquet(path)
        elif ext == '.json':
            return pd.read_json(path)
        else:
            raise ValueError(f"Unsupported file extension: {ext}")
