#!/bin/bash

# ReMiT Platform Setup Script
# This script sets up the entire ReMiT development environment

set -e  # Exit on any error

echo "🚀 Setting up ReMiT Platform..."
echo "================================="

# Check prerequisites
check_prerequisites() {
    echo "📋 Checking prerequisites..."
    
    # Check Node.js
    if ! command -v node &> /dev/null; then
        echo "❌ Node.js is not installed. Please install Node.js 18+ first."
        echo "   Visit: https://nodejs.org/"
        exit 1
    fi
    
    NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
    if [ "$NODE_VERSION" -lt 18 ]; then
        echo "❌ Node.js version must be 18 or higher. Current: $(node -v)"
        exit 1
    fi
    echo "✅ Node.js $(node -v) found"
    
    # Check Python
    if ! command -v python3 &> /dev/null; then
        echo "❌ Python 3 is not installed. Please install Python 3.9+ first."
        echo "   Visit: https://python.org/"
        exit 1
    fi
    
    PYTHON_VERSION=$(python3 -c 'import sys; print(".".join(map(str, sys.version_info[:2])))')
    if ! python3 -c 'import sys; exit(0 if sys.version_info >= (3, 9) else 1)' 2>/dev/null; then
        echo "❌ Python version must be 3.9 or higher. Current: $PYTHON_VERSION"
        exit 1
    fi
    echo "✅ Python $PYTHON_VERSION found"
    
    # Check Git
    if ! command -v git &> /dev/null; then
        echo "❌ Git is not installed. Please install Git first."
        exit 1
    fi
    echo "✅ Git $(git --version | cut -d' ' -f3) found"
    
    echo "✅ All prerequisites satisfied!"
    echo ""
}

# Install dependencies
install_dependencies() {
    echo "📦 Installing dependencies..."
    
    # Root workspace
    echo "   Installing root workspace..."
    npm install
    
    # Smart contracts
    echo "   Installing smart contract dependencies..."
    cd contracts
    npm install
    cd ..
    
    # Backend
    echo "   Installing backend dependencies..."
    cd backend
    npm install
    cd ..
    
    # Frontend
    echo "   Installing frontend dependencies..."
    cd frontend
    npm install
    cd ..
    
    # AI Service
    echo "   Setting up AI service virtual environment..."
    cd ai-service
    
    # Create virtual environment if it doesn't exist
    if [ ! -d "venv" ]; then
        python3 -m venv venv
        echo "✅ Created Python virtual environment"
    fi
    
    # Activate virtual environment and install dependencies
    source venv/bin/activate 2>/dev/null || source venv/Scripts/activate 2>/dev/null
    pip install -r requirements.txt
    echo "✅ Installed AI service dependencies"
    deactivate 2>/dev/null || true
    cd ..
    
    echo "✅ All dependencies installed!"
    echo ""
}

# Setup environment files
setup_environment() {
    echo "⚙️  Setting up environment files..."
    
    # Smart contracts
    if [ ! -f "contracts/.env" ]; then
        cp contracts/.env.example contracts/.env
        echo "✅ Created contracts/.env (please edit with your private key)"
    fi
    
    # Backend
    if [ ! -f "backend/.env" ]; then
        cp backend/.env.example backend/.env
        echo "✅ Created backend/.env (please edit with your configuration)"
    fi
    
    # Frontend
    if [ ! -f "frontend/.env.local" ]; then
        cp frontend/.env.example frontend/.env.local
        echo "✅ Created frontend/.env.local (please edit with your configuration)"
    fi
    
    echo "⚠️  IMPORTANT: Please edit the .env files with your actual configuration!"
    echo "   - contracts/.env: Add your private key and RPC URLs"
    echo "   - backend/.env: Add contract addresses after deployment"
    echo "   - frontend/.env.local: Add API URLs and contract addresses"
    echo ""
}

# Compile smart contracts
compile_contracts() {
    echo "🔨 Compiling smart contracts..."
    cd contracts
    npm run compile
    echo "✅ Smart contracts compiled successfully!"
    cd ..
    echo ""
}

# Run tests
run_tests() {
    echo "🧪 Running tests..."
    
    # Smart contract tests
    echo "   Testing smart contracts..."
    cd contracts
    npm run test
    cd ..
    
    # Backend tests (if they exist)
    if [ -f "backend/package.json" ] && grep -q '"test"' backend/package.json; then
        echo "   Testing backend..."
        cd backend
        npm run test 2>/dev/null || echo "   ⚠️  Backend tests not available or failed"
        cd ..
    fi
    
    echo "✅ Tests completed!"
    echo ""
}

# Create development database
setup_database() {
    echo "🗄️  Setting up database..."
    
    # Check if MongoDB is running locally
    if command -v mongosh &> /dev/null; then
        echo "   Found MongoDB CLI, setting up local database..."
        mongosh --eval "use remit-db; db.test.insertOne({setup: true, timestamp: new Date()})" &>/dev/null || true
        echo "✅ Local database setup attempted"
    else
        echo "   ⚠️  MongoDB not found locally. Please set up MongoDB Atlas or install MongoDB locally."
        echo "      For MongoDB Atlas: https://cloud.mongodb.com/"
        echo "      For local MongoDB: https://docs.mongodb.com/manual/installation/"
    fi
    echo ""
}

# Display next steps
show_next_steps() {
    echo "🎉 Setup completed successfully!"
    echo "=================================="
    echo ""
    echo "📝 Next Steps:"
    echo ""
    echo "1. 🔐 Edit environment files with your configuration:"
    echo "   - contracts/.env (add private key and RPC URLs)"
    echo "   - backend/.env (will need contract addresses after deployment)"
    echo "   - frontend/.env.local (add API URLs)"
    echo ""
    echo "2. 🚀 Deploy smart contracts to Arbitrum Sepolia:"
    echo "   cd contracts"
    echo "   npm run deploy:sepolia"
    echo ""
    echo "3. 📋 Copy contract addresses to backend and frontend .env files"
    echo ""
    echo "4. 🏃 Start development servers:"
    echo "   # Terminal 1 - Backend API"
    echo "   cd backend && npm run dev"
    echo ""
    echo "   # Terminal 2 - AI Service"
    echo "   cd ai-service && source venv/bin/activate && python -m uvicorn app.main:app --reload --port 8000"
    echo ""
    echo "   # Terminal 3 - Frontend"
    echo "   cd frontend && npm run dev"
    echo ""
    echo "5. 🌐 Access the application:"
    echo "   - Frontend: http://localhost:3000"
    echo "   - Backend API: http://localhost:3001"
    echo "   - AI Service: http://localhost:8000"
    echo "   - API Docs: http://localhost:8000/docs"
    echo ""
    echo "📚 Documentation:"
    echo "   - README.md - Project overview"
    echo "   - docs/DEPLOYMENT.md - Detailed deployment guide"
    echo "   - docs/API.md - API documentation"
    echo ""
    echo "🆘 Need help?"
    echo "   - 📧 Email: dev@remit.platform"
    echo "   - 📖 Docs: https://docs.remit.dev"
    echo "   - 🐛 Issues: https://github.com/remit-platform/remit/issues"
    echo ""
    echo "Happy building! 🚀"
}

# Main execution
main() {
    echo "ReMiT Platform Setup"
    echo "===================="
    echo "This script will set up the complete ReMiT development environment."
    echo ""
    
    # Ask for confirmation
    read -p "Do you want to continue? (y/N): " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        echo "Setup cancelled."
        exit 0
    fi
    echo ""
    
    check_prerequisites
    install_dependencies
    setup_environment
    compile_contracts
    run_tests
    setup_database
    show_next_steps
}

# Run main function
main "$@"
