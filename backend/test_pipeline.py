import os
import sys
import pandas as pd
import numpy as np
from pathlib import Path

# Setup paths
backend_dir = Path(__file__).resolve().parent
sys.path.append(str(backend_dir))

# Ensure output directory exists
temp_out_dir = backend_dir / "outputs" / "temp"
temp_out_dir.mkdir(parents=True, exist_ok=True)
reports_dir = backend_dir / "outputs" / "reports"
reports_dir.mkdir(parents=True, exist_ok=True)

test_csv_path = temp_out_dir / "test.csv"

def create_synthetic_data():
    np.random.seed(42)
    df = pd.DataFrame({
        'num1': np.random.randn(1000),
        'num2': np.random.rand(1000) * 100,
        'num3': np.random.randint(0, 50, 1000),
        'num4': np.random.randn(1000) * 5 + 10,
        'num5': np.random.gamma(2, 2, 1000),
        'cat1': np.random.choice(['A', 'B', 'C', 'D'], 1000),
        'cat2': np.random.choice(['Yes', 'No'], 1000, p=[0.7, 0.3])
    })
    # Add a few NaN values
    df.loc[10:20, 'num1'] = np.nan
    df.to_csv(test_csv_path, index=False)
    print(f"[*] Created synthetic dataset at {test_csv_path}")

def run_test():
    create_synthetic_data()
    
    from main import DataAnalysisAgent
    agent = DataAnalysisAgent(verbose=False)
    
    print("[*] Running DataAnalysisAgent.analyze()...")
    result = agent.analyze(str(test_csv_path), target_column=None)
    
    # 4. Assert result has all required keys
    required_keys = [
        "passport", "metadata", "statistics", "profile", "eda", "anomalies",
        "figures", "feature_suggestions", "model_recommendations",
        "insights", "recommendations", "executive_summary", "report_paths"
    ]
    
    for key in required_keys:
        if key not in result:
            print(f"FAILED: Missing key '{key}' in result")
            return
            
    # 5. Assert figures dict has at least correlation_heatmap key
    figures = result.get("figures", {})
    if "correlation_heatmap" not in figures:
        print("FAILED: Missing key 'correlation_heatmap' in figures")
        return
        
    # 6. Assert report_paths has json and html keys
    report_paths = result.get("report_paths", {})
    if "json" not in report_paths or "html" not in report_paths:
        print("FAILED: report_paths is missing 'json' or 'html' keys")
        return
        
    # 7. Assert all report files exist on disk
    json_path = report_paths["json"]
    html_path = report_paths["html"]
    
    if not os.path.exists(json_path):
        print(f"FAILED: JSON report file does not exist at {json_path}")
        return
    if not os.path.exists(html_path):
        print(f"FAILED: HTML report file does not exist at {html_path}")
        return
        
    print("PASS")

if __name__ == "__main__":
    run_test()
