@echo off
cd /d "%~dp0"
docker compose up -d --build
if errorlevel 1 (
  echo Docker startup failed. Read README.md or run docker compose logs.
  pause
  exit /b 1
)
docker compose ps
start "" http://localhost:3000
pause
