@echo off
setlocal
cd /d "%~dp0"
set "SOLAR_PY=python"
if exist ".venv\Scripts\python.exe" set "SOLAR_PY=.venv\Scripts\python.exe"
"%SOLAR_PY%" -X utf8 ai\credentials.py
pause
