from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
OUTPUT_DIR = BASE_DIR / "outputs"
TEMP_DIR = OUTPUT_DIR / "temp"
REPORTS_DIR = OUTPUT_DIR / "reports"
CLEANED_DIR = OUTPUT_DIR / "cleaned"
VISUALS_DIR = OUTPUT_DIR / "visuals"

OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
TEMP_DIR.mkdir(parents=True, exist_ok=True)
REPORTS_DIR.mkdir(parents=True, exist_ok=True)
CLEANED_DIR.mkdir(parents=True, exist_ok=True)
VISUALS_DIR.mkdir(parents=True, exist_ok=True)

SCALEDOWN_CONFIG = {
    "large_file_threshold": 100_000,
    "sample_size": 50_000,
    "sampling_enabled": True,
    "downcasting_enabled": True
}

VISUALIZER_CONFIG = {
    "plotly_template": "plotly_dark",
    "max_categories": 20
}

CORS_ORIGINS = [
    "http://localhost:5173",
    "http://localhost:5174",
    "http://localhost:5175",
    "http://localhost:5176",
    "http://localhost:3000"
]

MAX_FILE_SIZE_MB = 200

ALLOWED_EXTENSIONS = [".csv", ".xlsx", ".xls", ".parquet", ".json"]

LOGGING_CONFIG = {
    "log_file": "logs/app.log",
    "log_level": "INFO"
}
