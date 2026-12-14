@echo off
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File android\build.ps1
pause
