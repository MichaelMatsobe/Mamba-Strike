import React from 'react';
import { useMultiplayerStore } from '../multiplayerStore';

interface OnlinePlayersProps {
  onInvite: (playerId: string) => void;
}

export default function OnlinePlayers({ onInvite }: OnlinePlayersProps) {
  const { onlinePlayers } = useMultiplayerStore();

  return (
    <div className="bg-white/95 backdrop-blur-lg rounded-3xl shadow-2xl border border-outline-variant/20 overflow-hidden">
      <div className="p-6 border-b border-outline-variant/15">
        <h3 className="font-headline text-xl font-bold text-on-surface">
          Online Players ({onlinePlayers.length})
        </h3>
        <p className="font-body text-sm text-on-surface-variant mt-1">
          Available to invite to your game
        </p>
      </div>

      <div className="max-h-64 overflow-y-auto">
        {onlinePlayers.length === 0 ? (
          <div className="p-6 text-center">
            <span className="material-symbols-outlined text-4xl text-on-surface-variant/50 mb-2">
              group_off
            </span>
            <p className="font-body text-on-surface-variant">
              No players online
            </p>
          </div>
        ) : (
          <div className="divide-y divide-outline-variant/15">
            {onlinePlayers.map((player) => (
              <div
                key={player.id}
                className="p-4 flex items-center justify-between hover:bg-surface-container-low/50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div
                    className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-sm"
                    style={{ backgroundColor: player.color }}
                  >
                    {player.name.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <div className="font-body font-bold text-on-surface">
                      {player.name}
                    </div>
                    <div className="font-label text-xs text-on-surface-variant">
                      Score: {player.score.toLocaleString()}
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => onInvite(player.id)}
                  className="px-4 py-2 rounded-lg bg-primary text-on-primary font-label text-sm uppercase tracking-wider font-bold hover:bg-primary-container transition-colors"
                >
                  Invite
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}