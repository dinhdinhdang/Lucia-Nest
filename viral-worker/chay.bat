@echo off
chcp 65001 >nul
cd /d "%~dp0"
if not exist .venv\Scripts\python.exe (echo Chua cai dat. Hay chay cai-dat.bat truoc. & pause & exit /b)
.venv\Scripts\python worker.py
pause
