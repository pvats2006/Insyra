import os
import json
import logging
from datetime import datetime

logger = logging.getLogger(__name__)

class ReportGenerator:
    def __init__(self):
        # Auto-create outputs/reports/ directory if not exists
        self.output_dir = os.path.join("outputs", "reports")
        try:
            os.makedirs(self.output_dir, exist_ok=True)
        except OSError as e:
            logger.error(f"[Error] Could not create report directory: {e}")

    def generate_full_report(self, df, profile, eda, anomalies, features, models, insights, recs, viz, summary, cleaned_dataset_path=None, visual_artifacts=None) -> dict:
        try:
            timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
            json_path = os.path.join(self.output_dir, f"analysis_{timestamp}.json")
            html_path = os.path.join(self.output_dir, f"analysis_{timestamp}.html")

            # Prepare JSON data
            report_data = {
                "summary": summary,
                "profile": profile,
                "eda": eda,
                "anomalies": anomalies,
                "features": features,
                "models": models,
                "insights": insights,
                "recommendations": recs,
                "visualizations": viz,
                "cleaned_dataset_path": cleaned_dataset_path,
                "visual_artifacts": visual_artifacts
            }

            # Save JSON
            try:
                with open(json_path, 'w', encoding='utf-8') as f:
                    json.dump(report_data, f, indent=4, default=str)
                logger.info(f"Saved JSON report to {json_path}")
            except OSError as e:
                logger.error(f"[Error] Failed to save JSON report: {e}")
                raise

            # Prepare HTML
            shape_info = f"{df.shape[0]} rows, {df.shape[1]} columns" if df is not None and hasattr(df, 'shape') else "N/A"
            anomaly_count = 0
            if isinstance(anomalies, list):
                anomaly_count = len(anomalies)
            elif isinstance(anomalies, dict):
                anomaly_count = anomalies.get("total_anomalies", anomalies.get("count", 0))
            
            insights_html = "".join([f"<li>{i}</li>" for i in insights]) if isinstance(insights, list) else f"<li>{insights}</li>"
            recs_html = "".join([f"<li>{r}</li>" for r in recs]) if isinstance(recs, list) else f"<li>{recs}</li>"
            
            models_table_rows = ""
            if isinstance(models, list):
                for m in models:
                    name = m.get('name', 'Unknown')
                    score = m.get('score', 'N/A')
                    models_table_rows += f"<tr><td>{name}</td><td>{score}</td></tr>"
            elif isinstance(models, dict):
                recommendations = models.get("recommendations")
                if isinstance(recommendations, list):
                    for m in recommendations:
                        name = m.get("model", "Unknown")
                        score = m.get("cv_score", "N/A")
                        models_table_rows += f"<tr><td>{name}</td><td>{score}</td></tr>"
                else:
                    for name, details in models.items():
                        score = details.get('score', 'N/A') if isinstance(details, dict) else details
                        models_table_rows += f"<tr><td>{name}</td><td>{score}</td></tr>"

            html_content = f"""<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>MAIDA Analysis Report - {timestamp}</title>
    <style>
        body {{ font-family: Arial, sans-serif; margin: 40px; color: #333; }}
        h1, h2, h3 {{ color: #2c3e50; }}
        .summary {{ background: #ecf0f1; padding: 20px; border-radius: 5px; }}
        table {{ width: 100%; border-collapse: collapse; margin-top: 20px; }}
        th, td {{ border: 1px solid #bdc3c7; padding: 10px; text-align: left; }}
        th {{ background: #34495e; color: white; }}
    </style>
</head>
<body>
    <h1>MAIDA Analysis Report</h1>
    <p><strong>Generated on:</strong> {timestamp}</p>
    
    <div class="summary">
        <h2>Executive Summary</h2>
        <p>{summary}</p>
        <ul>
            <li><strong>Dataset Shape:</strong> {shape_info}</li>
            <li><strong>Total Anomalies Detected:</strong> {anomaly_count}</li>
        </ul>
    </div>

    <h2>Key Insights</h2>
    <ul>
        {insights_html}
    </ul>

    <h2>Recommendations</h2>
    <ul>
        {recs_html}
    </ul>

    <h2>Model Recommendations</h2>
    <table>
        <thead>
            <tr>
                <th>Model Name</th>
                <th>Score / Metric</th>
            </tr>
        </thead>
        <tbody>
            {models_table_rows}
        </tbody>
    </table>
</body>
</html>"""

            # Save HTML
            try:
                with open(html_path, 'w', encoding='utf-8') as f:
                    f.write(html_content)
                logger.info(f"Saved HTML report to {html_path}")
            except OSError as e:
                logger.error(f"[Error] Failed to save HTML report: {e}")
                raise

            return {"json": str(json_path), "html": str(html_path)}

        except ValueError as e:
            logger.error(f"[Error] Data value error during report generation: {e}")
            raise
        except OSError as e:
            logger.error(f"[Error] OS/File error during report generation: {e}")
            raise
