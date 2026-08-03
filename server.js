const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const path = require('path');
const cors = require('cors');

const app = express();
const server = http.createServer(app);
// Origins allowed to connect (comma-separated env override for deployed clients)
const corsOrigins = (process.env.CORS_ORIGINS || "http://localhost:3000,http://localhost:3002")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

const io = socketIo(server, {
  cors: {
    origin: corsOrigins,
    methods: ["GET", "POST"],
    credentials: true
  },
  transports: ['websocket', 'polling']
});

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'dist')));

// Game state management
const games = new Map();
const players = new Map();

class GameRoom {
  constructor(id) {
    this.id = id;
    this.players = new Map();
    this.food = [];
    this.isActive = false;
    this.maxPlayers = 4;
    this.gameLoop = null;
  }

  addPlayer(player) {
    if (this.players.size < this.maxPlayers) {
      this.players.set(player.id, player);
      player.roomId = this.id;
      return true;
    }
    return false;
  }

  removePlayer(playerId) {
    const player = this.players.get(playerId);
    if (player) {
      this.players.delete(playerId);
      player.roomId = null;

      // Notify remaining clients about the departure and refresh room state
      io.to(this.id).emit('playerLeft', playerId);
      this.broadcastGameState();

      // If room is empty, clean it up
      if (this.players.size === 0) {
        this.destroy();
      }
    }
  }

  startGame() {
    this.isActive = true;
    this.generateFood();

    // Game loop
    this.gameLoop = setInterval(() => {
      this.updateGame();
      this.broadcastGameState();
    }, 1000 / 60); // 60 FPS
  }

  updateGame() {
    // The server acts as a relay: gameplay is client-authoritative (each client
    // simulates its own 3D run), and live scores/positions arrive via the
    // 'scoreUpdate' and 'updatePosition' events below. Nothing to simulate here.
  }

  toGameState() {
    return {
      gameId: this.id,
      players: Array.from(this.players.values()),
      food: this.food,
      isActive: this.isActive
    };
  }

  broadcastGameState() {
    io.to(this.id).emit('gameState', this.toGameState());
  }

  generateFood() {
    // Generate food positions
    this.food = [];
    for (let i = 0; i < 10; i++) {
      this.food.push({
        x: Math.random() * 20 - 10,
        y: Math.random() * 20 - 10,
        z: Math.random() * 20 - 10
      });
    }
  }

  destroy() {
    if (this.gameLoop) {
      clearInterval(this.gameLoop);
    }
    games.delete(this.id);
  }
}

// Socket.IO connection handling
io.on('connection', (socket) => {
  console.log(`Player connected: ${socket.id}`);

  socket.on('joinGame', (data) => {
    const { playerName } = data;

    // Create player object
    const player = {
      id: socket.id,
      name: playerName,
      position: { x: 0, y: 0, z: 0 },
      score: 0,
      color: getRandomColor(),
      roomId: null
    };

    players.set(socket.id, player);

    // Try to join existing game or create new one
    let joinedRoom = false;

    for (const [roomId, room] of games) {
      if (room.players.size < room.maxPlayers && !room.isActive) {
        if (room.addPlayer(player)) {
          socket.join(roomId);
          joinedRoom = true;

          // Let the rest of the room know someone joined
          socket.to(roomId).emit('playerJoined', player);

          // Start the game once at least two players are ready
          if (room.players.size >= 2) {
            room.startGame();
          }

          break;
        }
      }
    }

    // If no room found, create new one
    if (!joinedRoom) {
      const roomId = `game_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
      const room = new GameRoom(roomId);
      games.set(roomId, room);

      room.addPlayer(player);
      socket.join(roomId);
    }

    // Notify the joining player and refresh room state for everyone
    const joinedRoomObj = games.get(player.roomId);
    socket.emit('joinedGame', {
      playerId: socket.id,
      roomId: player.roomId,
      players: joinedRoomObj ? Array.from(joinedRoomObj.players.values()) : [],
      isActive: joinedRoomObj ? joinedRoomObj.isActive : false
    });
    if (joinedRoomObj) {
      joinedRoomObj.broadcastGameState();
    }
  });

  socket.on('updatePosition', (position) => {
    const player = players.get(socket.id);
    if (player && player.roomId) {
      player.position = position;
    }
  });

  socket.on('scoreUpdate', (score) => {
    const player = players.get(socket.id);
    if (player && player.roomId) {
      player.score = Math.max(0, Math.floor(Number(score) || 0));
    }
  });

  socket.on('chatMessage', (text) => {
    const player = players.get(socket.id);
    if (!player || !player.roomId) return;
    io.to(player.roomId).emit('chatMessage', {
      playerId: socket.id,
      name: player.name,
      text: String(text).slice(0, 200),
      ts: Date.now()
    });
  });

  socket.on('leaveGame', () => {
    const player = players.get(socket.id);
    if (player && player.roomId) {
      const room = games.get(player.roomId);
      if (room) {
        room.removePlayer(socket.id);
      }
    }
    players.delete(socket.id);
  });

  socket.on('disconnect', () => {
    console.log(`Player disconnected: ${socket.id}`);

    const player = players.get(socket.id);
    if (player && player.roomId) {
      const room = games.get(player.roomId);
      if (room) {
        room.removePlayer(socket.id);
      }
    }
    players.delete(socket.id);
  });
});

// Helper functions
function getRandomColor() {
  const colors = [
    '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4',
    '#FFEAA7', '#DDA0DD', '#98D8C8', '#F7DC6F'
  ];
  return colors[Math.floor(Math.random() * colors.length)];
}

// API routes
app.get('/api/players/online', (req, res) => {
  const onlinePlayers = Array.from(players.values()).map(player => ({
    id: player.id,
    name: player.name,
    score: player.score,
    color: player.color
  }));

  res.json({ players: onlinePlayers });
});

app.get('/api/games/active', (req, res) => {
  const activeGames = Array.from(games.values())
    .filter(game => game.isActive)
    .map(game => ({
      id: game.id,
      playerCount: game.players.size,
      maxPlayers: game.maxPlayers
    }));

  res.json({ games: activeGames });
});

// Serve React app for all other routes
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'dist', 'index.html'));
});

// Start server
const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`Mamba Strike server running on port ${PORT}`);
  console.log(`WebSocket server ready for multiplayer games`);
});

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('Shutting down server...');

  // Clean up all games
  for (const room of games.values()) {
    room.destroy();
  }

  server.close(() => {
    console.log('Server shut down gracefully');
    process.exit(0);
  });
});