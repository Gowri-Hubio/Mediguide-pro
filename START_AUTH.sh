#!/bin/bash
# Quick start script for the authentication system

echo "🔐 MediGuide Authentication System - Quick Start"
echo "================================================"
echo ""

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js v16+."
    exit 1
fi

echo "✅ Node.js version: $(node --version)"
echo ""

# Backend setup
echo "📦 Setting up Backend..."
cd auth
npm install

echo ""
echo "⚠️  Please configure .env file:"
echo "   - Copy .env.example to .env"
echo "   - Set DB_HOST, DB_USER, DB_PASSWORD"
echo "   - Set EMAIL_USER and EMAIL_PASSWORD (Gmail)"
echo ""

# Frontend setup
echo "📦 Setting up Frontend..."
cd ../auth-ui
npm install

echo ""
echo "✅ Setup complete!"
echo ""
echo "🚀 To start the system:"
echo "   Terminal 1: cd auth && npm run dev"
echo "   Terminal 2: cd auth-ui && npm run dev"
echo ""
echo "🌐 Access the app:"
echo "   Frontend: http://localhost:3001"
echo "   Backend:  http://localhost:5001"
