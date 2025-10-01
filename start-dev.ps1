Write-Host "Starting Gold Investment App Development Environment..." -ForegroundColor Green
Write-Host ""

Write-Host "Starting PostgreSQL and Redis with Docker..." -ForegroundColor Yellow
docker-compose up postgres redis -d

Write-Host ""
Write-Host "Waiting for services to start..." -ForegroundColor Yellow
Start-Sleep -Seconds 10

Write-Host ""
Write-Host "Starting Backend API..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd backend; npm run dev"

Write-Host ""
Write-Host "Starting Admin Panel..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd admin-panel; npm start"

Write-Host ""
Write-Host "Starting Flutter App..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd frontend; flutter run"

Write-Host ""
Write-Host "All services are starting..." -ForegroundColor Green
Write-Host "Backend API: http://localhost:3000" -ForegroundColor White
Write-Host "Admin Panel: http://localhost:3001" -ForegroundColor White
Write-Host "Flutter App: Will open on your device/emulator" -ForegroundColor White
Write-Host ""
Write-Host "Press any key to stop all services..." -ForegroundColor Red
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")

Write-Host ""
Write-Host "Stopping all services..." -ForegroundColor Yellow
docker-compose down
Get-Process -Name "node" -ErrorAction SilentlyContinue | Stop-Process -Force
Get-Process -Name "flutter" -ErrorAction SilentlyContinue | Stop-Process -Force
Write-Host "All services stopped." -ForegroundColor Green
