import React from 'react';
import { useMultiplayerStore } from '../multiplayerStore';

interface JoinRequestsProps {
  onAccept: (playerId: string) => void;
  onReject: (playerId: string) => void;
}

export default function JoinRequests({ onAccept, onReject }: JoinRequestsProps) {
  const { pendingJoinRequests, showJoinRequests, setShowJoinRequests } = useMultiplayerStore();

  if (!showJoinRequests || pendingJoinRequests.length === 0) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="bg-white/95 backdrop-blur-lg rounded-3xl shadow-2xl max-w-md w-full mx-4 border border-outline-variant/20">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-outline-variant/15">
          <h2 className="font-headline text-2xl font-black text-on-surface">
            Join Requests
          </h2>
          <button
            onClick={() => setShowJoinRequests(false)}
            className="text-on-surface-variant hover:text-on-surface p-2 rounded-full hover:bg-surface-container-low transition-colors"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        {/* Content */}
        <div className="p-6 max-h-96 overflow-y-auto">
          <div className="space-y-4">
            {pendingJoinRequests.map((player) => (
              <div
                key={player.id}
                className="flex items-center justify-between p-4 bg-surface-container-low rounded-xl"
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
                      Wants to join
                    </div>
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => onReject(player.id)}
                    className="px-4 py-2 rounded-lg bg-error/10 text-error font-label text-sm uppercase tracking-wider font-bold hover:bg-error/20 transition-colors"
                  >
                    Reject
                  </button>
                  <button
                    onClick={() => onAccept(player.id)}
                    className="px-4 py-2 rounded-lg bg-primary text-on-primary font-label text-sm uppercase tracking-wider font-bold hover:bg-primary-container transition-colors"
                  >
                    Accept
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="flex gap-3 p-6 border-t border-outline-variant/15">
          <button
            onClick={() => setShowJoinRequests(false)}
            className="flex-1 py-3 rounded-xl bg-surface-container-high text-on-surface font-label text-sm uppercase tracking-wider font-bold hover:bg-surface-dim transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}