@echo off
title React Development Server
color 0A

echo ========================================
echo    Starting React Development Server
echo ========================================
echo.

cd /d "C:\Users\srela\Desktop\wG\employee_attendance"

echo Current Directory: %CD%
echo.

REM Check if node_modules exists
if not exist "node_modules" (
    echo Installing dependencies...
    call npm install
    echo.
)

echo Starting React application...
echo This will open in your default browser...
echo.

REM Start React development server
call npm start

echo.
echo React server stopped.
pause
