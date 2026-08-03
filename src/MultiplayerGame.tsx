import React, { useState, useEffect, useRef } from 'react';
import io from 'socket.io-client';
import Game from './Game';
import { resolveServerUrl } from './multiplayerClient';

interface MultiplayerGameProps {
  onQuit: () => void;
  soundEnabled: boolean;
  vfxEnabled: boolean;
  speedLevel: number;
  playerName: string;
}

interface Player {
  id: string;
  name: string;
  position: { x: number; y: number; z: number };
  score: number;
  color: string;
}

interface GameState {
  players: Player[];
  food: { x: number; y: number; z: number }[];
  gameId: string;
}

export default function MultiplayerGame({
  onQuit,
  soundEnabled,
  vfxEnabled,
  speedLevel,
  playerName
}: MultiplayerGameProps) {
  const [socket, setSocket] = useState<any>(null);
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Connect to multiplayer server
    const newSocket = io(resolveServerUrl(import.meta.env.VITE_SERVER_URL), {
      transports: ['websocket', 'polling']
    });

    newSocket.on('connect', () => {
      setConnected(true);
      setError(null);
      newSocket.emit('joinGame', { playerName });
    });

    newSocket.on('disconnect', () => {
      setConnected(false);
    });

    newSocket.on('gameState', (state: GameState) => {
      setGameState(state);
    });

    newSocket.on('error', (err: string) => {
      setError(err);
    });

    setSocket(newSocket);

    return () => {
      newSocket.disconnect();
    };
  }, [playerName]);

  if (!connected) {
    return (
      <div className="bg-background text-on-surface font-body overflow-hidden min-h-screen flex items-center justify-center">
        <div className="bg-white/95 backdrop-blur-lg rounded-3xl shadow-2xl p-8 max-w-md w-full mx-4 border border-outline-variant/20">
          <h2 className="font-headline text-4xl font-black text-on-surface mb-4">
            Connecting to Arena
          </h2>
          <div className="flex items-center justify-center mb-6">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
          <p className="font-body text-on-surface-variant text-center mb-6">
            Finding other players...
          </p>
          <button
            onClick={onQuit}
            className="w-full py-3 rounded-xl bg-surface-container-high text-on-surface font-label text-sm uppercase tracking-wider font-bold hover:bg-surface-dim transition-colors"
          >
            Back to Menu
          </button>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-background text-on-surface font-body overflow-hidden min-h-screen flex items-center justify-center">
        <div className="bg-white/95 backdrop-blur-lg rounded-3xl shadow-2xl p-8 max-w-md w-full mx-4 border border-outline-variant/20">
          <h2 className="font-headline text-4xl font-black text-error mb-4">
            Connection Error
          </h2>
          <p className="font-body text-on-surface-variant mb-6">
            {error}
          </p>
          <div className="flex gap-3">
            <button
              onClick={() => window.location.reload()}
              className="flex-1 py-3 rounded-xl bg-primary text-on-primary font-label text-sm uppercase tracking-wider font-bold hover:bg-primary-container transition-colors"
            >
              Retry
            </button>
            <button
              onClick={onQuit}
              className="flex-1 py-3 rounded-xl bg-surface-container-high text-on-surface font-label text-sm uppercase tracking-wider font-bold hover:bg-surface-dim transition-colors"
            >
              Back to Menu
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative">
      {/* Multiplayer HUD */}
      <div className="absolute top-4 left-4 z-10 bg-black/50 backdrop-blur-sm rounded-lg p-4 text-white">
        <div className="text-sm font-bold mb-2">Arena Status</div>
        <div className="text-xs">
          Players: {gameState?.players.length || 0}
        </div>
        <div className="text-xs">
          Game ID: {gameState?.gameId || 'Waiting...'}
        </div>
      </div>

      {/* Game Component */}
      <Game
        onQuit={onQuit}
        soundEnabled={soundEnabled}
        vfxEnabled={vfxEnabled}
        speedLevel={speedLevel}
        peakScore={0}
        setPeakScore={() => {}}
        multiplayerData={gameState}
        socket={socket}
      />
    </div>
  );
}