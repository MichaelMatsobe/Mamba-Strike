/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useRef, useState, lazy, Suspense } from 'react';

// The 3D game (three.js) is heavy — load it only when the player starts a run.
const Game = lazy(() => import('./Game'));

// Multiplayer bundles the same 3D scene, so lazy-load it too.
const MultiplayerGame = lazy(() => import('./MultiplayerGame'));

function useUISounds(enabled: boolean) {
  const audioCtxRef = useRef<AudioContext | null>(null);

  const initCtx = () => {
    if (!audioCtxRef.current) {
      const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
      audioCtxRef.current = new AudioContext();
    }
    if (audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume();
    }
    return audioCtxRef.current;
  };

  const playHover = useCallback(() => {
    if (!enabled) return;
    try {
      const ctx = initCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      const now = ctx.currentTime;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(800, now);
      osc.frequency.exponentialRampToValueAtTime(1200, now + 0.05);
      gain.gain.setValueAtTime(0.015, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
      
      osc.start(now);
      osc.stop(now + 0.05);
    } catch (e) {
      // Ignore audio errors (e.g., before user interaction)
    }
  }, [enabled]);

  const playClick = useCallback(() => {
    if (!enabled) return;
    try {
      const ctx = initCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      const now = ctx.currentTime;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(400, now);
      osc.frequency.exponentialRampToValueAtTime(100, now + 0.1);
      gain.gain.setValueAtTime(0.05, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      
      osc.start(now);
      osc.stop(now + 0.1);
    } catch (e) {}
  }, [enabled]);

  const playStart = useCallback(() => {
    if (!enabled) return;
    try {
      const ctx = initCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      const now = ctx.currentTime;
      osc.type = 'square';
      osc.frequency.setValueAtTime(200, now);
      osc.frequency.exponentialRampToValueAtTime(800, now + 0.4);
      gain.gain.setValueAtTime(0.05, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
      
      osc.start(now);
      osc.stop(now + 0.4);
    } catch (e) {}
  }, [enabled]);

  return { playHover, playClick, playStart };
}

export default function App() {
  const [gameState, setGameState] = useState<'menu' | 'playing' | 'multiplayer'>('menu');
  const [showMultiplayerModal, setShowMultiplayerModal] = useState(false);
  const [playerName, setPlayerName] = useState(() => localStorage.getItem('mamba_player_name') || '');
  const [peakScore, setPeakScore] = useState(28490);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [sensitivity, setSensitivity] = useState(5);
  const [vfxEnabled, setVfxEnabled] = useState(true);

  const { playHover, playClick, playStart } = useUISounds(soundEnabled);

  if (gameState === 'playing') {
    return (
      <Suspense
        fallback={
          <div className="min-h-screen flex items-center justify-center bg-background font-body text-on-surface-variant">
            Entering the arena…
          </div>
        }
      >
        <Game 
          onQuit={() => setGameState('menu')} 
          soundEnabled={soundEnabled} 
          vfxEnabled={vfxEnabled} 
          speedLevel={sensitivity}
          peakScore={peakScore}
          setPeakScore={setPeakScore}
        />
      </Suspense>
    );
  }

  if (gameState === 'multiplayer') {
    return (
      <Suspense
        fallback={
          <div className="min-h-screen flex items-center justify-center bg-background font-body text-on-surface-variant">
            Joining the arena…
          </div>
        }
      >
        <MultiplayerGame
          onQuit={() => setGameState('menu')}
          soundEnabled={soundEnabled}
          vfxEnabled={vfxEnabled}
          speedLevel={sensitivity}
          playerName={playerName}
        />
      </Suspense>
    );
  }

  return (
    <div className="bg-background text-on-surface font-body overflow-hidden min-h-screen">
      {/* TopAppBar Shell */}
      <header className="fixed top-0 left-0 w-full z-50 flex justify-between items-center px-6 py-4 h-16 bg-white/80 backdrop-blur-md">
        <div className="flex items-center gap-4">
          <button 
            onMouseEnter={playHover}
            onClick={playClick}
            className="text-blue-700 hover:bg-slate-100/50 p-2 rounded-full transition-colors active:scale-95 cursor-pointer"
          >
            <span className="material-symbols-outlined">menu</span>
          </button>
          <h1 className="font-headline italic font-black text-2xl text-blue-800 tracking-tight leading-snug">
            IZINYOKA
          </h1>
        </div>
        
        <nav className="hidden md:flex gap-8 items-center">
          <a onMouseEnter={playHover} onClick={() => { playClick(); setShowMultiplayerModal(true); }} className="text-blue-700 font-bold border-b-2 border-blue-700 py-1 transition-all cursor-pointer" href="#">Lobby</a>
          <a onMouseEnter={playHover} onClick={playClick} className="text-slate-500 font-medium hover:text-blue-600 transition-colors" href="#">Arena</a>
          <a onMouseEnter={playHover} onClick={playClick} className="text-slate-500 font-medium hover:text-blue-600 transition-colors" href="#">Archive</a>
        </nav>

        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-surface-container-low overflow-hidden border-2 border-primary/10">
            <img 
              alt="Profile" 
              className="w-full h-full object-cover" 
              src="https://lh3.googleusercontent.com/aida-public/AB6AXuBOYQad8zkB3ZRgJqA1pHI6y6EF3PfghqUCFARQBRgJMSblIrJtZHfwYeSqtYHbyHbLQLjS_UjlpdWkxD2n0D3K1zZa00Ezt8-D7zl_5Vora_TrSWywJcEwmNjW5_ubwQYJPjuUT9Oa6PjxVT82jC_efJXHr8skOCQZfrhxvYuVg_KmpWtrOolqCU-aZSqi5lpQnuRQvTRxzHJ7qmbg1LVaqJY3RHaHoHkrsmoF5tDtIMcMukxUCe70DtI9Ab0fYFnN0pYt7kHqwAYQ"
            />
          </div>
        </div>
      </header>

      {/* Main Content Canvas */}
      <main className="relative min-h-screen flex flex-col items-center justify-center snake-pattern-bg px-6 pt-16 pb-24">
        {/* Background Hero Graphic */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden opacity-20">
          <div className="absolute -top-24 -right-24 w-96 h-96 bg-primary-container/20 rounded-full blur-3xl"></div>
          <div className="absolute top-1/2 -left-48 w-[600px] h-[600px] bg-tertiary-container/10 rounded-full blur-[100px]"></div>
        </div>

        {/* Editorial Hero Section */}
        <div className="relative z-10 w-full max-w-6xl flex flex-col md:flex-row gap-12 items-center">
          {/* Left Column: Branding */}
          <div className="flex-1 text-center md:text-left flex flex-col items-center md:items-start">
            {/* South African Snake Logo (Cape Cobra / Mamba) */}
            <svg viewBox="0 0 100 100" className="w-32 h-32 md:w-40 md:h-40 mb-6 text-primary drop-shadow-2xl" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <linearGradient id="snakeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="currentColor" />
                  <stop offset="100%" stopColor="currentColor" stopOpacity="0.6" />
                </linearGradient>
              </defs>
              {/* Cobra Hood */}
              <path d="M50 10 C 20 10, 10 40, 30 60 C 40 70, 45 80, 45 95 L 55 95 C 55 80, 60 70, 70 60 C 90 40, 80 10, 50 10 Z" fill="url(#snakeGrad)" />
              {/* Inner Hood Pattern */}
              <path d="M50 20 C 35 20, 25 40, 40 55 C 45 60, 48 70, 48 85 L 52 85 C 52 70, 55 60, 60 55 C 75 40, 65 20, 50 20 Z" fill="var(--color-surface)" opacity="0.2" />
              {/* Snake Head */}
              <path d="M50 25 C 40 25, 35 35, 40 45 C 45 55, 48 60, 50 65 C 52 60, 55 55, 60 45 C 65 35, 60 25, 50 25 Z" fill="var(--color-surface)" />
              {/* Eyes */}
              <circle cx="45" cy="35" r="2" fill="currentColor" />
              <circle cx="55" cy="35" r="2" fill="currentColor" />
              {/* Tongue */}
              <path d="M50 65 L 50 75 L 47 80 M 50 75 L 53 80" stroke="var(--color-surface)" strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </svg>

            <div className="inline-block px-3 py-1 mb-4 bg-tertiary-container/20 border-l-4 border-tertiary rounded-sm">
              <span className="font-label text-xs uppercase tracking-[0.2em] font-bold text-tertiary">
                South African Edition
              </span>
            </div>
            <h2 className="font-headline text-6xl md:text-8xl font-black text-on-surface leading-[1.1] mb-6 uppercase tracking-tighter">
              Mamba <span className="text-primary">Strike</span>
            </h2>
            <p className="font-body text-lg text-on-surface-variant max-w-md leading-relaxed mb-8 mx-auto md:mx-0">
              Experience the thrill of the hunt. Navigate the 3D grid, outsmart the AI companion, and dominate the arena in this high-stakes predator-prey dynamic.
            </p>
          </div>

          {/* Right Column: Menu Cards (Bento Style) */}
          <div className="flex-1 w-full grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Primary Action: Single Player */}
            <button 
              onMouseEnter={playHover}
              onClick={() => { playStart(); setGameState('playing'); }}
              className="md:col-span-2 group relative overflow-hidden h-48 rounded-xl bg-gradient-to-br from-primary to-primary-container p-6 flex flex-col justify-end text-left shadow-2xl transition-all hover:-translate-y-1 active:scale-95 cursor-pointer"
            >
              <div className="absolute top-4 right-4 text-white/20 group-hover:scale-110 transition-transform duration-500">
                <span className="material-symbols-outlined fill-1 text-8xl">pentagon</span>
              </div>
              <span className="font-label text-xs uppercase tracking-widest text-on-primary/70 mb-1">Standard Mode</span>
              <h3 className="font-headline text-3xl font-bold text-on-primary">Single Player</h3>
              <p className="font-body text-sm text-on-primary/80 mt-2 max-w-[200px]">Experience the solo geometric ascent.</p>
            </button>

            {/* Secondary Action: Multiplayer */}
            <div className="bg-surface-container-low p-6 rounded-xl flex flex-col text-left transition-all">
              <div className="flex items-center gap-4 mb-6">
                <div className="w-12 h-12 rounded-full bg-primary/10 flex shrink-0 items-center justify-center text-primary">
                  <span className="material-symbols-outlined">groups</span>
                </div>
                <div>
                  <h3 className="font-headline text-xl font-bold text-on-surface">Multiplayer</h3>
                  <p className="font-label text-[10px] uppercase tracking-wider text-slate-500 mt-1">Global Servers Active</p>
                </div>
              </div>
              
              <div className="flex flex-col gap-2 mt-auto">
                <button 
                  onMouseEnter={playHover}
                  onClick={() => { playClick(); setShowMultiplayerModal(true); }}
                  className="group/btn flex flex-col items-start p-3 rounded-lg bg-white/40 hover:bg-white/80 transition-all active:scale-[0.98] cursor-pointer"
                >
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-[16px] text-primary">leaderboard</span>
                    <span className="font-label text-xs font-bold text-primary uppercase tracking-wider">Ranked</span>
                  </div>
                  <span className="font-body text-xs text-on-surface-variant mt-1">Climb the global ladder</span>
                </button>
                
                <button 
                  onMouseEnter={playHover}
                  onClick={() => { playClick(); setShowMultiplayerModal(true); }}
                  className="group/btn flex flex-col items-start p-3 rounded-lg bg-white/40 hover:bg-white/80 transition-all active:scale-[0.98] cursor-pointer"
                >
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-[16px] text-slate-600">sports_esports</span>
                    <span className="font-label text-xs font-bold text-on-surface uppercase tracking-wider">Casual</span>
                  </div>
                  <span className="font-body text-xs text-on-surface-variant mt-1">Unranked spatial practice</span>
                </button>

                <button 
                  onMouseEnter={playHover}
                  onClick={() => { playClick(); setShowMultiplayerModal(true); }}
                  className="group/btn flex flex-col items-start p-3 rounded-lg bg-white/40 hover:bg-white/80 transition-all active:scale-[0.98] cursor-pointer"
                >
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-[16px] text-tertiary">emoji_events</span>
                    <span className="font-label text-xs font-bold text-tertiary uppercase tracking-wider">Tournaments</span>
                  </div>
                  <span className="font-body text-xs text-on-surface-variant mt-1">Scheduled high-stakes events</span>
                </button>
              </div>
            </div>

            {/* Settings Action */}
            <button 
              onMouseEnter={playHover}
              onClick={() => { playClick(); setIsSettingsOpen(true); }}
              className="group bg-surface-container-low p-6 rounded-xl flex flex-col justify-between text-left transition-all hover:bg-surface-container-high active:scale-95 cursor-pointer"
            >
              <div className="w-12 h-12 rounded-full bg-slate-200 flex items-center justify-center text-slate-600 mb-8 group-hover:rotate-90 transition-all duration-500">
                <span className="material-symbols-outlined">settings</span>
              </div>
              <div>
                <h3 className="font-headline text-xl font-bold text-on-surface">Settings</h3>
                <p className="font-label text-[10px] uppercase tracking-wider text-slate-500 mt-1">Display & Control</p>
              </div>
            </button>

            {/* Archival Metadata Card (Decorative) */}
            <div className="md:col-span-2 bg-surface-dim/40 p-4 rounded-xl flex items-center justify-between border border-outline-variant/15">
              <div className="flex items-center gap-4">
                <span className="material-symbols-outlined text-tertiary">military_tech</span>
                <span className="font-label text-[11px] font-semibold text-on-surface-variant uppercase tracking-tighter">Your Peak Score: {peakScore.toLocaleString()} PTS</span>
              </div>
              <div className="flex -space-x-2">
                <img alt="Player 1" className="w-6 h-6 rounded-full border border-white" src="https://lh3.googleusercontent.com/aida-public/AB6AXuDdv3PkK9IBDjU1D5h2p-_etTpXJ-85OZixGw5ULfMTiI5B4CdSb3yFnhrVqenztP_bsZk_1_4S4QRN-sOlS4h5zsxd0unhbvEZOV8ZdzVRt-8HA4mTb9PYebeDGpO5PNArQzvQ_rcjLx6_tIu_unSY9_LnqhoysBldEWCiE-v3GNqsVUBUyW5hHXowWdLfDLV59_wFOcwx4VJwuaHSpizua17jQfg0j5PIewTAXE4R6flUAKECqEAwYYGUO5KW3EVQzlOLzpGgxfme" />
                <img alt="Player 2" className="w-6 h-6 rounded-full border border-white" src="https://lh3.googleusercontent.com/aida-public/AB6AXuDuo6pYxM0QPP0wOYaWxM9lWX3XQ_Bv_g3m8HBFg-ady0ElYqEUXRht1Tg7nsoSd5H7Y8sIB2kG4i0Zy8neiH2UGauIi6Clq_HpY9AZjol7RD6JfQ_Fa0aggBID7a7uBp_T0hHqIdgISiOZlkw_ewuNb_H5SLJt0IG2QulMuEF6qZm6I4Z9by2EmEoAsZP7xY3e1IGpbcrSWGFijqk4UkIu4b_i1K-SRAsDJ5tEVw3RHxVPRsYNa5fh_YNRks71Q0s_9FqsrtgMOme3" />
                <div className="w-6 h-6 rounded-full bg-primary flex items-center justify-center text-[8px] text-white font-bold border border-white">+4</div>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* BottomNavBar Shell */}
      <footer className="fixed bottom-0 left-0 w-full z-50 flex justify-around items-center px-4 pb-6 pt-3 bg-white/90 backdrop-blur-lg rounded-t-xl shadow-[0_-4px_20px_rgba(0,0,0,0.05)]">
        <a onMouseEnter={playHover} onClick={playClick} className="flex flex-col items-center justify-center text-slate-400 px-4 py-1 hover:text-blue-600 transition-all active:translate-y-0.5" href="#">
          <span className="material-symbols-outlined mb-1">videogame_asset</span>
          <span className="font-label uppercase text-[10px] tracking-widest font-semibold">Arena</span>
        </a>
        <a onMouseEnter={playHover} onClick={() => { playClick(); setShowMultiplayerModal(true); }} className="flex flex-col items-center justify-center text-blue-700 bg-blue-50/50 rounded-xl px-4 py-1 transition-all active:translate-y-0.5 cursor-pointer" href="#">
          <span className="material-symbols-outlined fill-1 mb-1">bluetooth</span>
          <span className="font-label uppercase text-[10px] tracking-widest font-semibold">Lobby</span>
        </a>
        <a onMouseEnter={playHover} onClick={playClick} className="flex flex-col items-center justify-center text-slate-400 px-4 py-1 hover:text-blue-600 transition-all active:translate-y-0.5" href="#">
          <span className="material-symbols-outlined mb-1">military_tech</span>
          <span className="font-label uppercase text-[10px] tracking-widest font-semibold">Archive</span>
        </a>
        <a onMouseEnter={playHover} onClick={playClick} className="flex flex-col items-center justify-center text-slate-400 px-4 py-1 hover:text-blue-600 transition-all active:translate-y-0.5" href="#">
          <span className="material-symbols-outlined mb-1">person</span>
          <span className="font-label uppercase text-[10px] tracking-widest font-semibold">Profile</span>
        </a>
      </footer>

      {/* Subtle Floating Decorative Elements */}
      <div className="fixed top-1/4 left-10 opacity-10 pointer-events-none select-none z-0">
        <span className="font-headline text-[20vw] italic text-primary leading-none">01</span>
      </div>

      {/* Settings Modal */}
      {isSettingsOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-on-surface/20 backdrop-blur-sm transition-all">
          <div className="bg-surface w-full max-w-lg rounded-2xl shadow-[0_24px_40px_rgba(27,28,29,0.06)] overflow-hidden flex flex-col">
            <div className="px-8 py-6 border-b border-outline-variant/15 flex justify-between items-center bg-surface-bright">
              <h2 className="font-headline text-3xl font-bold text-on-surface">Settings</h2>
              <button 
                onClick={() => { playClick(); setIsSettingsOpen(false); }} 
                onMouseEnter={playHover}
                className="p-2 rounded-full hover:bg-surface-container transition-colors text-on-surface-variant cursor-pointer"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            
            <div className="p-8 flex flex-col gap-8">
              {/* Audio */}
              <div className="flex flex-col gap-4">
                <h3 className="font-label text-xs uppercase tracking-widest text-primary font-bold">Audio</h3>
                <label 
                  className="flex items-center justify-between group cursor-pointer"
                  onMouseEnter={playHover}
                >
                  <div>
                    <div className="font-body font-medium text-on-surface">Sound Effects</div>
                    <div className="font-body text-sm text-on-surface-variant">UI feedback and game sounds</div>
                  </div>
                  <div className={`w-12 h-6 rounded-full transition-colors relative ${soundEnabled ? 'bg-primary' : 'bg-surface-dim'}`}>
                    <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${soundEnabled ? 'left-7' : 'left-1'}`} />
                  </div>
                  <input 
                    type="checkbox" 
                    className="hidden" 
                    checked={soundEnabled} 
                    onChange={(e) => { playClick(); setSoundEnabled(e.target.checked); }} 
                  />
                </label>
              </div>

              {/* Controls */}
              <div className="flex flex-col gap-4">
                <h3 className="font-label text-xs uppercase tracking-widest text-primary font-bold">Controls</h3>
                <div className="flex flex-col gap-2">
                  <div className="flex justify-between items-end">
                    <div>
                      <div className="font-body font-medium text-on-surface">Look Sensitivity</div>
                      <div className="font-body text-sm text-on-surface-variant">Adjust camera movement speed</div>
                    </div>
                    <div className="font-label font-bold text-primary">{sensitivity}</div>
                  </div>
                  <input 
                    type="range" 
                    min="1" max="10" 
                    value={sensitivity} 
                    onChange={(e) => setSensitivity(parseInt(e.target.value))}
                    onMouseEnter={playHover}
                    onMouseUp={playClick}
                    className="w-full h-2 bg-surface-dim rounded-full appearance-none cursor-pointer accent-primary"
                  />
                </div>
              </div>

              {/* Graphics */}
              <div className="flex flex-col gap-4">
                <h3 className="font-label text-xs uppercase tracking-widest text-primary font-bold">Graphics</h3>
                <label 
                  className="flex items-center justify-between group cursor-pointer"
                  onMouseEnter={playHover}
                >
                  <div>
                    <div className="font-body font-medium text-on-surface">Visual Effects</div>
                    <div className="font-body text-sm text-on-surface-variant">Particles, bloom, and distortions</div>
                  </div>
                  <div className={`w-12 h-6 rounded-full transition-colors relative ${vfxEnabled ? 'bg-primary' : 'bg-surface-dim'}`}>
                    <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${vfxEnabled ? 'left-7' : 'left-1'}`} />
                  </div>
                  <input 
                    type="checkbox" 
                    className="hidden" 
                    checked={vfxEnabled} 
                    onChange={(e) => { playClick(); setVfxEnabled(e.target.checked); }} 
                  />
                </label>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Multiplayer Join Modal */}
      {showMultiplayerModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-on-surface/20 backdrop-blur-sm transition-all">
          <div className="bg-surface w-full max-w-md rounded-2xl shadow-[0_24px_40px_rgba(27,28,29,0.06)] overflow-hidden flex flex-col">
            <div className="px-8 py-6 border-b border-outline-variant/15 flex justify-between items-center bg-surface-bright">
              <div>
                <h2 className="font-headline text-3xl font-bold text-on-surface">Arena Lobby</h2>
                <p className="font-body text-sm text-on-surface-variant mt-1">Join a multiplayer match (2–4 players)</p>
              </div>
              <button 
                onClick={() => { playClick(); setShowMultiplayerModal(false); }} 
                onMouseEnter={playHover}
                className="p-2 rounded-full hover:bg-surface-container transition-colors text-on-surface-variant cursor-pointer"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <div className="p-8 flex flex-col gap-6">
              <label className="flex flex-col gap-2">
                <span className="font-label text-xs uppercase tracking-widest text-primary font-bold">Your Call Sign</span>
                <input
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value)}
                  maxLength={16}
                  placeholder="e.g. MambaPro"
                  className="px-4 py-3 rounded-xl bg-surface-container text-on-surface placeholder:text-on-surface-variant/50 border border-outline-variant/20 outline-none focus:ring-2 focus:ring-primary/50 font-body"
                />
              </label>

              <div className="rounded-xl bg-surface-container-low border border-outline-variant/15 p-4 font-body text-sm text-on-surface-variant leading-relaxed">
                <span className="font-bold text-on-surface">Note:</span> multiplayer needs the game server running (
                <code className="font-mono text-xs bg-surface-container px-1.5 py-0.5 rounded">npm run start</code>), which hosts the lobby, chat, and matchmaking. If it isn't on localhost:3001, point the client at it with the{' '}
                <code className="font-mono text-xs bg-surface-container px-1.5 py-0.5 rounded">VITE_SERVER_URL</code> env var.
              </div>

              <button
                disabled={!playerName.trim()}
                onClick={() => {
                  const name = playerName.trim();
                  if (!name) return;
                  localStorage.setItem('mamba_player_name', name);
                  playStart();
                  setShowMultiplayerModal(false);
                  setGameState('multiplayer');
                }}
                className="w-full py-4 rounded-xl bg-primary text-on-primary font-label text-sm uppercase tracking-wider font-bold hover:bg-primary-container transition-colors shadow-lg shadow-primary/20 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer active:scale-95"
              >
                Join Arena
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
