@echo off
cd /d "%~dp0"
where py >nul 2>nul && (py tools\convert.py --all) || (python tools\convert.py --all)
echo.
pause
