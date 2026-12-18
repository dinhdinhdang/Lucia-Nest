@echo off
cd /d "%~dp0"
if exist worker.log (start "" notepad worker.log) else (echo Chua co nhat ky. & pause)
