# Mamba Strike - Deployment Guide

## Overview

Mamba Strike is a full-stack 3D snake game that can be deployed across multiple platforms. This guide covers deployment strategies for web, desktop, and mobile platforms.

## Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Web Client    │    │  Multiplayer    │    │   Database      │
│   (React)       │◄──►│   Server        │◄──►│   (Optional)    │
│                 │    │   (Node.js)     │    │                 │
└─────────────────┘    └─────────────────┘    └─────────────────┘
         │                       │
         ▼                       ▼
┌─────────────────┐    ┌─────────────────┐
│   Electron      │    │   Capacitor     │
│   Desktop App   │    │   Mobile App    │
└─────────────────┘    └─────────────────┘
```

## Prerequisites

- Node.js 16+
- npm or yarn
- Git
- For desktop: Electron Builder
- For mobile: Capacitor CLI, Android Studio (Android), Xcode (iOS)

## Environment Setup

### 1. Clone and Install

```bash
git clone <repository-url>
cd mamba-strike
npm install
```

### 2. Environment Configuration

Create `.env` file:

```env
NODE_ENV=production
PORT=3001
# Optional: AI features
GEMINI_API_KEY=your_api_key_here
```

### 3. Build Assets

```bash
npm run build
```

## Deployment Options

### Option 1: Web Deployment (Recommended)

#### Using Vercel

1. **Connect Repository**
   ```bash
   npx vercel
   ```

2. **Configure Build Settings**
   - Build Command: `npm run build`
   - Output Directory: `dist`
   - Install Command: `npm install`

3. **Environment Variables**
   - Add `NODE_ENV=production`
   - Add `GEMINI_API_KEY` if using AI features

#### Using Netlify

1. **Connect Repository**
   - Import project from Git

2. **Build Settings**
   - Build command: `npm run build`
   - Publish directory: `dist`

3. **Environment Variables**
   - Add production environment variables

#### Using Docker

```dockerfile
FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --only=production

COPY . .
RUN npm run build

EXPOSE 3000
CMD ["npm", "start"]
```

### Option 2: Full-Stack Deployment

#### Using Railway

1. **Frontend Deployment**
   - Connect React app
   - Set build command: `npm run build`
   - Set start command: `npm start`

2. **Backend Deployment**
   - Create new service
   - Set build command: `npm install`
   - Set start command: `node server.js`
   - Add environment variables

#### Using Render

1. **Web Service**
   - Runtime: Node
   - Build Command: `npm install && npm run build`
   - Start Command: `npm start`

2. **Separate API Service**
   - Runtime: Node
   - Build Command: `npm install`
   - Start Command: `node server.js`

### Option 3: Self-Hosted

#### Server Setup

```bash
# Install Node.js
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# Clone and setup
git clone <repository-url>
cd mamba-strike
npm install
npm run build

# Start services
npm run start:prod  # Multiplayer server
npm start           # Web server
```

#### Using PM2

```bash
npm install -g pm2

# Start multiplayer server
pm2 start server.js --name "mamba-server"

# Start web server
pm2 start npm --name "mamba-web" -- start

# Save configuration
pm2 save
pm2 startup
```

#### Nginx Configuration

```nginx
server {
    listen 80;
    server_name your-domain.com;

    # Serve static files
    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }

    # WebSocket support for multiplayer
    location /socket.io/ {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
    }
}
```

## Desktop App Deployment

### Electron Builder

#### Build for All Platforms

```bash
# Install electron-builder globally
npm install -g electron-builder

# Build for current platform
npm run electron:build

# Build for specific platforms
npm run electron:build:win    # Windows
npm run electron:build:mac    # macOS
npm run electron:build:linux  # Linux
```

#### Code Signing (Production)

**Windows:**
```json
{
  "win": {
    "certificateFile": "path/to/cert.p12",
    "certificatePassword": "cert-password"
  }
}
```

**macOS:**
```json
{
  "mac": {
    "identity": "Developer ID Application: Your Name",
    "entitlements": "entitlements.plist"
  }
}
```

### Distribution

- **Windows**: MSI/EXE installers
- **macOS**: DMG/PKG files
- **Linux**: AppImage/DEB/RPM packages

## Mobile App Deployment

### Capacitor Setup

```bash
# Install Capacitor CLI
npm install -g @capacitor/cli

# Add platforms
npm run cap:add:android
npm run cap:add:ios

# Build and sync
npm run cap:build
```

### Android Deployment

#### Google Play Store

1. **Build APK/AAB**
   ```bash
   cd android
   ./gradlew assembleRelease  # APK
   ./gradlew bundleRelease    # AAB
   ```

2. **Signing Configuration**
   ```gradle
   android {
       signingConfigs {
           release {
               storeFile file('path/to/keystore.jks')
               storePassword 'store-password'
               keyAlias 'key-alias'
               keyPassword 'key-password'
           }
       }
   }
   ```

3. **Play Store Submission**
   - Create developer account
   - Upload signed bundle
   - Add screenshots and descriptions
   - Set pricing and distribution

### iOS Deployment

#### App Store Connect

1. **Build for iOS**
   ```bash
   npm run cap:run:ios
   ```

2. **Xcode Configuration**
   - Open `ios/App/App.xcworkspace`
   - Configure signing certificates
   - Set bundle identifier
   - Configure app icons and splash screens

3. **App Store Submission**
   - Create App Store Connect record
   - Upload build via Xcode
   - Fill metadata and screenshots
   - Submit for review

## Monitoring & Maintenance

### Health Checks

```javascript
// Add to server.js
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    players: players.size,
    games: games.size
  });
});
```

### Logging

```bash
# PM2 logs
pm2 logs

# Application logs
tail -f logs/app.log
```

### Updates

#### Auto-Updater (Electron)

```javascript
const { autoUpdater } = require('electron-updater');

autoUpdater.checkForUpdatesAndNotify();
```

#### Mobile Updates

- iOS: App Store updates
- Android: Play Store updates or in-app updates

## Performance Optimization

### Frontend
- Code splitting with dynamic imports
- Image optimization
- Bundle analysis: `npm run build -- --analyze`

### Backend
- Clustering for multi-core utilization
- Redis for session storage (if needed)
- Rate limiting and DDoS protection

### Database (Future)
- Connection pooling
- Query optimization
- Backup strategies

## Security Considerations

### HTTPS
- Always use HTTPS in production
- Configure SSL certificates
- Redirect HTTP to HTTPS

### Environment Variables
- Never commit secrets to git
- Use environment-specific configs
- Rotate API keys regularly

### CORS
```javascript
const corsOptions = {
  origin: process.env.NODE_ENV === 'production'
    ? ['https://yourdomain.com']
    : ['http://localhost:3000', 'http://localhost:3002'],
  credentials: true
};
```

## Troubleshooting

### Common Issues

**Build Failures**
```bash
rm -rf node_modules dist
npm install
npm run build
```

**Port Conflicts**
```bash
# Check what's using ports
lsof -i :3000
lsof -i :3001

# Kill process
kill -9 <PID>
```

**Memory Issues**
```bash
# Increase Node.js memory
export NODE_OPTIONS="--max-old-space-size=4096"
```

**WebSocket Issues**
- Check firewall settings
- Verify CORS configuration
- Test with different browsers

## Support

For deployment issues:
1. Check application logs
2. Verify environment variables
3. Test locally before deploying
4. Check platform-specific documentation

## Cost Optimization

### Hosting Costs
- Vercel/Netlify: ~$0-20/month
- Railway/Render: ~$5-15/month
- Self-hosted: Variable (server costs)

### Performance Monitoring
- Implement error tracking (Sentry)
- Monitor response times
- Set up alerts for downtime