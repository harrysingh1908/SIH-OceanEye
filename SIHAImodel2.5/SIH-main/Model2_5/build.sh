#!/bin/bash
# Ocean Eye - Universal Build Script
# Works on Linux, macOS, and Windows (with Git Bash/WSL)

set -e

echo "🌊 Ocean Eye - Universal Build & Deploy Script"
echo "============================================="

# Check if Docker is available
if ! command -v docker &> /dev/null; then
    echo "❌ Docker not found. Please install Docker first."
    exit 1
fi

# Check if Docker is running
if ! docker version &> /dev/null; then
    echo "❌ Docker is not running. Please start Docker and try again."
    exit 1
fi

echo "✅ Docker is ready"

# Build the image
echo ""
echo "🔨 Building Ocean Eye Docker image..."
docker build -t ocean-eye:latest .

if [ $? -eq 0 ]; then
    echo "✅ Build completed successfully"
    
    # Ask user if they want to run the system
    echo ""
    read -p "🚀 Would you like to run Ocean Eye now? (y/N): " -n 1 -r
    echo
    
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        echo "🌊 Starting Ocean Eye system..."
        docker-compose up -d
        
        if [ $? -eq 0 ]; then
            echo "✅ Ocean Eye is now running!"
            echo "📊 Check logs: docker-compose logs -f ocean-eye"
            echo "🛑 Stop system: docker-compose down"
        else
            echo "❌ Failed to start Ocean Eye system"
            exit 1
        fi
    else
        echo "💡 To run later: docker-compose up -d"
    fi
else
    echo "❌ Build failed"
    exit 1
fi