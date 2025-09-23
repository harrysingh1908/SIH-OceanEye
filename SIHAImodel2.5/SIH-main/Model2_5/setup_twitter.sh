#!/bin/bash
# Quick Twitter API Setup Script for Ocean Eye Model 2.5

echo "🐦 Ocean Eye Model 2.5 - Twitter API Setup"
echo "=============================================="
echo

# Check if .env exists
if [ ! -f .env ]; then
    echo "📝 Creating .env file from template..."
    cp .env.template .env
    echo "✅ .env file created"
else
    echo "📁 .env file already exists"
fi

echo
echo "🔑 Twitter API Configuration Required:"
echo "   1. TWITTER_API_KEY"
echo "   2. TWITTER_API_SECRET" 
echo "   3. TWITTER_BEARER_TOKEN"
echo "   4. TWITTER_ACCESS_TOKEN (optional)"
echo "   5. TWITTER_ACCESS_TOKEN_SECRET (optional)"
echo
echo "📝 Please edit the .env file and add your Twitter API credentials:"
echo "   nano .env"
echo
echo "🔗 Get Twitter API keys from: https://developer.twitter.com/"
echo
echo "✨ After adding keys, rebuild Docker container:"
echo "   docker build -t model2_5_api:latest ."
echo "   docker run -d --name ocean-eye-system -p 8000:8000 --env-file .env model2_5_api:latest"
echo
echo "🌊 Ocean Eye will then include Twitter maritime monitoring!"