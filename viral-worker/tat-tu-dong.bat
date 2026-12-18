@echo off
chcp 65001 >nul
cd /d "%~dp0"
del "%APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup\Lucia Viral.lnk" >nul 2>nul
if exist worker.pid (
  for /f %%p in (worker.pid) do (
    tasklist /FI "PID eq %%p" | find /i "python" >nul && taskkill /PID %%p /T /F >nul 2>nul
  )
  del worker.pid >nul 2>nul
)
echo Da tat may thu thap va bo tu chay khi mo may.
echo Muon bat lai: bam dup bat-tu-dong.bat (hoac chay.bat de chay co cua so).
pause
