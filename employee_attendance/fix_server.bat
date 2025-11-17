@echo off
echo Stopping current servers...
taskkill /F /IM python.exe 2>nul
taskkill /F /IM node.exe /FI "WINDOWTITLE eq *" 2>nul
timeout /t 2 >nul

echo Starting correct server...
cd /d "C:\Users\srela\Desktop\wG\employee_attendance"
node run_complete.js

pause
