# Ocean Eye Model2.5 - Marine Hazard Detection System

🌊 AI-powered ocean hazard monitoring system for real-time marine safety.

## Overview

Ocean Eye Model2.5 monitors marine hazards through multi-source data collection, NLP analysis, and real-time alerting. Built for the INCOIS SIH Hackathon.

**Key Features:**
- **Multi-Source Collection**: SACHET, INCOIS, IMD, NDMA, YouTube, Twitter, news portals
- **AI Analysis**: Transformer models for hazard classification and severity assessment  
- **Real-Time Alerts**: Anomaly detection with SMS notifications
- **Unified Output**: Standardized JSON schema for dashboards and APIs

## Quick Start

### Docker (Recommended)

```bash
# Build and run
./build.sh

# Or manually:
docker build -t ocean-eye:latest .
docker-compose up -d
```

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Copy environment template
cp .env.template .env
# Edit .env with your API keys (optional)

# Run system
python main.py

# Run demo
python comprehensive_demo.py
```

## Project Structure

```
Model2_5/
├── main.py                    # Main orchestrator
├── comprehensive_demo.py      # Full system demo
├── requirements.txt           # Dependencies
├── build.sh                   # Universal build script
├── Dockerfile                 # Container setup
├── docker-compose.yml         # Multi-service deployment
├── config/settings.py         # Configuration
├── crawlers/                  # Data collectors
├── processors/                # NLP analysis
├── exporters/                 # Output formatting
└── utils/                     # Shared utilities
```
python main.py --no-sms

# Test mode (reduced data collection)
python main.py --test-mode
```

### 3. Individual Components

```bash
# Test individual crawlers
python crawlers/sachet_crawler.py
python crawlers/youtube_crawler.py

# Test NLP processor
python processors/processor.py

# Test anomaly detector
python processors/anomaly_detector.py

# Test exporter
python exporters/exporter.py
```

## 🔧 Configuration

### API Keys (Optional)

Add these to your `.env` file for full functionality:

```env
# Twitter/X API
TWITTER_API_KEY=your_key_here
TWITTER_API_SECRET=your_secret_here
TWITTER_BEARER_TOKEN=your_bearer_token_here

# YouTube API
YOUTUBE_API_KEY=your_youtube_key_here

# Twilio SMS
## Configuration

### Environment Variables

Copy `.env.template` to `.env` and configure:

```bash
# API Keys (optional - system uses mock data if not provided)
YOUTUBE_API_KEY=your_youtube_api_key_here
TWITTER_BEARER_TOKEN=your_twitter_bearer_token

# Twilio SMS (optional)
TWILIO_ACCOUNT_SID=your_account_sid_here
TWILIO_AUTH_TOKEN=your_auth_token_here
TWILIO_PHONE_NUMBER=your_twilio_number_here
SMS_RECIPIENTS=+91xxxxxxxxxx,+91xxxxxxxxxx
```

### Data Sources

Configure in `config/settings.py`:
```python
SOURCES = {
    "sachet": {"enabled": True, "update_interval": 300},
    "incois": {"enabled": True, "update_interval": 600},
    # ... more sources
}
```

## Architecture

**Data Flow:**
1. **Crawlers** collect data from multiple sources in parallel
2. **Processors** analyze content using NLP models for hazard classification
3. **Anomaly Detector** monitors for unusual patterns and alerts
4. **Exporter** formats results in standardized JSON schema

**Key Components:**
- **AI Models**: BART Large MNLI, RoBERTa Twitter Sentiment
- **Anomaly Detection**: Z-score based detection with SMS alerts
- **Output**: Unified JSON schema for dashboard integration

## Output Format

```json
{
  "exportInfo": {
    "analysisId": "string",
    "exportedAt": "ISO8601 timestamp"
  },
  "alerts": [
    {
      "type": "tsunami|cyclone|storm_surge|flooding|earthquake|high_waves",
      "severity": "CRITICAL|WARNING|ADVISORY",
      "location": "string",
      "coordinates": {"lat": 20.5, "lng": 85.8},
      "timestamp": "ISO8601"
    }
  ]
}
```

## Testing & Development

```bash
# Run demo (mock data if no API keys)
python comprehensive_demo.py

# Test individual components
python crawlers/sachet_crawler.py
python processors/processor.py

# Debug mode
export LOG_LEVEL=DEBUG
python main.py
```

## Performance

- **Processing Time**: ~10 seconds for complete pipeline
- **Memory Usage**: ~2GB for full NLP models
- **Concurrent Processing**: All crawlers run in parallel
- **Graceful Fallbacks**: Mock data when APIs unavailable

---

**Team Ocean Eye** - Monitoring the seas, protecting the shores 🌊