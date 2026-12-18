@echo off
chcp 65001 >nul
cd /d "%~dp0"
if not exist .venv\Scripts\pythonw.exe (echo Chua cai dat. Hay chay cai-dat.bat truoc. & pause & exit /b)
echo === Bat may thu thap tu chay ngam moi khi mo may ===
echo Neu dang mo cua so chay.bat thi dong no truoc.
echo.
rem Dang nhap (lan dau hoi email + mat khau admin; lan sau chi kiem tra phien con han)
.venv\Scripts\python worker.py --dang-nhap
if errorlevel 1 (echo Dang nhap khong duoc. & pause & exit /b)
rem Tao loi tat trong thu muc Startup cua Windows: chay pythonw (khong co cua so)
powershell -NoProfile -ExecutionPolicy Bypass -Command "$d=(Get-Location).Path; $q=[char]34; $s=(New-Object -ComObject WScript.Shell).CreateShortcut([Environment]::GetFolderPath('Startup')+'\Lucia Viral.lnk'); $s.TargetPath=$d+'\.venv\Scripts\pythonw.exe'; $s.Arguments=$q+$d+'\worker.py'+$q+' --an'; $s.WorkingDirectory=$d; $s.Save()"
if errorlevel 1 (echo Khong tao duoc loi tat khoi dong. & pause & exit /b)
start "" .venv\Scripts\pythonw.exe worker.py --an
echo.
echo Xong! May thu thap dang chay ngam va se tu chay moi khi mo may.
echo Kiem tra: vao Admin - Video viral, thay "May thu thap dang bat" la duoc (doi khoang 20 giay).
echo Muon tat: bam dup tat-tu-dong.bat
pause
