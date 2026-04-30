@echo off
cd backend
call venv\Scripts\activate
uvicorn api_server:app --reload --port 8000
