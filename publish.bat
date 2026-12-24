@echo off
rem Uploads the latest changes to GitHub, which then publishes the site.
cd /d "%~dp0"
git add -A
git diff --cached --quiet || git commit -m "Update the songbook"
git push -u origin main
echo.
pause
