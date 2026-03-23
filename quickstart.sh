#!/bin/bash

# Mamba Strike Quick Start Script
# This script sets up and runs the full-stack 3D snake game

echo "🐍 Mamba Strike - Quick Start"
echo "================================"

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js 16+ first."
    exit 1
fi

# Check Node.js version
NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 16 ]; then
    echo "❌ Node.js version 16+ is required. Current version: $(node -v)"
    exit 1
fi

echo "✅ Node.js $(node -v) detected"

# Install dependencies
echo "📦 Installing dependencies..."
npm install

if [ $? -ne 0 ]; then
    echo "❌ Failed to install dependencies"
    exit 1
fi

echo "✅ Dependencies installed"

# Create environment file if it doesn't exist
if [ ! -f .env ]; then
    echo "📝 Creating .env file..."
    cp .env.example .env
    echo "✅ .env file created (edit it to add your GEMINI_API_KEY if needed)"
fi

# Build the project
echo "🔨 Building project..."
npm run build

if [ $? -ne 0 ]; then
    echo "❌ Build failed"
    exit 1
fi

echo "✅ Build completed"

# Start the multiplayer server in background
echo "🚀 Starting multiplayer server..."
npm run start:prod &
SERVER_PID=$!

# Wait a moment for server to start
sleep 3

# Check if server is running
if kill -0 $SERVER_PID 2>/dev/null; then
    echo "✅ Multiplayer server started (PID: $SERVER_PID)"
else
    echo "❌ Failed to start multiplayer server"
    exit 1
fi

# Start the development server
echo "🌐 Starting development server..."
echo ""
echo "🎮 Mamba Strike is now running!"
echo "================================"
echo "📱 Web App:     http://localhost:3000"
echo "🎯 Multiplayer: http://localhost:3001"
echo ""
echo "🎮 Game Controls:"
echo "   • Single Player: WASD/Arrow Keys + Space(ESC) to pause"
echo "   • Multiplayer: Join from the menu"
echo ""
echo "🛠️  Development:"
echo "   • Edit src/ files and changes will hot-reload"
echo "   • Server logs are in the terminal"
echo ""
echo "🛑 To stop: Press Ctrl+C"
echo ""

npm run dev

# Cleanup when script ends
kill $SERVER_PID 2>/dev/null
echo ""
echo "👋 Thanks for playing Mamba Strike!"