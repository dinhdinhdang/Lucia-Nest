@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo === Cai dat may thu thap video viral ===
where py >nul 2>nul
if %errorlevel%==0 (set PY=py -3) else (set PY=python)
%PY% --version >nul 2>nul
if errorlevel 1 (
  echo Chua co Python. Dang cai Python 3.12 bang winget...
  winget install -e --id Python.Python.3.12 --accept-package-agreements --accept-source-agreements
  echo.
  echo Cai Python xong. Hay DONG cua so nay va chay lai cai-dat.bat
  pause
  exit /b
)
if not exist .venv %PY% -m venv .venv
.venv\Scripts\python -m pip install --upgrade pip
.venv\Scripts\python -m pip install -r requirements.txt
if errorlevel 1 (echo Loi khi cai thu vien. & pause & exit /b)
rem Dung Edge co san tren Windows; tai them Chromium du phong
.venv\Scripts\python -m playwright install chromium
echo.
echo Xong! Bay gio chay file chay.bat
pause
