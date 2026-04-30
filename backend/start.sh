#!/bin/bash
cd backend
source venv/bin/activate
uvicorn api_server:app --reload --port 8000
