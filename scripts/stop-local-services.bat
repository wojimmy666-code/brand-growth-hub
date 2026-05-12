@echo off
setlocal
pushd "%~dp0.."
set "ROOT=%CD%"
popd
powershell -NoProfile -ExecutionPolicy Bypass -File "%ROOT%\scripts\stop-local-services.ps1" %*
