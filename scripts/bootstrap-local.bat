@echo off
setlocal EnableExtensions EnableDelayedExpansion

pushd "%~dp0.."
set "ROOT=%CD%"
popd
cd /d "%ROOT%"

set "TEMP=D:\tmp"
set "TMP=D:\tmp"
if not exist "%TEMP%" mkdir "%TEMP%" >nul 2>nul

echo ============================================
echo BrandGrowthHub local bootstrap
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

echo [3/5] Generating Prisma client...
call npm run prisma:generate
if errorlevel 1 exit /b 1

echo [4/5] Pushing schema to local database...
call npm run prisma:push
if errorlevel 1 exit /b 1

echo [5/5] Seeding demo data...
call npm run db:seed
if errorlevel 1 exit /b 1

> "%ROOT%\apps\api\.bootstrap.complete" echo ok

echo.
echo Bootstrap completed.
echo You can now run scripts\start-local.bat.
echo.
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
