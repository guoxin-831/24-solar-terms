@echo off
setlocal
cd /d "%~dp0"
set "SOLAR_PY=python"
if exist ".venv\Scripts\python.exe" set "SOLAR_PY=.venv\Scripts\python.exe"
"%SOLAR_PY%" -B -X utf8 -m ai.server --open
if errorlevel 1 pause
