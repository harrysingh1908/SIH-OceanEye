# 🌊 Ocean Intelligence - Maritime Hazard Detection System

> **Smart India Hackathon 2025 Project** - AI-powered ocean hazard monitoring and real-time marine safety intelligence system.

## 🏆 Project Overview

Ocean Intelligence is a comprehensive maritime safety solution that combines advanced AI models with real-time web monitoring to detect, analyze, and alert about marine hazards. Built for the **Smart India Hackathon (SIH) 2024**, this system addresses critical ocean safety challenges through intelligent data aggregation and automated threat detection.

## 🎯 Key Features

### 🤖 AI-Powered Analysis
- **Multi-Source Data Collection**: SACHET, INCOIS, IMD, NDMA, YouTube, Twitter, news portals
- **NLP-Based Classification**: Transformer models for hazard detection and severity assessment
- **Real-Time Processing**: Continuous monitoring with automated threat identification
- **Anomaly Detection**: Advanced algorithms for unusual marine activity detection

### 🌐 Web Dashboard
- **Interactive Ocean Map**: Real-time visualization of marine hazards and alerts
- **Live Data Feeds**: Dynamic updates from multiple maritime data sources
- **Alert Management**: Instant notifications for critical marine threats
- **Analytics Dashboard**: Comprehensive reporting and trend analysis

### ⚡ Real-Time Capabilities
- **SMS Alerts**: Immediate notifications for emergency situations
- **API Integration**: RESTful API for third-party system integration
- **Live Monitoring**: 24/7 automated surveillance of maritime conditions
- **Multi-Platform Support**: Web, mobile, and API access

## 🏗️ System Architecture

```
Ocean Intelligence/
├── 🤖 SIHAImodel2.5/          # AI Backend & Data Processing
│   ├── Model2_5/              # Core AI system
│   │   ├── main.py            # Main orchestrator
│   │   ├── crawlers/          # Data collection modules
│   │   ├── processors/        # AI analysis engines
│   │   ├── utils/             # Helper utilities
│   │   └── config/            # System configuration
│   └── README.md              # AI system documentation
└── 🌐 web-frontend/           # React Web Dashboard
    ├── src/                   # Frontend source code
    │   ├── pages/             # Application pages
    │   ├── components/        # Reusable UI components
    │   └── utils/             # Frontend utilities
    └── README.md              # Web app documentation
```

## 🚀 Quick Start

### Prerequisites
- **Python 3.11+** (for AI backend)
- **Node.js 18+** (for web frontend)
- **Docker** (recommended for easy deployment)

### 🐳 Docker Deployment (Recommended)

```bash
# Clone the repository
git clone <your-repo-url>
cd Ocean-Intelligence

# Start AI Backend
cd SIHAImodel2.5/SIH-main/Model2_5
./build.sh

# Start Web Frontend
cd ../../../web-frontend
npm install
npm run dev
```

### 💻 Local Development

#### AI Backend Setup
```bash
cd SIHAImodel2.5/SIH-main/Model2_5

# Install dependencies
pip install -r requirements.txt

# Configure environment
cp .env.template .env
# Edit .env with your API keys (optional)

# Run the AI system
python main.py

# Or run demo
python comprehensive_demo.py
```

#### Web Frontend Setup
```bash
cd web-frontend

# Install dependencies
npm install
# or with bun
bun install

# Start development server
npm run dev
# or with bun
bun dev
```

## 🔧 Configuration

### Environment Variables
Create `.env` files in respective directories:

#### AI Backend (SIHAImodel2.5/SIH-main/Model2_5/.env)
```env
# Twitter API (optional)
TWITTER_BEARER_TOKEN=your_twitter_bearer_token

# SMS Notifications (optional)
SMS_API_KEY=your_sms_api_key
SMS_API_SECRET=your_sms_secret
```

#### Web Frontend (web-frontend/.env)
```env
# Google Maps API
VITE_GOOGLE_MAPS_API_KEY=your_google_maps_api_key

# Supabase Configuration
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

## 📊 Data Sources

Our system integrates with multiple authoritative maritime data sources:

### 🏛️ Government Agencies
- **INCOIS** (Indian National Centre for Ocean Information Services)
- **IMD** (India Meteorological Department)
- **NDMA** (National Disaster Management Authority)
- **SACHET** (Society for Applied Microwave Electronics Engineering & Research)

### 🌍 Public Sources
- **Google News** - Maritime news and incident reports
- **YouTube** - Maritime safety videos and live streams
- **Twitter** - Real-time social media monitoring
- **News Portals** - Specialized maritime publication feeds

## 🛡️ System Features

### 🔍 Hazard Detection
- **Cyclone Tracking**: Real-time storm monitoring and prediction
- **Tsunami Alerts**: Early warning system integration
- **Ship Incidents**: Collision, grounding, and distress detection
- **Weather Conditions**: Severe weather pattern identification
- **Oil Spills**: Environmental hazard monitoring
- **Piracy Alerts**: Security threat detection

### 📱 Alert System
- **Multi-Channel Notifications**: SMS, email, web, and API alerts
- **Severity Classification**: Critical, high, medium, low priority levels
- **Geographic Targeting**: Location-based alert distribution
- **Escalation Management**: Automated escalation for critical threats

### 📈 Analytics & Reporting
- **Trend Analysis**: Historical pattern identification
- **Risk Assessment**: Predictive hazard modeling
- **Performance Metrics**: System efficiency monitoring
- **Custom Reports**: Tailored analysis for stakeholders

## 🎨 Technology Stack

### Backend (AI System)
- **Python 3.11** - Core programming language
- **asyncio** - Asynchronous processing
- **BeautifulSoup** - Web scraping
- **Transformers** - NLP and AI models
- **FastAPI/Flask** - API framework
- **Docker** - Containerization

### Frontend (Web Dashboard)
- **React 18** - Frontend framework
- **TypeScript** - Type-safe development
- **Vite** - Build tool and dev server
- **Tailwind CSS** - Styling framework
- **Shadcn/UI** - Component library
- **React Query** - Data fetching
- **React Router** - Navigation

### Integration & Deployment
- **Docker Compose** - Multi-container orchestration
- **GitHub Actions** - CI/CD pipeline
- **Supabase** - Backend as a Service
- **Google Maps API** - Mapping and geolocation

## 🎯 Use Cases

### 🚢 Maritime Operators
- **Fleet Management**: Monitor vessel safety across maritime routes
- **Route Planning**: Avoid hazardous areas and optimize navigation
- **Emergency Response**: Rapid incident detection and response coordination

### 🏛️ Government Agencies
- **National Security**: Monitor maritime borders and territorial waters
- **Disaster Management**: Early warning systems for coastal communities
- **Environmental Protection**: Track pollution and environmental threats

### 🏭 Commercial Applications
- **Shipping Companies**: Enhance cargo safety and reduce insurance costs
- **Offshore Industries**: Monitor oil rigs and offshore installations
- **Tourism Sector**: Ensure safety for maritime recreational activities

## 🚧 Future Enhancements

- **🛰️ Satellite Integration**: Real-time satellite imagery analysis
- **🤖 Advanced AI Models**: Enhanced prediction accuracy with deep learning
- **📱 Mobile Application**: Native iOS and Android apps
- **🌍 Global Coverage**: Expand beyond Indian Ocean to worldwide monitoring
- **🔗 IoT Integration**: Connect with marine IoT sensors and devices

## 🏆 SIH 2025 Highlights

This project was developed for the **Smart India Hackathon 2024** with the following achievements:
- ✅ **Multi-Source Integration**: Successfully connected 8+ maritime data sources
- ✅ **Real-Time Processing**: Achieved sub-second alert generation
- ✅ **Scalable Architecture**: Designed for nationwide deployment
- ✅ **User-Friendly Interface**: Intuitive web dashboard for operators
- ✅ **Production Ready**: Dockerized deployment with comprehensive documentation

## 🤝 Contributing

We welcome contributions to improve Ocean Intelligence! Please see our contributing guidelines and feel free to submit issues and pull requests.

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- **Smart India Hackathon 2024** organizers
- **INCOIS, IMD, NDMA** for providing maritime data access
- **Open Source Community** for the amazing tools and libraries
- **Our Team** for the dedication and hard work

---

**🌊 Ocean Intelligence - Making Maritime Operations Safer Through AI**

*Built with ❤️ for Smart India Hackathon 2025*