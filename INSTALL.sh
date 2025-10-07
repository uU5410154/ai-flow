#!/bin/bash

# Flow Template Installation Script
# Automatically installs all dependencies

echo "╔═══════════════════════════════════════════════════════╗"
echo "║     Flow Template - Installation Script              ║"
echo "╚═══════════════════════════════════════════════════════╝"
echo ""

# Check Node.js
echo "🔍 Checking Node.js..."
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js 16+ first."
    exit 1
fi

NODE_VERSION=$(node -v)
echo "✅ Node.js found: $NODE_VERSION"
echo ""

# Install frontend dependencies
echo "📦 Installing frontend dependencies..."
cd frontend
npm install
if [ $? -eq 0 ]; then
    echo "✅ Frontend dependencies installed"
else
    echo "❌ Frontend installation failed"
    exit 1
fi
echo ""

# Install backend dependencies
echo "📦 Installing backend dependencies..."
cd ../backend
npm install
if [ $? -eq 0 ]; then
    echo "✅ Backend dependencies installed"
else
    echo "❌ Backend installation failed"
    exit 1
fi
echo ""

# Create .env file if it doesn't exist
if [ ! -f .env ]; then
    echo "📝 Creating .env file..."
    cp .env.example .env
    echo "✅ Created .env file"
fi
echo ""

cd ..

echo "╔═══════════════════════════════════════════════════════╗"
echo "║          Installation Complete! ✅                     ║"
echo "╠═══════════════════════════════════════════════════════╣"
echo "║  Next steps:                                          ║"
echo "║                                                       ║"
echo "║  1. Start MongoDB:                                    ║"
echo "║     mongod --port 27017                               ║"
echo "║                                                       ║"
echo "║  2. Start Backend (in new terminal):                  ║"
echo "║     cd backend && npm run dev                         ║"
echo "║                                                       ║"
echo "║  3. Start Frontend (in new terminal):                 ║"
echo "║     cd frontend && npm start                          ║"
echo "║                                                       ║"
echo "║  4. Open http://localhost:3005                        ║"
echo "║                                                       ║"
echo "║  📖 See GETTING_STARTED.md for full guide            ║"
echo "╚═══════════════════════════════════════════════════════╝"
echo ""
