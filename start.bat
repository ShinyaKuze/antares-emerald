@echo off
setlocal
cd /d "%~dp0"
set "PY=python"
where python >nul 2>nul
if errorlevel 1 (
  where py >nul 2>nul
  if errorlevel 1 (
    echo Python 3.9 or newer is required. Install it from https://www.python.org/downloads/
    pause
    exit /b 1
  )
  set "PY=py -3"
)
%PY% server.py --open --port 8080
if errorlevel 1 (
  echo.
  echo The preview could not start. If port 8080 is already in use, close that program or run:
  echo   python server.py --port 8090 --open
  pause
)
endlocal
