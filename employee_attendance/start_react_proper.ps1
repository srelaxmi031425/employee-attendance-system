# Set execution policy for this script
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser -Force

# Navigate to project directory
Set-Location "C:\Users\srela\Desktop\wG\employee_attendance"

Write-Host "Starting React Development Server..." -ForegroundColor Green
Write-Host "Project Location: $PWD" -ForegroundColor Yellow

# Check if node_modules exists
if (-not (Test-Path "node_modules")) {
    Write-Host "Installing dependencies..." -ForegroundColor Yellow
    npm install
}

# Start React development server
Write-Host "Starting React app..." -ForegroundColor Green
npm start

# Keep the script running
Read-Host "Press Enter to exit..."
