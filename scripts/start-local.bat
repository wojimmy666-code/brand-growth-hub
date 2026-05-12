@echo off
setlocal EnableExtensions EnableDelayedExpansion

pushd "%~dp0.."
set "ROOT=%CD%"
popd
cd /d "%ROOT%"

set "TEMP=D:\tmp"
set "TMP=D:\tmp"
set "LOG_DIR=%ROOT%\logs"
if not exist "%TEMP%" mkdir "%TEMP%" >nul 2>nul
if not exist "%LOG_DIR%" mkdir "%LOG_DIR%" >nul 2>nul

echo ============================================
echo BrandGrowthHub local start
echo ============================================

where npm >nul 2>nul
if errorlevel 1 (
  echo [ERROR] npm was not found in PATH.
  exit /b 1
)

set "USE_DOCKER=0"
where docker >nul 2>nul
if not errorlevel 1 (
  docker info >nul 2>nul
  if not errorlevel 1 set "USE_DOCKER=1"
)

if not exist ".env" (
  echo [INFO] .env not found, copying from .env.example
  copy /Y ".env.example" ".env" >nul
)

echo [1/4] Installing dependencies...
call npm install
if errorlevel 1 exit /b 1

if "%USE_DOCKER%"=="1" (
  echo [2/4] Starting local infrastructure with Docker...
  docker compose up -d postgres redis
  if errorlevel 1 exit /b 1
  call :WaitForPort 5432 60 PostgreSQL
  if errorlevel 1 (
    echo [ERROR] PostgreSQL container did not become ready on localhost:5432.
    exit /b 1
  )
) else (
  echo [2/4] Docker unavailable or engine not ready, skipping containers.
  echo        Please make sure PostgreSQL is running on localhost:5432.
  call :WaitForPort 5432 60 PostgreSQL
  if errorlevel 1 (
    echo [ERROR] PostgreSQL is not reachable on localhost:5432.
    echo        Install PostgreSQL locally or install Docker Desktop and rerun this script.
    exit /b 1
  )
)

call :LaunchNpmService "BrandGrowthHub API" "@bgh/api" "%LOG_DIR%\api.out.log" "%LOG_DIR%\api.err.log" 3001
if errorlevel 1 exit /b 1

call :LaunchNpmService "BrandGrowthHub WEB" "@bgh/web" "%LOG_DIR%\web.out.log" "%LOG_DIR%\web.err.log" 3000
if errorlevel 1 exit /b 1

call :WaitForPort 3001 90 API
if errorlevel 1 (
  echo [ERROR] API did not become ready on port 3001.
  echo        Check %LOG_DIR%\api.err.log and %LOG_DIR%\api.out.log
  exit /b 1
)

call :WaitForPort 3000 90 WEB
if errorlevel 1 (
  echo [ERROR] WEB did not become ready on port 3000.
  echo        Check %LOG_DIR%\web.err.log and %LOG_DIR%\web.out.log
  exit /b 1
)

echo [4/4] Services are ready.
echo.
echo Web: http://localhost:3000
echo API: http://localhost:3001/api/health
echo Login: admin / admin123456
if "%USE_DOCKER%"=="0" echo PostgreSQL: localhost:5432 (local install required)
echo.
echo Logs:
echo   %LOG_DIR%\api.out.log
echo   %LOG_DIR%\api.err.log
echo   %LOG_DIR%\web.out.log
echo   %LOG_DIR%\web.err.log
echo.
pause
exit /b 0

:LaunchNpmService
set "SERVICE_NAME=%~1"
set "SERVICE_WORKSPACE=%~2"
set "STDOUT_LOG=%~3"
set "STDERR_LOG=%~4"
set "SERVICE_PORT=%~5"

call :PortOpen %SERVICE_PORT%
if not errorlevel 1 (
  echo [INFO] %SERVICE_NAME% already listening on port %SERVICE_PORT%, skipping launch.
  exit /b 0
)

echo [INFO] Starting %SERVICE_NAME%...
powershell -NoProfile -ExecutionPolicy Bypass -File "%ROOT%\scripts\start-npm-service.ps1" -Root "%ROOT%" -Workspace "%SERVICE_WORKSPACE%" -StdOutLog "%STDOUT_LOG%" -StdErrLog "%STDERR_LOG%"
if errorlevel 1 exit /b 1
exit /b 0

:PortOpen
set "CHECK_PORT=%~1"
powershell -NoProfile -Command "if (Test-NetConnection -ComputerName localhost -Port %CHECK_PORT% -InformationLevel Quiet) { exit 0 } else { exit 1 }" >nul 2>nul
exit /b %errorlevel%

:WaitForPort
set "WAIT_PORT=%~1"
set "WAIT_TIMEOUT=%~2"
set "WAIT_NAME=%~3"
set /a WAIT_COUNT=0

:WaitForPortLoop
call :PortOpen %WAIT_PORT%
if not errorlevel 1 exit /b 0

set /a WAIT_COUNT+=1
if !WAIT_COUNT! geq %WAIT_TIMEOUT% (
  exit /b 1
)

echo [INFO] Waiting for %WAIT_NAME% on port %WAIT_PORT%... (!WAIT_COUNT!/%WAIT_TIMEOUT%)
timeout /t 1 /nobreak >nul
goto :WaitForPortLoop
