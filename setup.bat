@echo off
REM ReMiT Platform Setup Script for Windows
REM This script sets up the entire ReMiT development environment

echo 🚀 Setting up ReMiT Platform...
echo =================================

REM Check prerequisites
echo 📋 Checking prerequisites...

REM Check Node.js
where node >nul 2>&1
if %ERRORLEVEL% neq 0 (
    echo ❌ Node.js is not installed. Please install Node.js 18+ first.
    echo    Visit: https://nodejs.org/
    pause
    exit /b 1
)
echo ✅ Node.js found

REM Check Python
where python >nul 2>&1
if %ERRORLEVEL% neq 0 (
    echo ❌ Python is not installed. Please install Python 3.9+ first.
    echo    Visit: https://python.org/
    pause
    exit /b 1
)
echo ✅ Python found

REM Check Git
where git >nul 2>&1
if %ERRORLEVEL% neq 0 (
    echo ❌ Git is not installed. Please install Git first.
    pause
    exit /b 1
)
echo ✅ Git found

echo ✅ All prerequisites satisfied!
echo.

REM Install dependencies
echo 📦 Installing dependencies...

echo    Installing root workspace...
call npm install

echo    Installing smart contract dependencies...
cd contracts
call npm install
cd ..

echo    Installing backend dependencies...
cd backend
call npm install
cd ..

echo    Installing frontend dependencies...
cd frontend
call npm install
cd ..

echo    Setting up AI service virtual environment...
cd ai-service

REM Create virtual environment if it doesn't exist
if not exist "venv" (
    python -m venv venv
    echo ✅ Created Python virtual environment
)

REM Activate virtual environment and install dependencies
call venv\Scripts\activate.bat
pip install -r requirements.txt
echo ✅ Installed AI service dependencies
call deactivate
cd ..

echo ✅ All dependencies installed!
echo.

REM Setup environment files
echo ⚙️ Setting up environment files...

if not exist "contracts\.env" (
    copy "contracts\.env.example" "contracts\.env"
    echo ✅ Created contracts\.env
)

if not exist "backend\.env" (
    copy "backend\.env.example" "backend\.env"
    echo ✅ Created backend\.env
)

if not exist "frontend\.env.local" (
    copy "frontend\.env.example" "frontend\.env.local"
    echo ✅ Created frontend\.env.local
)

echo ⚠️ IMPORTANT: Please edit the .env files with your actual configuration!
echo.

REM Compile smart contracts
echo 🔨 Compiling smart contracts...
cd contracts
call npm run compile
echo ✅ Smart contracts compiled successfully!
cd ..
echo.

REM Display next steps
echo 🎉 Setup completed successfully!
echo ==================================
echo.
echo 📝 Next Steps:
echo.
echo 1. 🔐 Edit environment files with your configuration
echo 2. 🚀 Deploy smart contracts: cd contracts && npm run deploy:sepolia
echo 3. 📋 Copy contract addresses to backend and frontend .env files
echo 4. 🏃 Start development servers in separate terminals:
echo    - Backend: cd backend && npm run dev
echo    - AI Service: cd ai-service && venv\Scripts\activate && python -m uvicorn app.main:app --reload --port 8000
echo    - Frontend: cd frontend && npm run dev
echo.
echo 🌐 Access URLs:
echo    - Frontend: http://localhost:3000
echo    - Backend API: http://localhost:3001
echo    - AI Service: http://localhost:8000
echo.
echo Happy building! 🚀
echo.
pause
