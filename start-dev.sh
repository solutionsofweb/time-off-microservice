#!/bin/bash

# Time-Off Microservice - Development Startup Script
# This script initializes and runs both the main service and mock HCM server

set -e

echo "================================"
echo "Time-Off Microservice Setup"
echo "================================"

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed"
    exit 1
fi

echo "✅ Node.js $(node -v)"

# Create data directory
if [ ! -d "./data" ]; then
    echo "📁 Creating data directory..."
    mkdir -p ./data
fi

# Check if node_modules exists
if [ ! -d "./node_modules" ]; then
    echo "📦 Installing dependencies..."
    npm install --legacy-peer-deps
fi

# Create .env.local if it doesn't exist
if [ ! -f "./.env.local" ]; then
    echo "⚙️  Creating .env.local from .env.example..."
    cp .env.example .env.local
    echo "✅ Created .env.local (customize as needed)"
fi

echo ""
echo "================================"
echo "🚀 Starting Services"
echo "================================"
echo ""
echo "Press Ctrl+C to stop all services"
echo ""

# Start main service in background
echo "Starting Time-Off Microservice on http://localhost:3000..."
npm run start:dev &
SERVICE_PID=$!

# Wait a bit for service to start
sleep 3

# Start mock HCM server in background
echo "Starting Mock HCM Server on http://localhost:3001..."
node -r ts-node/register src/shared/utils/mock-hcm.server.ts &
HCM_PID=$!

# Function to cleanup on script exit
cleanup() {
    echo ""
    echo "🛑 Stopping services..."
    kill $SERVICE_PID 2>/dev/null || true
    kill $HCM_PID 2>/dev/null || true
    echo "✅ Services stopped"
}

trap cleanup EXIT

# Keep script running
echo ""
echo "================================"
echo "✅ All services running!"
echo "================================"
echo ""
echo "📚 API Documentation: http://localhost:3000/api/docs"
echo "🧪 Try a balance request:"
echo "   curl http://localhost:3000/api/v1/balances/EMP001"
echo ""
echo "Press Ctrl+C to stop"

wait
