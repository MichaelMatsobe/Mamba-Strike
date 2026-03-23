# Mamba Strike - Multiplayer System

## Overview

Mamba Strike features a real-time multiplayer system built with WebSocket technology, allowing players to compete against each other in 3D snake battles.

## Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Game Client   │◄──►│  WebSocket     │    │   Game Rooms    │
│   (React)       │    │   Server       │    │   Manager       │
│                 │    │   (Socket.IO)  │    │                 │
└─────────────────┘    └─────────────────┘    └─────────────────┘
         │                       │                       │
         ▼                       ▼                       ▼
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Player       │    │   Room State    │    │   Matchmaking   │
│   Management   │    │   Sync          │    │   System        │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

## Core Components

### 1. Multiplayer Client (`src/multiplayerClient.ts`)

The client handles WebSocket connections and provides a clean API for game interactions.

```typescript
import multiplayerClient from './multiplayerClient';

// Connect to server
multiplayerClient.connect();

// Join a game
multiplayerClient.joinGame('PlayerName');

// Listen for events
multiplayerClient.onGameState((state) => {
  // Handle game state updates
});

multiplayerClient.onPlayerJoined((player) => {
  // Handle new players
});
```

### 2. Multiplayer Store (`src/multiplayerStore.ts`)

Zustand store managing multiplayer state and UI.

```typescript
import { useMultiplayerStore } from './multiplayerStore';

const { players, onlinePlayers, showJoinRequests } = useMultiplayerStore();
```

### 3. Game Server (`server.js`)

Node.js server handling WebSocket connections and game logic.

## Game Flow

### 1. Connection

```
Client                  Server
  │                       │
  │─── connect() ────────►│
  │                       │
  │◄── connected ─────────│
  │                       │
```

### 2. Joining Game

```
Client                  Server
  │                       │
  │─── joinGame(name) ───►│
  │                       │
  │◄── joinedGame(id) ────│
  │                       │
  │◄── gameState ─────────│
  │                       │
```

### 3. Gameplay

```
Client                  Server
  │                       │
  │─── updatePosition ───►│
  │                       │
  │◄── gameState ─────────│
  │◄── gameState ─────────│
  │                       │
```

## Room Management

### Room States

- **Waiting**: Room created, waiting for players
- **Starting**: Minimum players joined, countdown begins
- **Active**: Game in progress
- **Finished**: Game ended, showing results

### Player Limits

- Minimum players: 2
- Maximum players: 4 (configurable)
- Room timeout: 5 minutes (inactive rooms are cleaned up)

### Room Lifecycle

```javascript
class GameRoom {
  constructor(id) {
    this.id = id;
    this.players = new Map();
    this.state = 'waiting';
    this.maxPlayers = 4;
  }

  addPlayer(player) {
    if (this.players.size < this.maxPlayers) {
      this.players.set(player.id, player);
      this.checkStartCondition();
      return true;
    }
    return false;
  }

  checkStartCondition() {
    if (this.players.size >= 2 && this.state === 'waiting') {
      this.startCountdown();
    }
  }

  startGame() {
    this.state = 'active';
    this.broadcastGameStart();
    this.startGameLoop();
  }
}
```

## Matchmaking System

### Simple Matchmaking

1. **Player Queue**: Players waiting for a game
2. **Room Assignment**: Fill existing rooms first
3. **Room Creation**: Create new room if none available

```javascript
function findOrCreateRoom(player) {
  // Try to join existing room
  for (const room of activeRooms.values()) {
    if (room.canJoin(player)) {
      room.addPlayer(player);
      return room;
    }
  }

  // Create new room
  const room = new GameRoom(generateRoomId());
  room.addPlayer(player);
  activeRooms.set(room.id, room);
  return room;
}
```

### Advanced Features (Future)

- **Skill-based Matching**: Match players with similar skill levels
- **Region-based**: Connect players in same geographic region
- **Custom Rules**: Allow players to set game rules before matchmaking

## Real-time Synchronization

### State Synchronization

Game state is synchronized 60 times per second using delta compression.

```javascript
// Client sends minimal updates
socket.emit('updatePosition', {
  x: position.x,
  y: position.y,
  z: position.z
});

// Server broadcasts full state
io.to(roomId).emit('gameState', {
  players: room.getPlayers(),
  food: room.getFood(),
  timestamp: Date.now()
});
```

### Latency Compensation

- **Client-side Prediction**: Predict movement locally
- **Server Reconciliation**: Correct predictions with server truth
- **Interpolation**: Smooth position updates between ticks

## Networking

### WebSocket Transport

Using Socket.IO for reliable WebSocket connections with automatic fallbacks.

```javascript
const io = socketIo(server, {
  cors: {
    origin: ["http://localhost:3000"],
    methods: ["GET", "POST"]
  },
  transports: ['websocket', 'polling']
});
```

### Connection Handling

```javascript
io.on('connection', (socket) => {
  console.log(`Player connected: ${socket.id}`);

  socket.on('disconnect', () => {
    console.log(`Player disconnected: ${socket.id}`);
    handlePlayerDisconnect(socket.id);
  });
});
```

### Error Handling

- **Connection Loss**: Automatic reconnection with exponential backoff
- **Server Restart**: Graceful reconnection and state recovery
- **Network Issues**: Offline queue for actions

## Security

### Authentication

```javascript
// Future: JWT-based authentication
socket.use((socket, next) => {
  const token = socket.handshake.auth.token;
  if (verifyToken(token)) {
    next();
  } else {
    next(new Error('Authentication failed'));
  }
});
```

### Rate Limiting

```javascript
const rateLimit = require('express-rate-limit');

app.use('/api/', rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100 // limit each IP to 100 requests per windowMs
}));
```

### Input Validation

```javascript
socket.on('updatePosition', (position) => {
  // Validate position data
  if (isValidPosition(position)) {
    updatePlayerPosition(socket.id, position);
  } else {
    socket.emit('error', 'Invalid position data');
  }
});
```

## Performance Optimization

### Bandwidth Optimization

- **Delta Encoding**: Only send changed data
- **Compression**: Enable WebSocket compression
- **Batching**: Group small updates

### Server Scaling

```javascript
// Cluster support for multi-core servers
const cluster = require('cluster');
const numCPUs = require('os').cpus().length;

if (cluster.isMaster) {
  for (let i = 0; i < numCPUs; i++) {
    cluster.fork();
  }
} else {
  // Worker process
  startServer();
}
```

### Memory Management

- **Object Pooling**: Reuse game objects
- **Cleanup**: Remove inactive rooms and players
- **Monitoring**: Track memory usage and leaks

## UI Components

### JoinRequests Component

Handles incoming join requests from other players.

```tsx
<JoinRequests
  onAccept={(playerId) => acceptJoinRequest(playerId)}
  onReject={(playerId) => rejectJoinRequest(playerId)}
/>
```

### OnlinePlayers Component

Shows list of available players to invite.

```tsx
<OnlinePlayers
  onInvite={(playerId) => sendInvite(playerId)}
/>
```

## API Endpoints

### GET /api/players/online

Returns list of online players.

```json
{
  "players": [
    {
      "id": "socket123",
      "name": "Player1",
      "score": 1500,
      "color": "#FF6B6B"
    }
  ]
}
```

### GET /api/games/active

Returns list of active games.

```json
{
  "games": [
    {
      "id": "game_123",
      "playerCount": 3,
      "maxPlayers": 4
    }
  ]
}
```

## Testing

### Unit Tests

```bash
npm test
```

### Integration Tests

```bash
# Start test server
npm run test:server

# Run integration tests
npm run test:integration
```

### Load Testing

```bash
# Install artillery
npm install -g artillery

# Run load test
artillery quick --count 50 --num 10 ws://localhost:3001
```

## Monitoring

### Server Metrics

- Active connections
- Room count
- Memory usage
- Response times

### Client Metrics

- Connection latency
- Packet loss
- Frame rate
- Disconnect rate

## Future Enhancements

### Advanced Features

- **Voice Chat**: WebRTC-based voice communication
- **Spectating**: Watch ongoing games
- **Tournaments**: Organized competitions
- **Custom Maps**: User-created game environments

### Technical Improvements

- **Global Server Network**: Distributed servers for low latency
- **Match Replay**: Record and replay games
- **Anti-cheat**: Server-side validation
- **Mobile Optimization**: Touch controls and battery optimization

## Troubleshooting

### Common Issues

**Connection Problems**
```javascript
// Check WebSocket connection
socket.on('connect_error', (error) => {
  console.error('Connection failed:', error);
});
```

**Lag Issues**
- Check network latency
- Verify server performance
- Monitor client frame rate

**Synchronization Issues**
- Check timestamp differences
- Verify delta encoding
- Test with different network conditions

## Contributing

When adding multiplayer features:

1. Update client and server code together
2. Add appropriate error handling
3. Test with multiple clients
4. Update documentation
5. Consider backward compatibility