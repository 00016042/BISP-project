@echo off
echo Starting Personal Finance Manager Backend...
cd /d "%~dp0backend"
call venv\Scripts\activate
uvicorn main:app --reload --host 0.0.0.0 --port 8000
