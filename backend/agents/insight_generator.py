import logging

logger = logging.getLogger(__name__)

class InsightGenerator:
    def generate_insights(self, df, profile_results: dict, anomaly_results: dict) -> list[str]:
        logger.info("Generating insights...")
        insights = []
        
        missing_pcts = profile_results.get("missing_percentage", {})
        high_missing = [col for col, pct in missing_pcts.items() if pct > 20.0]
        if high_missing:
            insights.append(f"High missing values (>20%) detected in columns: {', '.join(high_missing)}.")
            
        rels = profile_results.get("relationships", {}).get("high_correlations", [])
        if rels:
            top_rels = [f"{r['column1']} & {r['column2']} ({r['correlation']:.2f})" for r in rels[:3]]
            insights.append(f"Strong correlations found: {'; '.join(top_rels)}.")
            
        cardinality = profile_results.get("cardinality", {})
        high_cardinality = [col for col, count in cardinality.items() if count > 1000 and col in profile_results.get("categorical_columns", [])]
        if high_cardinality:
            insights.append(f"High cardinality in categorical columns: {', '.join(high_cardinality)}.")
            
        if not insights:
            insights.append("No critical insights detected based on current thresholds.")
            
        logger.info("Insights generated [OK]")
        return insights

    def generate_recommendations(self, profile_results: dict, problem_type: str) -> list[str]:
        logger.info(f"Generating recommendations for problem type: {problem_type}")
        recs = []
        
        missing_pcts = profile_results.get("missing_percentage", {})
        has_missing = any(pct > 0 for pct in missing_pcts.values())
        
        if has_missing:
            recs.append("Impute missing values using mean/median for numericals and mode for categoricals.")
            
        categorical = profile_results.get("categorical_columns", [])
        if categorical:
            recs.append(f"Apply One-Hot Encoding or Target Encoding for categorical features: {', '.join(categorical[:5])}...")
            
        if problem_type.lower() in ["classification", "regression"]:
            recs.append("Scale numerical features using StandardScaler or MinMaxScaler.")
            
        if not recs:
            recs.append("Data appears clean; proceed with default processing.")
            
        logger.info("Recommendations generated [OK]")
        return recs

    def generate_executive_summary(self, df, profile_results: dict, insights: list[str], recs: list[str]) -> str:
        logger.info("Generating executive summary...")
        shape = profile_results.get("shape", {"rows": 0, "columns": 0})
        memory = profile_results.get("memory_mb", 0.0)
        
        summary = (
            f"Executive Summary:\n"
            f"The dataset contains {shape['rows']} rows and {shape['columns']} columns, "
            f"occupying approximately {memory:.1f} MB of memory. "
            f"A total of {len(insights)} key insights and {len(recs)} recommended actions "
            f"have been identified to optimize data quality and model performance."
        )
        
        logger.info("Executive summary generated [OK]")
        return summary
