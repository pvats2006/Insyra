import logging
from pathlib import Path
from datetime import datetime
import pandas as pd
import numpy as np
import plotly.express as px
import plotly.graph_objects as go
import plotly.io as pio
from scipy import stats
from config import VISUALS_DIR

logger = logging.getLogger(__name__)

class VisualizerAgent:
    def visualize(self, passport, profile_results=None) -> dict:
        # TYPE GUARD — first lines, nothing before this
        import pandas as pd
        if isinstance(passport, pd.DataFrame):
            df = passport
            is_sampled = False
            sampled_row_count = len(passport)
            original_row_count = len(passport)
        elif hasattr(passport, 'df'):
            df = passport.df
            is_sampled = getattr(passport, 'is_sampled', False)
            sampled_row_count = getattr(passport, 'sampled_row_count', len(passport.df))
            original_row_count = getattr(passport, 'original_row_count', len(passport.df))
            if hasattr(passport, 'warn_if_unsampled_large'):
                passport.warn_if_unsampled_large()
        else:
            raise TypeError(
                f"visualize() received unexpected type: {type(passport)}. "
                f"Expected DataFramePassport or pd.DataFrame."
            )
        # NEVER use passport.df below this line — use df only
            
        logger.info("Starting visualization generation...")
        
        figures = {
            "correlation_heatmap": None,
            "distribution_plots": [],
            "categorical_plots": [],
            "boxplots": [],
            "scatter_plots": [],
            "time_series": []
        }
        
        template = "plotly_dark"
        
        numeric_cols = df.select_dtypes(include=[np.number]).columns.tolist()
        categorical_cols = df.select_dtypes(include=['object', 'category', 'bool']).columns.tolist()
        datetime_cols = df.select_dtypes(include=['datetime64', 'timedelta64', 'datetime64[ns]']).columns.tolist()
        
        # Correlation Heatmap
        if len(numeric_cols) > 1:
            try:
                corr = df[numeric_cols].corr()
                fig = px.imshow(
                    corr,
                    text_auto=True,
                    aspect="auto",
                    color_continuous_scale="RdBu_r",
                    title="Correlation Heatmap",
                    template=template
                )
                figures["correlation_heatmap"] = fig
            except (ValueError, TypeError, KeyError) as e:
                logger.warning(f"Heatmap failed: {e}")
                
        # Distribution Plots
        for col in numeric_cols[:5]:
            try:
                valid_data = df[col].dropna()
                if len(valid_data) > 1:
                    fig = go.Figure()
                    fig.add_trace(go.Histogram(
                        x=valid_data,
                        histnorm='probability density',
                        name='Histogram',
                        marker_color='#636EFA',
                        opacity=0.7
                    ))
                    
                    if valid_data.nunique() > 5 and valid_data.var() > 0:
                        kde = stats.gaussian_kde(valid_data)
                        x_range = np.linspace(valid_data.min(), valid_data.max(), 500)
                        fig.add_trace(go.Scatter(
                            x=x_range,
                            y=kde(x_range),
                            mode='lines',
                            name='KDE',
                            line=dict(color='#EF553B', width=2)
                        ))
                        
                    fig.update_layout(title=f"Distribution of {col}", template=template)
                    figures["distribution_plots"].append(fig)
            except (ValueError, TypeError, KeyError, np.linalg.LinAlgError) as e:
                logger.warning(f"Distribution plot failed for {col}: {e}")
                
        # Categorical Plots
        for col in categorical_cols[:5]:
            try:
                counts = df[col].value_counts().head(20).reset_index()
                counts.columns = [col, 'count']
                fig = px.bar(
                    counts,
                    x=col,
                    y='count',
                    title=f"Top Categories in {col}",
                    template=template
                )
                figures["categorical_plots"].append(fig)
            except (ValueError, TypeError, KeyError) as e:
                logger.warning(f"Categorical plot failed for {col}: {e}")
                
        # Boxplots
        for col in numeric_cols[:5]:
            try:
                fig = px.box(
                    df,
                    y=col,
                    title=f"Boxplot of {col}",
                    template=template
                )
                figures["boxplots"].append(fig)
            except (ValueError, TypeError, KeyError) as e:
                logger.warning(f"Boxplot failed for {col}: {e}")
                
        # Scatter Plots
        if len(numeric_cols) >= 2:
            try:
                fig = px.scatter(
                    df,
                    x=numeric_cols[0],
                    y=numeric_cols[1],
                    title=f"Scatter: {numeric_cols[0]} vs {numeric_cols[1]}",
                    template=template,
                    opacity=0.7
                )
                figures["scatter_plots"].append(fig)
            except (ValueError, TypeError, KeyError) as e:
                logger.warning(f"Scatter plot failed: {e}")
                
        # Time Series
        if len(datetime_cols) > 0 and len(numeric_cols) > 0:
            for dt_col in datetime_cols[:2]:
                for num_col in numeric_cols[:2]:
                    try:
                        sorted_df = df.sort_values(by=dt_col)
                        fig = px.line(
                            sorted_df,
                            x=dt_col,
                            y=num_col,
                            title=f"{num_col} over time ({dt_col})",
                            template=template
                        )
                        figures["time_series"].append(fig)
                    except (ValueError, TypeError, KeyError) as e:
                        logger.warning(f"Time series failed for {dt_col} and {num_col}: {e}")
                        
        logger.info("Visualization generation complete [OK]")
        return figures

    def get_all_charts(self) -> list:
        return [
            "correlation_heatmap",
            "distribution_plots",
            "categorical_plots",
            "boxplots",
            "scatter_plots",
            "time_series"
        ]

    def save_figures(self, figures: dict, job_id: str) -> dict:
        VISUALS_DIR.mkdir(parents=True, exist_ok=True)
        run_dir = VISUALS_DIR / f"{job_id}_{datetime.now().strftime('%Y%m%d_%H%M%S')}"
        run_dir.mkdir(parents=True, exist_ok=True)

        saved = []
        for key, value in (figures or {}).items():
            fig_items = value if isinstance(value, list) else [value]
            for idx, fig in enumerate(fig_items):
                if fig is None:
                    continue
                name = f"{key}_{idx + 1}.html"
                file_path = run_dir / name
                try:
                    pio.write_html(fig, str(file_path), include_plotlyjs="cdn", full_html=True)
                    saved.append({
                        "id": f"{key}_{idx + 1}",
                        "name": name,
                        "path": str(file_path)
                    })
                except Exception as e:
                    logger.warning(f"Failed to save visual {name}: {e}")

        return {
            "directory": str(run_dir),
            "files": saved
        }
