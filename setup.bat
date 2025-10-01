@echo off
echo Setting up Gold Investment App...
echo.

echo Installing Backend Dependencies...
cd backend
npm install
cd ..

echo.
echo Installing Admin Panel Dependencies...
cd admin-panel
npm install
cd ..

echo.
echo Installing Flutter Dependencies...
cd frontend
flutter pub get
cd ..

echo.
echo Creating Environment File...
copy backend\env.example backend\.env

echo.
echo Setting up Database with Docker...
docker-compose up postgres redis -d

echo.
echo Waiting for database to start...
timeout /t 15 /nobreak > nul

echo.
echo Running Database Migrations...
cd backend
npm run migrate
cd ..

echo.
echo Setup Complete!
echo.
echo To start the development environment, run:
echo   start-dev.bat
echo.
echo Or manually start each service:
echo   Backend: cd backend && npm run dev
echo   Admin: cd admin-panel && npm start  
echo   Flutter: cd frontend && flutter run
echo.
pause
