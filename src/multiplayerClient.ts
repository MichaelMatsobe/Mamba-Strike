import io from 'socket.io-client';

/**
 * Resolve the multiplayer server URL from an optional env value.
 * Falls back to the local dev server (http://localhost:3001) when unset.
 */
export function resolveServerUrl(envUrl?: string): string {
  const url = (envUrl ?? '').trim().replace(/\/+$/, '');
  return url || 'http://localhost:3001';
}

class MultiplayerClient {
  private socket: any = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;

  connect(serverUrl?: string) {
    if (this.socket?.connected) {
      return this.socket;
    }

    const url = serverUrl ?? resolveServerUrl(import.meta.env.VITE_SERVER_URL);
    this.socket = io(url, {
      transports: ['websocket', 'polling'],
      timeout: 5000,
      forceNew: true
    });

    this.socket.on('connect', () => {
      console.log('Connected to multiplayer server');
      this.reconnectAttempts = 0;
    });

    this.socket.on('disconnect', (reason) => {
      console.log('Disconnected from multiplayer server:', reason);
      this.handleReconnect();
    });

    this.socket.on('connect_error', (error) => {
      console.error('Connection error:', error);
      this.handleReconnect();
    });

    return this.socket;
  }

  private handleReconnect() {
    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      this.reconnectAttempts++;
      setTimeout(() => {
        console.log(`Reconnecting... Attempt ${this.reconnectAttempts}`);
        this.socket?.connect();
      }, 1000 * this.reconnectAttempts);
    }
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }

  getSocket() {
    return this.socket;
  }

  isConnected() {
    return this.socket?.connected || false;
  }

  // Game events
  joinGame(playerName: string) {
    this.socket?.emit('joinGame', { playerName });
  }

  leaveGame() {
    this.socket?.emit('leaveGame');
  }

  updatePosition(position: { x: number; y: number; z: number }) {
    this.socket?.emit('updatePosition', position);
  }

  sendMessage(message: string) {
    this.socket?.emit('chatMessage', message);
  }

  // Event listeners
  onGameState(callback: (gameState: any) => void) {
    this.socket?.on('gameState', callback);
  }

  onPlayerJoined(callback: (player: any) => void) {
    this.socket?.on('playerJoined', callback);
  }

  onPlayerLeft(callback: (playerId: string) => void) {
    this.socket?.on('playerLeft', callback);
  }

  onChatMessage(callback: (message: any) => void) {
    this.socket?.on('chatMessage', callback);
  }

  onError(callback: (error: string) => void) {
    this.socket?.on('error', callback);
  }
}

export default new MultiplayerClient();