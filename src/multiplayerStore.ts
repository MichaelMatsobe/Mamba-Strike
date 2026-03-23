import { create } from 'zustand';

interface Player {
  id: string;
  name: string;
  position: { x: number; y: number; z: number };
  score: number;
  color: string;
  isOnline: boolean;
}

interface GameRoom {
  id: string;
  name: string;
  players: Player[];
  maxPlayers: number;
  isActive: boolean;
}

interface MultiplayerState {
  // Connection
  isConnected: boolean;
  currentRoom: GameRoom | null;
  playerId: string | null;

  // Players
  players: Player[];
  onlinePlayers: Player[];

  // UI
  showJoinRequests: boolean;
  pendingJoinRequests: Player[];

  // Actions
  setConnected: (connected: boolean) => void;
  setCurrentRoom: (room: GameRoom | null) => void;
  setPlayerId: (id: string | null) => void;
  setPlayers: (players: Player[]) => void;
  setOnlinePlayers: (players: Player[]) => void;
  addPlayer: (player: Player) => void;
  removePlayer: (playerId: string) => void;
  updatePlayer: (playerId: string, updates: Partial<Player>) => void;

  // Join requests
  setShowJoinRequests: (show: boolean) => void;
  addJoinRequest: (player: Player) => void;
  removeJoinRequest: (playerId: string) => void;
  clearJoinRequests: () => void;
}

export const useMultiplayerStore = create<MultiplayerState>((set, get) => ({
  // Initial state
  isConnected: false,
  currentRoom: null,
  playerId: null,
  players: [],
  onlinePlayers: [],
  showJoinRequests: false,
  pendingJoinRequests: [],

  // Connection actions
  setConnected: (connected) => set({ isConnected: connected }),
  setCurrentRoom: (room) => set({ currentRoom: room }),
  setPlayerId: (id) => set({ playerId: id }),

  // Player actions
  setPlayers: (players) => set({ players }),
  setOnlinePlayers: (players) => set({ onlinePlayers: players }),

  addPlayer: (player) => set((state) => ({
    players: [...state.players, player]
  })),

  removePlayer: (playerId) => set((state) => ({
    players: state.players.filter(p => p.id !== playerId),
    onlinePlayers: state.onlinePlayers.filter(p => p.id !== playerId)
  })),

  updatePlayer: (playerId, updates) => set((state) => ({
    players: state.players.map(p =>
      p.id === playerId ? { ...p, ...updates } : p
    ),
    onlinePlayers: state.onlinePlayers.map(p =>
      p.id === playerId ? { ...p, ...updates } : p
    )
  })),

  // Join request actions
  setShowJoinRequests: (show) => set({ showJoinRequests: show }),

  addJoinRequest: (player) => set((state) => ({
    pendingJoinRequests: [...state.pendingJoinRequests, player],
    showJoinRequests: true
  })),

  removeJoinRequest: (playerId) => set((state) => ({
    pendingJoinRequests: state.pendingJoinRequests.filter(p => p.id !== playerId)
  })),

  clearJoinRequests: () => set({
    pendingJoinRequests: [],
    showJoinRequests: false
  })
}));