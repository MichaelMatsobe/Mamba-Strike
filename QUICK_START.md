# Mamba Strike - Quick Start Guide

## 🚀 Get Started in 5 Minutes

Mamba Strike is a full-stack 3D snake game with multiplayer support. Follow this guide to get up and running quickly.

## Prerequisites

- **Node.js 16+** - [Download here](https://nodejs.org/)
- **Git** - [Download here](https://git-scm.com/)
- **Modern web browser** (Chrome, Firefox, Safari, Edge)

## Installation

### 1. Clone the Repository

```bash
git clone <your-repository-url>
cd mamba-strike
```

### 2. Install Dependencies

```bash
npm install
```

This will install all necessary dependencies including React, Three.js, Socket.IO, and build tools.

### 3. Quick Start Script (Recommended)

We've included a convenient script that sets everything up automatically:

```bash
# Make script executable (Linux/Mac)
chmod +x quickstart.sh

# Run the setup script
./quickstart.sh
```

This script will:
- ✅ Check your Node.js version
- 📦 Install dependencies
- 🔨 Build the project
- 🚀 Start the multiplayer server
- 🌐 Launch the development server

### 4. Manual Setup (Alternative)

If you prefer to set up manually:

```bash
# Install dependencies
npm install

# Copy environment file
cp .env.example .env

# Build the project
npm run build

# Start multiplayer server (in one terminal)
npm run start:prod

# Start development server (in another terminal)
npm run dev
```

## 🎮 Play the Game

### Web Browser

1. Open your browser to: **http://localhost:3000**
2. Click **"Play Single Player"** to start immediately
3. Use **WASD** or **Arrow Keys** to move
4. Press **Space** or **ESC** to pause

### Game Controls

| Action | Keys |
|--------|------|
| Move | WASD / Arrow Keys |
| Pause/Resume | Space / ESC |
| Camera Rotate | Mouse (3D view) |

### Multiplayer Mode

1. Click **"Arena"** from the main menu
2. Enter your player name
3. Wait for other players to join
4. Compete in real-time 3D battles!

## 🛠️ Development

### Project Structure

```
mamba-strike/
├── src/
│   ├── components/     # React components
│   ├── App.tsx         # Main application
│   ├── Game.tsx        # Single-player game
│   ├── MultiplayerGame.tsx  # Multiplayer game
│   └── store.ts        # Game state management
├── server.js           # Multiplayer server
├── electron.js         # Desktop app
├── capacitor.config.ts # Mobile app config
└── package.json        # Dependencies and scripts
```

### Available Scripts

```bash
# Development
npm run dev              # Start development server
npm run start:prod       # Start production server
npm run build            # Build for production

# Desktop Apps
npm run electron:dev     # Run desktop app in development
npm run electron:build   # Build desktop app for current platform
npm run electron:build:win   # Build for Windows
npm run electron:build:mac   # Build for macOS
npm run electron:build:linux # Build for Linux

# Mobile Apps
npm run cap:add:android  # Add Android platform
npm run cap:add:ios      # Add iOS platform
npm run cap:build        # Build and sync mobile apps
npm run cap:run:android  # Run on Android device/emulator
npm run cap:run:ios      # Run on iOS device/simulator

# Utilities
npm run lint             # Run TypeScript/ESLint checks
npm run clean            # Clean build artifacts
```

### Making Changes

1. **Edit source files** in the `src/` directory
2. **Changes hot-reload** automatically in development
3. **Run tests** with `npm run lint` before committing
4. **Build for production** with `npm run build`

## 🎯 Game Features

### Core Gameplay
- **3D Snake Movement** - Smooth 3D navigation with physics
- **AI Opponent** - Intelligent computer-controlled snake
- **Power-ups** - Speed boosts, slow motion, invincibility, 2x points
- **Dynamic Camera** - 3D camera that follows the action

### Multiplayer
- **Real-time Battles** - WebSocket-based multiplayer
- **Player Matching** - Automatic matchmaking system
- **Live Leaderboards** - See rankings during games
- **Chat System** - Communicate with other players

### User Interface
- **Material Design 3** - Modern, beautiful interface
- **Responsive Design** - Works on desktop, tablet, and mobile
- **Settings Panel** - Customize audio, controls, and graphics
- **Profile System** - Track your stats and achievements

## 🔧 Configuration

### Environment Variables

Create a `.env` file in the root directory:

```env
# Server Configuration
NODE_ENV=development
PORT=3001

# Optional: AI Features (requires Gemini API key)
GEMINI_API_KEY=your_api_key_here
```

### Game Settings

Customize game parameters in `src/store.ts`:

```typescript
// Adjust game speed, snake size, power-up frequency, etc.
export const gameConfig = {
  snakeSpeed: 5,
  snakeSize: 1,
  powerUpFrequency: 10,
  // ... more settings
};
```

## 🚀 Deployment

### Web Deployment

Deploy to Vercel, Netlify, or any static hosting:

```bash
npm run build
# Upload the 'dist' folder to your hosting provider
```

### Full-Stack Deployment

For multiplayer support, deploy both frontend and backend:

```bash
# Frontend (static hosting)
npm run build

# Backend (Node.js hosting like Railway, Render, or Heroku)
# Deploy server.js with start command: "node server.js"
```

### Desktop Apps

```bash
# Build for your platform
npm run electron:build

# Find installers in dist-electron/ folder
```

### Mobile Apps

```bash
# Setup platforms
npm run cap:add:android
npm run cap:add:ios

# Build and deploy
npm run cap:build
npm run cap:run:android  # or cap:run:ios
```

## 🐛 Troubleshooting

### Common Issues

**"Port already in use"**
```bash
# Find process using port 3000
lsof -i :3000
# Kill the process
kill -9 <PID>
```

**Build fails**
```bash
# Clear cache and reinstall
rm -rf node_modules dist
npm install
npm run build
```

**Multiplayer not connecting**
- Ensure server is running on port 3001
- Check firewall settings
- Verify WebSocket connection in browser dev tools

**Performance issues**
- Close other applications
- Update graphics drivers
- Try lower graphics settings in game

### Getting Help

- **Check the logs** - Server and client logs show detailed error information
- **Browser dev tools** - Check Network and Console tabs for issues
- **GitHub Issues** - Report bugs or request features

## 📚 Learn More

- **[Game Architecture](./MULTIPLAYER.md)** - Deep dive into multiplayer system
- **[Deployment Guide](./DEPLOYMENT.md)** - Production deployment options
- **[Development Checklist](./CHECKLIST.md)** - Feature status and roadmap

## 🎉 Enjoy!

You've successfully set up Mamba Strike! The game features cutting-edge 3D graphics, real-time multiplayer, and cross-platform support. Happy gaming! 🐍

---

*Built with React, Three.js, Socket.IO, and modern web technologies.*