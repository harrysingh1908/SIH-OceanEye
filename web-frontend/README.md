# 🌐 Ocean Intelligence - Web Dashboard

> Real-time maritime hazard monitoring dashboard built with React and modern web technologies.

## 🎯 Overview

The Ocean Intelligence Web Dashboard provides an intuitive, real-time interface for monitoring maritime hazards and marine safety intelligence. Built as part of the SIH 2024 project, this dashboard integrates with our AI backend to display live ocean data, alerts, and analytics.

## ✨ Features

### 🗺️ Interactive Ocean Map
- **Real-time Hazard Visualization**: Live display of marine threats and alerts
- **Geographic Data Overlay**: Weather patterns, currents, and maritime routes
- **Clickable Markers**: Detailed information for each detected hazard
- **Multi-layer Support**: Toggle between different data types and sources

### 📊 Live Dashboard
- **Real-time Data Feeds**: Continuous updates from maritime data sources
- **Alert Management**: Priority-based notification system
- **Analytics Overview**: Key metrics and trend visualization
- **Historical Data**: Past incident analysis and reporting

### 🔔 Alert System
- **Instant Notifications**: Browser and system alerts for critical events
- **Severity Classification**: Color-coded threat levels (Critical, High, Medium, Low)
- **Filter Options**: Customize alerts by type, location, and severity
- **Alert History**: Complete log of past notifications and responses

### 📱 Responsive Design
- **Mobile Optimized**: Full functionality on tablets and smartphones
- **Cross-browser Support**: Compatible with all modern browsers
- **Touch-friendly Interface**: Optimized for touch interactions
- **Progressive Web App**: Installable as a native app

## 🏗️ Technical Architecture

### Frontend Stack
- **React 18** - Modern component-based UI framework
- **TypeScript** - Type-safe development and better code quality
- **Vite** - Fast development server and build tool
- **Tailwind CSS** - Utility-first CSS framework for rapid styling

### UI Components
- **Shadcn/UI** - High-quality, accessible component library
- **Radix UI** - Unstyled, accessible components
- **Lucide React** - Beautiful, customizable icons
- **React Hook Form** - Performant form handling

### State Management & Data
- **React Query (TanStack Query)** - Server state management and caching
- **React Router** - Client-side routing and navigation
- **Context API** - Global application state management

### Maps & Visualization
- **Google Maps API** - Interactive mapping functionality
- **Chart.js / Recharts** - Data visualization and analytics charts
- **Leaflet** - Alternative mapping solution

### Backend Integration
- **Supabase** - Backend as a Service for authentication and database
- **RESTful APIs** - Integration with Ocean Eye AI backend
- **WebSocket** - Real-time data streaming for live updates

## 🚀 Quick Start

### Prerequisites
- **Node.js 18+** or **Bun** (latest)
- **Git** for version control

### Installation

```bash
# Clone the repository
git clone <your-repo-url>
cd Ocean-Intelligence/web-frontend

# Install dependencies
npm install
# or with bun
bun install
```

### Environment Setup

Create a `.env` file in the root directory:

```env
# Google Maps API
VITE_GOOGLE_MAPS_API_KEY=your_google_maps_api_key

# Supabase Configuration
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key

# Ocean Eye AI Backend API
VITE_API_BASE_URL=http://localhost:8000
```

### Development

```bash
# Start development server
npm run dev
# or with bun
bun run dev

# Open browser to http://localhost:5173
```

### Build for Production

```bash
# Create production build
npm run build
# or with bun
bun run build

# Preview production build locally
npm run preview
# or with bun
bun run preview
```

## 📁 Project Structure

```
web-frontend/
├── public/                    # Static assets
│   ├── favicon.ico           # Site favicon
│   ├── manifest.json         # PWA manifest
│   └── robots.txt            # SEO robots file
├── src/                      # Source code
│   ├── components/           # Reusable UI components
│   │   ├── ui/              # Base UI components (shadcn/ui)
│   │   ├── Navigation.tsx    # Main navigation
│   │   ├── Dashboard.tsx     # Main dashboard component
│   │   ├── LiveMap.tsx       # Interactive ocean map
│   │   └── ...              # Other components
│   ├── pages/               # Application pages
│   │   ├── Home.tsx         # Landing page
│   │   ├── Admin.tsx        # Admin dashboard
│   │   ├── OceanAnalysis.tsx # Ocean data analysis
│   │   └── NotFound.tsx     # 404 page
│   ├── hooks/               # Custom React hooks
│   │   ├── use-mobile.tsx   # Mobile detection hook
│   │   └── use-toast.ts     # Toast notification hook
│   ├── lib/                 # Utility libraries
│   │   ├── supabaseClient.ts # Supabase configuration
│   │   └── utils.ts         # General utilities
│   ├── utils/               # Helper utilities
│   ├── contexts/            # React context providers
│   ├── App.tsx             # Main application component
│   ├── main.tsx            # Application entry point
│   └── index.css           # Global styles
├── package.json            # Dependencies and scripts
├── vite.config.ts          # Vite configuration
├── tailwind.config.ts      # Tailwind CSS configuration
├── tsconfig.json          # TypeScript configuration
└── README.md              # This file
```

## 🎨 UI Components

### Core Components
- **Navigation** - Top navigation bar with user authentication
- **Dashboard** - Main dashboard with metrics and quick actions
- **LiveMap** - Interactive map showing real-time maritime data
- **AlertPanel** - Alert management and notification center
- **DataTable** - Sortable, filterable data display tables

### Utility Components
- **LoadingSpinner** - Consistent loading indicators
- **ErrorBoundary** - Error handling and user feedback
- **Toast** - Non-intrusive notification system
- **Modal** - Overlay dialogs for detailed information

## 🔌 API Integration

### Ocean Eye AI Backend
```typescript
// Example API integration
const fetchMaritimeData = async () => {
  const response = await fetch(`${VITE_API_BASE_URL}/api/maritime-data`);
  return response.json();
};
```

### Real-time Updates
- **WebSocket Connection** for live data streaming
- **Polling Strategy** for fallback data updates
- **Offline Support** with cached data display

## 🎯 Key Features Implementation

### Real-time Map Updates
```typescript
// Live map data integration
const MapComponent = () => {
  const { data: hazards } = useQuery('maritime-hazards', fetchHazards, {
    refetchInterval: 5000, // Update every 5 seconds
  });
  
  return <GoogleMap hazards={hazards} />;
};
```

### Alert Management
```typescript
// Alert notification system
const AlertSystem = () => {
  const { toast } = useToast();
  
  useEffect(() => {
    // Subscribe to real-time alerts
    const subscription = supabase
      .channel('alerts')
      .on('INSERT', (payload) => {
        toast({
          title: `${payload.new.severity} Alert`,
          description: payload.new.message,
        });
      })
      .subscribe();
      
    return () => subscription.unsubscribe();
  }, []);
};
```

## 🔒 Security & Performance

### Security Features
- **Environment Variable Protection** - Sensitive data in .env files
- **API Key Management** - Secure storage and rotation
- **Authentication** - Supabase Auth integration
- **CORS Protection** - Proper cross-origin resource sharing

### Performance Optimizations
- **Code Splitting** - Lazy loading for faster initial load
- **Image Optimization** - Compressed and responsive images
- **Caching Strategy** - React Query for efficient data caching
- **Bundle Optimization** - Tree shaking and minification

## 🧪 Testing

```bash
# Run unit tests
npm run test
# or with bun
bun run test

# Run e2e tests
npm run test:e2e
# or with bun
bun run test:e2e
```

## 🚀 Deployment

### Vercel (Recommended)
```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel --prod
```

### Netlify
```bash
# Build and deploy
npm run build
# Upload dist/ folder to Netlify
```

### Docker
```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build
EXPOSE 3000
CMD ["npm", "run", "preview"]
```

## 🐛 Troubleshooting

### Common Issues

1. **Google Maps not loading**
   - Check VITE_GOOGLE_MAPS_API_KEY in .env
   - Verify API key permissions in Google Cloud Console

2. **Supabase connection errors**
   - Verify VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY
   - Check network connectivity

3. **Build errors**
   - Clear node_modules and reinstall dependencies
   - Check TypeScript errors in the console

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/new-feature`
3. Commit changes: `git commit -am 'Add new feature'`
4. Push to branch: `git push origin feature/new-feature`
5. Submit a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

**🌐 Ocean Intelligence Web Dashboard - Real-time Maritime Safety Interface**

*Part of the SIH 2025 Ocean Intelligence Project*
- Edit files directly within the Codespace and commit and push your changes once you're done.

## What technologies are used for this project?

This project is built with:

- Vite
- TypeScript
- React
- shadcn-ui
- Tailwind CSS
