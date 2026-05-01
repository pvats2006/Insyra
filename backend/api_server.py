from fastapi import FastAPI, UploadFile, File, Form, HTTPException, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from pydantic import BaseModel
from typing import Optional, List
import logging
import uuid
from pathlib import Path
import json
import threading
import time
import pandas as pd
import numpy as np
import shutil
import zipfile
import plotly.io as pio
from contextlib import asynccontextmanager
import asyncio
from datetime import datetime

from config import (
    CORS_ORIGINS, ALLOWED_EXTENSIONS, MAX_FILE_SIZE_MB, 
    TEMP_DIR, REPORTS_DIR, OUTPUT_DIR
)
from core.logging_config import configure_logging

logger = logging.getLogger(__name__)

jobs = {}
jobs_lock = threading.Lock()

def _job_exists(job_id: str) -> bool:
    with jobs_lock:
        return job_id in jobs

def _set_job(job_id: str, value: dict):
    with jobs_lock:
        jobs[job_id] = value

def _update_job(job_id: str, updates: dict):
    with jobs_lock:
        if job_id in jobs:
            jobs[job_id].update(updates)

def _get_job_snapshot(job_id: str):
    with jobs_lock:
        job = jobs.get(job_id)
        return dict(job) if isinstance(job, dict) else None

@asynccontextmanager
async def lifespan(app: FastAPI):
    configure_logging()
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    TEMP_DIR.mkdir(parents=True, exist_ok=True)
    REPORTS_DIR.mkdir(parents=True, exist_ok=True)
    yield

app = FastAPI(lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class AnalyzeRequest(BaseModel):
    job_id: str
    file_path: str
    target_column: Optional[str] = None
    force_full: bool = False
    cleaning_options: Optional[dict] = None

def serialize_results(results: dict) -> dict:
    import copy
    import json
    import numpy as np
    import plotly.io as pio
    import pandas as pd

    try:
        r = copy.deepcopy(results)

        # Remove non-serializable passport object
        r.pop("passport", None)

        # Serialize figures — handle both single and list figures
        figures = r.get("figures", {})
        serialized_figures = {}
        for key, fig in figures.items():
            if fig is None:
                serialized_figures[key] = None
            elif isinstance(fig, list):
                serialized_figures[key] = [
                    json.loads(pio.to_json(f))
                    for f in fig if f is not None
                ]
            else:
                serialized_figures[key] = json.loads(pio.to_json(fig))
        r["figures"] = serialized_figures

        # Recursively convert numpy and pandas types
        def fix_types(obj):
            if isinstance(obj, dict):
                return {k: fix_types(v) for k, v in obj.items()}
            if isinstance(obj, list):
                return [fix_types(i) for i in obj]
            if isinstance(obj, np.integer):
                return int(obj)
            if isinstance(obj, np.floating):
                return float(obj)
            if isinstance(obj, np.ndarray):
                return obj.tolist()
            if isinstance(obj, pd.DataFrame):
                return None
            return obj

        return fix_types(r)

    except Exception as e:
        import logging
        logging.getLogger(__name__).error(
            f"serialize_results failed: {e}", exc_info=True
        )
        return {}

def _run_analysis(job_id: str, file_path: str, target_column: str, force_full: bool, cleaning_options: Optional[dict] = None):
    try:
        from main import DataAnalysisAgent
        from agents.visualizer_agent import VisualizerAgent
        agent = DataAnalysisAgent(verbose=False)

        # Progress callback updates the shared jobs dict
        # WebSocket polls this dict every 0.5s
        def on_progress(update: dict):
            _update_job(job_id, {
                "stage":    update["stage"],
                "progress": update["progress"],
                "message":  update["message"],
                "status":   "running",
            })
            import time
            time.sleep(0.5)

        results = agent.analyze(
            file_path=file_path,
            target_column=target_column if target_column else None,
            force_full_load=force_full,
            cleaning_options=cleaning_options,
            job_id=job_id,
            progress_callback=on_progress,
        )

        visualizer = VisualizerAgent()
        visual_artifacts = visualizer.save_figures(results.get("figures", {}), job_id)

        # Final completion
        serialized = serialize_results(results)
        _update_job(job_id, {
            "status":   "completed",
            "progress": 100,
            "stage":    "complete",
            "message":  "Analysis complete!",
            "results":  serialized,
            "cleaned_dataset_path": results.get("cleaned_dataset_path"),
            "visual_artifacts": visual_artifacts,
            "error":    None
        })

    except FileNotFoundError as e:
        _update_job(job_id, {
            "status": "failed", "error": str(e),
            "progress": 0, "stage": "error", "message": str(e)
        })
    except MemoryError as e:
        _update_job(job_id, {
            "status": "failed",
            "error": f"Out of memory: {e}",
            "progress": 0, "stage": "error", "message": f"Out of memory: {e}"
        })
    except Exception as e:
        _update_job(job_id, {
            "status": "failed", "error": str(e),
            "progress": 0, "stage": "error", "message": str(e)
        })

@app.post("/api/upload")
async def upload_file(file: UploadFile = File(...)):
    ext = Path(file.filename).suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(status_code=400, detail=f"Extension {ext} not allowed.")
        
    file.file.seek(0, 2)
    size_bytes = file.file.tell()
    file.file.seek(0)
    size_mb = size_bytes / (1024 * 1024)
    
    if size_mb > MAX_FILE_SIZE_MB:
        raise HTTPException(status_code=413, detail=f"File too large: {size_mb:.2f}MB")
        
    job_id = str(uuid.uuid4())
    temp_path = TEMP_DIR / f"{job_id}{ext}"
    
    with open(temp_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
        
    try:
        if ext == '.csv':
            df_head = pd.read_csv(temp_path, nrows=2)
            columns = df_head.columns.tolist()
        elif ext in ['.xlsx', '.xls']:
            df_head = pd.read_excel(temp_path, nrows=2)
            columns = df_head.columns.tolist()
        elif ext == '.parquet':
            import pyarrow.parquet as pq
            metadata = pq.read_metadata(temp_path)
            columns = metadata.schema.names
        elif ext == '.json':
            df_head = next(pd.read_json(temp_path, orient='records', lines=True, chunksize=2))
            columns = df_head.columns.tolist()
        else:
            columns = []
    except Exception as e:
        logger.error(f"Failed to read headers: {e}")
        columns = []
        
    _set_job(job_id, {
        "status": "uploaded",
        "file_path": str(temp_path),
        "file_name": file.filename,
        "columns": columns,
        "progress": 0,
        "stage": "uploaded"
    })
        
    return {
        "job_id": job_id,
        "file_path": str(temp_path),
        "file_name": file.filename,
        "file_size_mb": round(size_mb, 2),
        "columns": columns,
        "status": "uploaded"
    }

@app.post("/api/analyze")
async def start_analysis(body: AnalyzeRequest):
    job_id = body.job_id

    # Initialize job FIRST before starting thread
    # so WebSocket can find it immediately on connect
    jobs[job_id] = {
        "status":   "running",
        "progress": 0,
        "stage":    "starting",
        "message":  "Initialising analysis pipeline...",
        "results":  None,
        "error":    None,
    }

    thread = threading.Thread(
        target=_run_analysis,
        args=(
            job_id,
            body.file_path,
            body.target_column,
            body.force_full,
        ),
        daemon=True,
    )
    thread.start()

    return {"job_id": job_id, "status": "started"}

@app.get("/api/jobs/{job_id}")
async def get_job(job_id: str):
    if not _job_exists(job_id):
        raise HTTPException(status_code=404, detail="Job not found")

    job = _get_job_snapshot(job_id)
    if job is None:
        raise HTTPException(status_code=404, detail="Job not found")
    response = {
        "job_id":   job_id,
        "status":   job.get("status", "pending"),
        "progress": job.get("progress", 0),
        "stage":    job.get("stage", ""),
        "message":  job.get("message", ""),
        "error":    job.get("error"),
    }

    if job.get("status") == "completed":
        response["results"] = job.get("results", {})
        response["cleaned_dataset_path"] = job.get("cleaned_dataset_path")
        response["visual_artifacts"] = job.get("visual_artifacts")

    return response

@app.websocket("/ws/{job_id}")
async def websocket_endpoint(
    websocket: WebSocket, job_id: str
):
    await websocket.accept()
    last_sent_progress = -1

    try:
        # WAIT up to 10 seconds for job to appear
        # This fixes the race condition where frontend
        # connects before POST /api/analyze initializes
        # the job in the jobs dict
        wait_count = 0
        while job_id not in jobs and wait_count < 20:
            await asyncio.sleep(0.5)
            wait_count += 1

        if job_id not in jobs:
            await websocket.send_json({
                "stage":    "error",
                "progress": 0,
                "message":  f"Job {job_id} not found after waiting",
                "status":   "failed",
                "timestamp": datetime.now().isoformat(),
            })
            return

        # MAIN POLLING LOOP
        # Keep alive until job is done or client disconnects
        while True:
            job = jobs.get(job_id, {})
            current_progress = job.get("progress", 0)
            current_status = job.get("status", "running")

            # Send update only when progress changes
            # This prevents flooding with duplicate messages
            if current_progress != last_sent_progress:
                try:
                    await websocket.send_json({
                        "stage":    job.get("stage",   ""),
                        "progress": current_progress,
                        "message":  job.get("message", ""),
                        "status":   current_status,
                        "timestamp": datetime.now().isoformat(),
                    })
                    last_sent_progress = current_progress
                except Exception:
                    # Client disconnected while sending
                    break

            # Exit loop when job is terminal
            if current_status in ("completed", "failed"):
                # Send one guaranteed final message
                try:
                    await websocket.send_json({
                        "stage":    job.get("stage",   "complete"),
                        "progress": current_progress,
                        "message":  job.get("message", "Done"),
                        "status":   current_status,
                        "timestamp": datetime.now().isoformat(),
                    })
                except Exception:
                    pass
                break

            # Poll every 300ms
            await asyncio.sleep(0.3)

    except WebSocketDisconnect:
        # Normal — client navigated away or closed browser
        pass
    except Exception as e:
        logging.getLogger(__name__).error(
            f"WebSocket error job {job_id}: {e}"
        )
    finally:
        try:
            await websocket.close()
        except Exception:
            pass

@app.get("/api/download/{job_id}/{format}")
async def download_report(job_id: str, format: str):
    if not _job_exists(job_id):
        raise HTTPException(status_code=404, detail="Job not found")
        
    job = _get_job_snapshot(job_id)
    if job is None:
        raise HTTPException(status_code=404, detail="Job not found")
    if job.get("status") != "completed" or not job.get("results"):
        raise HTTPException(status_code=404, detail="Report not generated")
        
    report_paths = job["results"].get("report_paths", {})
    
    # Handle dict (from our core generator) or list
    if isinstance(report_paths, dict):
        if format in report_paths:
            path = report_paths[format]
            media_type = "application/json" if format == "json" else "text/html"
            return FileResponse(path, media_type=media_type, filename=f"report_{job_id}.{format}")
    elif isinstance(report_paths, list):
        for path in report_paths:
            if path.endswith(f".{format}"):
                media_type = "application/json" if format == "json" else "text/html"
                return FileResponse(path, media_type=media_type, filename=f"report_{job_id}.{format}")
            
    raise HTTPException(status_code=404, detail=f"Format {format} not available")

@app.get("/api/cleaned-dataset/{job_id}")
async def download_cleaned_dataset(job_id: str):
    if not _job_exists(job_id):
        raise HTTPException(status_code=404, detail="Job not found")
    job = _get_job_snapshot(job_id)
    cleaned_path = job.get("cleaned_dataset_path")
    if not cleaned_path or not Path(cleaned_path).exists():
        raise HTTPException(status_code=404, detail="Cleaned dataset not available")

    path = Path(cleaned_path)
    media_map = {
        ".csv": "text/csv",
        ".json": "application/json",
        ".parquet": "application/octet-stream"
    }
    media_type = media_map.get(path.suffix.lower(), "application/octet-stream")
    return FileResponse(str(path), media_type=media_type, filename=path.name)

@app.get("/api/visual/{job_id}/{visual_id}")
async def download_visual(job_id: str, visual_id: str):
    if not _job_exists(job_id):
        raise HTTPException(status_code=404, detail="Job not found")
    job = _get_job_snapshot(job_id)
    visual_artifacts = job.get("visual_artifacts", {})
    files = visual_artifacts.get("files", []) if isinstance(visual_artifacts, dict) else []
    for item in files:
        if item.get("id") == visual_id:
            path = Path(item.get("path", ""))
            if path.exists():
                return FileResponse(str(path), media_type="text/html", filename=path.name)
    raise HTTPException(status_code=404, detail="Visual not found")

@app.get("/api/visuals-zip/{job_id}")
async def download_visuals_zip(job_id: str):
    if not _job_exists(job_id):
        raise HTTPException(status_code=404, detail="Job not found")
    job = _get_job_snapshot(job_id)
    visual_artifacts = job.get("visual_artifacts", {})
    files = visual_artifacts.get("files", []) if isinstance(visual_artifacts, dict) else []
    if not files:
        raise HTTPException(status_code=404, detail="No visuals available")

    zip_path = REPORTS_DIR / f"{job_id}_visuals.zip"
    with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED) as zf:
        for item in files:
            file_path = Path(item.get("path", ""))
            if file_path.exists():
                zf.write(file_path, arcname=file_path.name)
    return FileResponse(str(zip_path), media_type="application/zip", filename=zip_path.name)

@app.delete("/api/jobs/{job_id}")
async def delete_job(job_id: str):
    if _job_exists(job_id):
        job = _get_job_snapshot(job_id)
        if job is None:
            return {"deleted": False}
        if job.get("status") in ["running", "pending"]:
            raise HTTPException(status_code=400, detail="Cannot delete running job")
            
        for ext in ALLOWED_EXTENSIONS:
            temp_file = TEMP_DIR / f"{job_id}{ext}"
            temp_file.unlink(missing_ok=True)
            
        with jobs_lock:
            if job_id in jobs:
                del jobs[job_id]
        return {"deleted": True}
    return {"deleted": False}

@app.get("/api/health")
async def health_check():
    with jobs_lock:
        jobs_count = len(jobs)
    return {"status": "ok", "version": "1.0.0", "jobs_count": jobs_count}
