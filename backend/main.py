import logging
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

from core.logging_config import configure_logging
from core.scaledown_engine import ScaleDownEngine
from agents.profiler_agent import ProfilerAgent
from agents.visualizer_agent import VisualizerAgent
from pipeline.eda_module import EDAModule
from pipeline.anomaly_detection import AnomalyDetector
from pipeline.feature_engineering import FeatureEngineer
from pipeline.automl_recommender import AutoMLRecommender
from agents.insight_generator import InsightGenerator
from core.report_generator import ReportGenerator

# configure_logging() called at module level before anything else
logger = configure_logging()

class DataAnalysisAgent:
    def __init__(self, verbose=True):
        logger.info("Initializing DataAnalysisAgent...")
        self.scaledown_engine = ScaleDownEngine()
        self.profiler = ProfilerAgent()
        self.visualizer = VisualizerAgent()
        self.eda_module = EDAModule()
        self.anomaly_detector = AnomalyDetector()
        self.feature_engineer = FeatureEngineer()
        self.automl_recommender = AutoMLRecommender()
        self.insight_generator = InsightGenerator()
        self.report_generator = ReportGenerator()
        logger.info("DataAnalysisAgent initialized [OK]")

    def analyze(self, file_path, target_column=None, force_full_load=False, cleaning_options=None, job_id=None, progress_callback=None) -> dict:
        logger.info(f"Starting analysis for file: {file_path}")
        
        def _report(stage: str, progress: int, message: str):
            if progress_callback:
                progress_callback({
                    "stage":    stage,
                    "progress": progress,
                    "message":  message,
                    "status":   "running"
                })

        try:
            _report("loading", 10, "Loading and scaling dataset...")
            # Phase 1 (sequential)
            passport, metadata, statistics, profile_results, cleaning_summary, cleaned_dataset_path, cleaned_preview = self._phase1_load_and_profile(
                file_path, force_full_load, cleaning_options=cleaning_options, job_id=job_id
            )
            
            _report("profiling", 25, "Profiling data quality and structure...")
            _report("eda", 40, "Running exploratory data analysis...")
            # Phase 2 (parallel, 4 workers)
            eda_results, anomaly_results, visualizations, feature_suggestions = self._phase2_parallel(passport, profile_results, target_column)
            
            _report("anomaly", 55, "Detecting anomalies and outliers...")
            _report("visualizer", 65, "Generating interactive visualizations...")
            _report("features", 75, "Engineering feature suggestions...")
            _report("automl", 85, "Recommending ML models...")

            # Phase 3 (sequential)
            df = passport.df if hasattr(passport, 'df') else passport
            model_recommendations, insights, recommendations, executive_summary, report_paths = self._phase3_finalize(
                df, profile_results, eda_results, anomaly_results, visualizations, feature_suggestions, target_column, cleaned_dataset_path
            )
            
            _report("insights", 95, "Generating insights and reports...")
            _report("complete", 100, "Analysis complete!")
            
            logger.info("Analysis pipeline completed [OK]")
            
            return {
                "passport":             passport,
                "metadata":             metadata,
                "statistics":           statistics,
                "profile":              profile_results,
                "cleaning_summary":     cleaning_summary,
                "cleaned_preview":      cleaned_preview,
                "cleaned_dataset_path": cleaned_dataset_path,
                "eda":                  eda_results,
                "anomalies":            anomaly_results,
                "figures":              visualizations,
                "feature_suggestions":  feature_suggestions,
                "model_recommendations": model_recommendations,
                "insights":             insights,
                "recommendations":      recommendations,
                "executive_summary":    executive_summary,
                "report_paths":         report_paths,
            }
        except FileNotFoundError as e:
            logger.error(f"File not found error during analysis: {e}")
            raise
        except ValueError as e:
            logger.error(f"Value error during analysis: {e}")
            raise
        except MemoryError as e:
            logger.error(f"Memory error during analysis: {e}")
            raise
        except RuntimeError as e:
            logger.error(f"Runtime error during analysis: {e}")
            raise
            
    def _phase1_load_and_profile(self, file_path, force_full, cleaning_options=None, job_id=None) -> tuple:
        logger.info("Starting Phase 1: Load and Profile")
        path = Path(file_path)
        
        metadata = self.scaledown_engine.analyze_file_metadata(path)
        passport = self.scaledown_engine.load_data(path, force_full=force_full)

        original_df = passport.df.copy()
        cleaned_df, cleaning_summary = self.scaledown_engine.clean_dataframe(original_df, cleaning_options)
        cleaned_dataset_path = self.scaledown_engine.save_cleaned_dataset(
            cleaned_df,
            job_id or "analysis",
            source_extension=path.suffix
        )
        cleaned_preview = self.scaledown_engine.get_cleaned_preview(cleaned_df)
        passport.df = cleaned_df
        
        passport.df = self.scaledown_engine.optimize_dtypes(passport.df)
        statistics = self.scaledown_engine.compute_statistical_summary(passport.df)
        profile_results = self.profiler.profile(passport, metadata)
        
        logger.info("Phase 1 completed [OK]")
        return passport, metadata, statistics, profile_results, cleaning_summary, cleaned_dataset_path, cleaned_preview

    def _phase2_parallel(self, passport, profile_results, target_column) -> tuple:
        logger.info("Starting Phase 2: Parallel Processing (4 workers)")
        
        eda_results = {}
        anomaly_results = {}
        visualizations = {}
        feature_suggestions = {}
        
        with ThreadPoolExecutor(max_workers=4) as executor:
            future_to_task = {
                executor.submit(self.eda_module.perform_eda, passport): "eda",
                executor.submit(self.anomaly_detector.detect_anomalies, passport): "anomaly",
                executor.submit(self.visualizer.visualize, passport): "visualizer",
                executor.submit(self.feature_engineer.suggest_features, passport, target_column, profile_results): "feature_engineering"
            }
            
            for future in as_completed(future_to_task):
                task_name = future_to_task[future]
                try:
                    result = future.result()
                    if task_name == "eda":
                        eda_results = result
                    elif task_name == "anomaly":
                        anomaly_results = result
                    elif task_name == "visualizer":
                        visualizations = result
                    elif task_name == "feature_engineering":
                        feature_suggestions = result
                except ValueError as e:
                    logger.warning(f"ValueError in Phase 2 task '{task_name}': {e}")
                except TypeError as e:
                    logger.warning(f"TypeError in Phase 2 task '{task_name}': {e}")
                except MemoryError as e:
                    logger.error(f"MemoryError in Phase 2 task '{task_name}': {e}")
                    raise
                    
        logger.info("Phase 2 completed [OK]")
        return eda_results, anomaly_results, visualizations, feature_suggestions

    def _phase3_finalize(self, df, profile, eda, anomalies, viz, features, target, cleaned_dataset_path=None) -> tuple:
        logger.info("Starting Phase 3: Finalize")
        
        automl_results = self.automl_recommender.recommend_models(df, target, profile)
        problem_type = automl_results.get("problem_type", "unknown")
        
        insights = self.insight_generator.generate_insights(df, profile, anomalies)
        recs = self.insight_generator.generate_recommendations(profile, problem_type)
        exec_summary = self.insight_generator.generate_executive_summary(df, profile, insights, recs)
        
        report_paths = self.report_generator.generate_full_report(
            df=df,
            profile=profile,
            eda=eda,
            anomalies=anomalies,
            features=features,
            models=automl_results,
            insights=insights,
            recs=recs,
            viz=viz,
            summary=exec_summary,
            cleaned_dataset_path=cleaned_dataset_path
        )
        
        logger.info("Phase 3 completed [OK]")
        return automl_results, insights, recs, exec_summary, report_paths
