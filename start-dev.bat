@echo off
echo Starting Gold Investment App Development Environment...
echo.

echo Starting PostgreSQL and Redis with Docker...
docker-compose up postgres redis -d

echo.
echo Waiting for services to start...
timeout /t 10 /nobreak > nul

echo.
echo Starting Backend API...
start "Backend API" cmd /k "cd backend && npm run dev"

echo.
echo Starting Admin Panel...
start "Admin Panel" cmd /k "cd admin-panel && npm start"

echo.
echo Starting Flutter App...
start "Flutter App" cmd /k "cd frontend && flutter run"

echo.
echo All services are starting...
echo Backend API: http://localhost:3000
echo Admin Panel: http://localhost:3001
echo Flutter App: Will open on your device/emulator
echo.
echo Press any key to stop all services...
pause > nul

echo.
echo Stopping all services...
docker-compose down
taskkill /f /im node.exe 2>nul
taskkill /f /im flutter.exe 2>nul
echo All services stopped.
