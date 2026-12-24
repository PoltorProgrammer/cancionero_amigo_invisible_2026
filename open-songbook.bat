@echo off
rem Opens the songbook in your browser. Close this window to stop it.
cd /d "%~dp0"
set "PY="
where py >nul 2>nul && set "PY=py"
if not defined PY where python >nul 2>nul && set "PY=python"
if not defined PY (
  echo Python 3 is needed to run the songbook: https://www.python.org/downloads/
  pause
  exit /b 1
)
%PY% tools\serve.py
if errorlevel 1 pause
