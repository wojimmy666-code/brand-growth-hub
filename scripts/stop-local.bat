@echo off
setlocal EnableExtensions EnableDelayedExpansion

set "ROOT=%~dp0.."
cd /d "%ROOT%"

set "TEMP=D:\tmp"
set "TMP=D:\tmp"
if not exist "%TEMP%" mkdir "%TEMP%" >nul 2>nul

echo ============================================
echo BrandGrowthHub local stop
echo ============================================

call :StopPort 3001 API
call :StopPort 3000 WEB

set "USE_DOCKER=0"
where docker >nul 2>nul
if not errorlevel 1 (
  docker info >nul 2>nul
  if not errorlevel 1 set "USE_DOCKER=1"
)

if "%USE_DOCKER%"=="1" (
  if exist "docker-compose.yml" (
    echo [INFO] Stopping Docker containers...
    docker compose down --remove-orphans
  ) else (
    echo [INFO] Docker is available, but docker-compose.yml was not found.
  )
) else (
  echo [INFO] Docker unavailable or engine not ready, skipping container shutdown.
)

echo.
echo Stop complete.
echo.
pause
exit /b 0

:StopPort
set "STOP_PORT=%~1"
set "STOP_NAME=%~2"
echo [INFO] Releasing %STOP_NAME% on port %STOP_PORT%...
powershell -NoProfile -Command "$port = %STOP_PORT%; $pids = Get-NetTCPConnection -State Listen -LocalPort $port -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess -Unique; if ($pids) { Stop-Process -Id $pids -Force -ErrorAction SilentlyContinue }" >nul 2>nul

timeout /t 1 /nobreak >nul

powershell -NoProfile -Command "if (Test-NetConnection -ComputerName localhost -Port %STOP_PORT% -InformationLevel Quiet) { exit 1 } else { exit 0 }" >nul 2>nul
if errorlevel 1 (
  echo [WARN] Port %STOP_PORT% is still open.
) else (
  echo [OK] %STOP_NAME% stopped.
)
exit /b 0
