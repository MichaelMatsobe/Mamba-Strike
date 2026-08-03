import React, { useCallback, useEffect, useRef, useState } from 'react';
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

interface ChatMessage {
  playerId: string;
  name: string;
  text: string;
  ts: number;
}

type Phase = 'connecting' | 'lobby' | 'playing';

const SERVER_URL = resolveServerUrl(import.meta.env.VITE_SERVER_URL);

function ChatPanel({
  socket,
  messages,
  disabled
}: {
  socket: any;
  messages: ChatMessage[];
  disabled?: boolean;
}) {
  const [input, setInput] = useState('');
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages]);

  const send = (e: React.FormEvent) => {
    e.preventDefault();
    const text = input.trim();
    if (!text || !socket || disabled) return;
    socket.emit('chatMessage', text);
    setInput('');
  };

  return (
    <div className="flex flex-col h-52 min-h-0">
      <div
        ref={listRef}
        className="flex-1 overflow-y-auto p-3 flex flex-col gap-1.5 min-h-0"
      >
        {messages.length === 0 ? (
          <p className="font-body text-xs text-on-surface-variant/70 italic text-center my-auto">
            No messages yet. Say hi!
          </p>
        ) : (
          messages.map((m, i) => (
            <div key={i} className="font-body text-sm leading-snug">
              <span className="font-bold text-primary">{m.name}: </span>
              <span className="text-on-surface-variant">{m.text}</span>
            </div>
          ))
        )}
      </div>
      <form
        onSubmit={send}
        className="flex gap-2 p-2 border-t border-outline-variant/15 bg-surface-bright/60"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={disabled ? 'Not connected…' : 'Type a message…'}
          disabled={disabled}
          maxLength={200}
          className="flex-1 px-3 py-2 rounded-lg bg-surface-container text-on-surface placeholder:text-on-surface-variant/60 text-sm outline-none focus:ring-2 focus:ring-primary/50 border border-outline-variant/20"
        />
        <button
          type="submit"
          disabled={disabled || !input.trim()}
          className="px-4 py-2 rounded-lg bg-primary text-on-primary font-label text-xs uppercase tracking-wider font-bold hover:bg-primary-container transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
        >
          Send
        </button>
      </form>
    </div>
  );
}

export default function MultiplayerGame({
  onQuit,
  soundEnabled,
  vfxEnabled,
  speedLevel,
  playerName
}: MultiplayerGameProps) {
  const [phase, setPhase] = useState<Phase>('connecting');
  const [socket, setSocket] = useState<any>(null);
  const [roomId, setRoomId] = useState<string | null>(null);
  const [players, setPlayers] = useState<Player[]>([]);
  const [chat, setChat] = useState<ChatMessage[]>([]);
  const [error, setError] = useState<string | null>(null);
  const lastScoresRef = useRef('');

  useEffect(() => {
    let cancelled = false;

    const s = io(SERVER_URL, {
      transports: ['websocket', 'polling'],
      timeout: 5000
    });

    s.on('connect', () => {
      if (cancelled) return;
      setError(null);
      setChat([]);
      s.emit('joinGame', { playerName });
    });

    s.on('joinedGame', (data) => {
      if (cancelled) return;
      setRoomId(data.roomId ?? null);
      setPlayers(data.players ?? []);
      setPhase(data.isActive ? 'playing' : 'lobby');
    });

    s.on('gameState', (state) => {
      if (cancelled) return;
      const list: Player[] = state.players ?? [];
      // Only re-render when the scoreboard actually changed (server broadcasts at 60fps).
      const serialized = JSON.stringify(list.map((p) => [p.id, p.score]));
      if (serialized !== lastScoresRef.current) {
        lastScoresRef.current = serialized;
        setPlayers(list);
      }
      if (state.isActive) setPhase('playing');
    });

    s.on('playerJoined', (p: Player) => {
      setPlayers((prev) => (prev.some((x) => x.id === p.id) ? prev : [...prev, p]));
    });

    s.on('playerLeft', (id: string) => {
      setPlayers((prev) => prev.filter((p) => p.id !== id));
    });

    s.on('chatMessage', (m: ChatMessage) => {
      setChat((prev) => [...prev.slice(-49), m]);
    });

    s.on('connect_error', () => {
      if (!cancelled) {
        setError(
          'Could not reach the game server. Is the multiplayer backend running? ' +
            '(npm run start)'
        );
      }
    });

    s.on('disconnect', () => {
      if (!cancelled) setError('Connection to the server was lost.');
    });

    setSocket(s);
    return () => {
      cancelled = true;
      s.disconnect();
    };
  }, [playerName]);

  const handleQuit = useCallback(() => {
    socket?.emit('leaveGame');
    onQuit();
  }, [socket, onQuit]);

  // Error screen — shown for connection failures at any phase.
  if (error) {
    return (
      <div className="bg-background text-on-surface font-body overflow-hidden min-h-screen flex items-center justify-center">
        <div className="bg-white/95 backdrop-blur-lg rounded-3xl shadow-2xl p-8 max-w-md w-full mx-4 border border-outline-variant/20">
          <span className="font-label text-sm uppercase tracking-[0.2em] font-bold text-error mb-2 inline-block">
            Connection Error
          </span>
          <h2 className="font-headline text-4xl font-black text-on-surface mb-4">
            Arena Unreachable
          </h2>
          <p className="font-body text-on-surface-variant mb-6 leading-relaxed">
            {error}
          </p>
          <div className="flex gap-3">
            <button
              onClick={() => window.location.reload()}
              className="flex-1 py-3 rounded-xl bg-primary text-on-primary font-label text-sm uppercase tracking-wider font-bold hover:bg-primary-container transition-colors cursor-pointer"
            >
              Retry
            </button>
            <button
              onClick={handleQuit}
              className="flex-1 py-3 rounded-xl bg-surface-container-high text-on-surface font-label text-sm uppercase tracking-wider font-bold hover:bg-surface-dim transition-colors cursor-pointer"
            >
              Back to Menu
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Connecting screen.
  if (phase === 'connecting') {
    return (
      <div className="bg-background text-on-surface font-body overflow-hidden min-h-screen flex items-center justify-center">
        <div className="bg-white/95 backdrop-blur-lg rounded-3xl shadow-2xl p-8 max-w-md w-full mx-4 border border-outline-variant/20 text-center">
          <h2 className="font-headline text-4xl font-black text-on-surface mb-6">
            Connecting to Arena
          </h2>
          <div className="flex items-center justify-center mb-6">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
          <p className="font-body text-on-surface-variant text-center mb-6">
            Connecting to {SERVER_URL}…
          </p>
          <button
            onClick={handleQuit}
            className="w-full py-3 rounded-xl bg-surface-container-high text-on-surface font-label text-sm uppercase tracking-wider font-bold hover:bg-surface-dim transition-colors cursor-pointer"
          >
            Back to Menu
          </button>
        </div>
      </div>
    );
  }

  // Lobby screen — shows room, player list, and chat while waiting.
  if (phase === 'lobby') {
    return (
      <div className="bg-background text-on-surface font-body min-h-screen flex items-center justify-center p-4">
        <div className="bg-white/95 backdrop-blur-lg rounded-3xl shadow-2xl border border-outline-variant/20 w-full max-w-lg overflow-hidden flex flex-col">
          <div className="p-6 border-b border-outline-variant/15 bg-surface-bright">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="font-label text-[10px] uppercase tracking-widest text-primary font-bold">
                  Arena Lobby
                </span>
                <h2 className="font-headline text-3xl font-black text-on-surface mt-1">
                  Waiting Room
                </h2>
              </div>
              <span className="px-3 py-1.5 rounded-full bg-tertiary-container/60 border border-tertiary/30 font-label text-[10px] uppercase tracking-widest font-bold text-tertiary shrink-0">
                Room {roomId ?? '…'}
              </span>
            </div>
            <p className="font-body text-sm text-on-surface-variant mt-3 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse inline-block shrink-0"></span>
              Waiting for opponents — the match starts automatically when a second
              player joins (2–4 players).
            </p>
          </div>

          <div className="p-6">
            <h3 className="font-label text-xs uppercase tracking-widest text-on-surface-variant font-bold mb-3">
              Players in Room ({players.length})
            </h3>
            <div className="flex flex-col gap-2">
              {players.length === 0 && (
                <p className="font-body text-sm text-on-surface-variant/70 italic">
                  Joining…
                </p>
              )}
              {players.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center gap-3 p-3 rounded-xl bg-surface-container-low border border-outline-variant/15"
                >
                  <span
                    className="w-9 h-9 rounded-full flex items-center justify-center font-bold text-white text-sm shrink-0"
                    style={{ backgroundColor: p.color || '#64748b' }}
                  >
                    {(p.name || '?').charAt(0).toUpperCase()}
                  </span>
                  <span className="font-body font-medium text-on-surface">
                    {p.name}
                  </span>
                  {p.id === socket?.id && (
                    <span className="font-label text-[10px] uppercase tracking-widest text-primary font-bold">
                      You
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>

          <ChatPanel socket={socket} messages={chat} />

          <div className="p-4 border-t border-outline-variant/15">
            <button
              onClick={handleQuit}
              className="w-full py-3 rounded-xl bg-surface-container-high text-on-surface font-label text-sm uppercase tracking-wider font-bold hover:bg-surface-dim transition-colors cursor-pointer"
            >
              Leave Lobby
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Playing — the 3D game plus a live scoreboard and arena chat.
  return (
    <div className="relative">
      <Game
        onQuit={handleQuit}
        soundEnabled={soundEnabled}
        vfxEnabled={vfxEnabled}
        speedLevel={speedLevel}
        peakScore={0}
        setPeakScore={() => {}}
        multiplayerData={{ players, gameId: roomId ?? '', food: [] }}
        socket={socket}
      />

      {/* Arena chat drawer (left side so it never covers the mobile D-pad) */}
      <div className="absolute bottom-4 left-4 z-30 w-80 max-w-[calc(100vw-2rem)] flex flex-col">
        <div className="bg-white/90 backdrop-blur-md rounded-2xl border border-outline-variant/20 shadow-xl overflow-hidden flex flex-col">
          <div className="px-4 py-2.5 border-b border-outline-variant/15 flex items-center justify-between">
            <span className="font-label text-[10px] uppercase tracking-widest text-primary font-bold">
              Arena Chat
            </span>
            <span className="font-body text-xs text-on-surface-variant">
              {players.length} players
            </span>
          </div>
          <ChatPanel socket={socket} messages={chat} />
        </div>
      </div>
    </div>
  );
}
