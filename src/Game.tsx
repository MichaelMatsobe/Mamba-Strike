import React, { useEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, PerspectiveCamera } from '@react-three/drei';
import { useGameStore, PowerUpType, PowerUp } from './store';
import Scene3D from './components/Scene3D';

interface GameProps {
  onQuit: () => void;
  soundEnabled: boolean;
  vfxEnabled: boolean;
  speedLevel: number;
  peakScore: number;
  setPeakScore: (score: number) => void;
  multiplayerData?: {
    players: Array<{
      id: string;
      name: string;
      position: { x: number; y: number; z: number };
      score: number;
      color: string;
    }>;
    food: Array<{ x: number; y: number; z: number }>;
    gameId: string;
  };
  socket?: any;
}

export default function Game({ onQuit, soundEnabled, vfxEnabled, speedLevel, peakScore, setPeakScore }: GameProps) {
  const { score, gameOver, companionMsg, activeEffect, setGameState } = useGameStore();

  // Game state refs to avoid dependency issues in loop
  const snakeRef = useRef([{ x: 5, y: 10 }]);
  const dirRef = useRef({ x: 1, y: 0 });
  const nextDirRef = useRef({ x: 1, y: 0 });
  
  const npcSnakeRef = useRef([{ x: 15, y: 10 }]);
  const npcDirRef = useRef({ x: -1, y: 0 });

  const foodRef = useRef({ x: 10, y: 10 });
  const powerUpRef = useRef<PowerUp | null>(null);
  const effectsRef = useRef({ slow: 0, bonus: 0, speed: 0, invincible: 0 });
  const companionTimerRef = useRef(0);

  const scoreRef = useRef(0);
  const gameOverRef = useRef(false);
  const requestRef = useRef<number>(undefined);
  const lastUpdateRef = useRef(0);

  // Audio Context for game sounds
  const audioCtxRef = useRef<AudioContext | null>(null);

  const playSound = (type: 'eat' | 'die' | 'powerup') => {
    if (!soundEnabled) return;
    try {
      if (!audioCtxRef.current) {
        const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
        audioCtxRef.current = new AudioContext();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') ctx.resume();
      
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      const now = ctx.currentTime;
      if (type === 'eat') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(400, now);
        osc.frequency.exponentialRampToValueAtTime(800, now + 0.1);
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
        osc.start(now);
        osc.stop(now + 0.1);
      } else if (type === 'powerup') {
        osc.type = 'square';
        osc.frequency.setValueAtTime(600, now);
        osc.frequency.setValueAtTime(800, now + 0.1);
        osc.frequency.setValueAtTime(1200, now + 0.2);
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
        osc.start(now);
        osc.stop(now + 0.3);
      } else {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(150, now);
        osc.frequency.exponentialRampToValueAtTime(50, now + 0.3);
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
        osc.start(now);
        osc.stop(now + 0.3);
      }
    } catch (e) {}
  };

  const spawnFood = () => {
    let newFood;
    while (true) {
      newFood = {
        x: Math.floor(Math.random() * 20),
        y: Math.floor(Math.random() * 20)
      };
      const collisionPlayer = snakeRef.current.some(segment => segment.x === newFood.x && segment.y === newFood.y);
      const collisionNpc = npcSnakeRef.current.some(segment => segment.x === newFood.x && segment.y === newFood.y);
      const collisionPowerUp = powerUpRef.current && powerUpRef.current.x === newFood.x && powerUpRef.current.y === newFood.y;
      if (!collisionPlayer && !collisionNpc && !collisionPowerUp) break;
    }
    foodRef.current = newFood;
  };

  const resetGame = () => {
    snakeRef.current = [{ x: 5, y: 10 }];
    dirRef.current = { x: 1, y: 0 };
    nextDirRef.current = { x: 1, y: 0 };
    scoreRef.current = 0;
    
    npcSnakeRef.current = [{ x: 15, y: 10 }];
    npcDirRef.current = { x: -1, y: 0 };

    powerUpRef.current = null;
    effectsRef.current = { slow: 0, bonus: 0, speed: 0, invincible: 0 };

    gameOverRef.current = false;
    spawnFood();

    setGameState({
      score: 0,
      activeEffect: null,
      companionMsg: "I'm back! Let's get that food.",
      gameOver: false,
      playerSnake: [...snakeRef.current],
      npcSnake: [...npcSnakeRef.current],
      food: { ...foodRef.current },
      powerUp: null,
      isInvincible: false
    });
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault();
      }

      const { x, y } = dirRef.current;
      switch (e.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
          if (y === 0) nextDirRef.current = { x: 0, y: -1 };
          break;
        case 'ArrowDown':
        case 's':
        case 'S':
          if (y === 0) nextDirRef.current = { x: 0, y: 1 };
          break;
        case 'ArrowLeft':
        case 'a':
        case 'A':
          if (x === 0) nextDirRef.current = { x: -1, y: 0 };
          break;
        case 'ArrowRight':
        case 'd':
        case 'D':
          if (x === 0) nextDirRef.current = { x: 1, y: 0 };
          break;
      }
    };
    window.addEventListener('keydown', handleKeyDown, { passive: false });
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const getCompanionMove = (compHead: {x: number, y: number}, food: {x: number, y: number}, gridSize: number, playerSnake: {x: number, y: number}[], compSnake: {x: number, y: number}[], playerDir: {x: number, y: number}) => {
    const possibleMoves = [
      {x: 0, y: -1}, {x: 0, y: 1}, {x: -1, y: 0}, {x: 1, y: 0}
    ];
    
    let validMoves = possibleMoves;
    if (compSnake.length > 1) {
      validMoves = possibleMoves.filter(m => !(m.x === -npcDirRef.current.x && m.y === -npcDirRef.current.y));
    }

    const playerHead = playerSnake[0];
    const distCompToFood = Math.abs(compHead.x - food.x) + Math.abs(compHead.y - food.y);
    const distPlayerToFood = Math.abs(playerHead.x - food.x) + Math.abs(playerHead.y - food.y);

    // Dynamic targeting for unpredictability and challenge
    let target = food;
    const isAggressive = Math.random() > 0.4; // 60% chance to be aggressive/unpredictable

    if (distCompToFood > distPlayerToFood) {
      if (isAggressive) {
        // Try to intercept player or cut them off (predict 3 steps ahead)
        target = {
          x: playerHead.x + playerDir.x * 3,
          y: playerHead.y + playerDir.y * 3
        };
      } else {
        // Evasive/Wandering: target a random quadrant away from player
        target = {
          x: playerHead.x < gridSize / 2 ? gridSize - 2 : 2,
          y: playerHead.y < gridSize / 2 ? gridSize - 2 : 2
        };
      }
    }

    let bestScore = -Infinity;
    let bestMoves: {x: number, y: number}[] = [];
    let safeMoves: {x: number, y: number}[] = [];

    for (const move of validMoves) {
      const nextX = compHead.x + move.x;
      const nextY = compHead.y + move.y;

      // Wall collision
      if (nextX < 0 || nextX >= gridSize || nextY < 0 || nextY >= gridSize) continue;
      // Self collision
      if (compSnake.some(s => s.x === nextX && s.y === nextY)) continue;
      // Player collision (don't hit player body)
      if (playerSnake.some(s => s.x === nextX && s.y === nextY)) continue;

      safeMoves.push(move);

      const distToTarget = Math.abs(nextX - target.x) + Math.abs(nextY - target.y);
      const distToPlayerHead = Math.abs(nextX - playerHead.x) + Math.abs(nextY - playerHead.y);
      
      // Base score: distance to target
      let score = -distToTarget * 10;
      
      // Unpredictability: add random noise
      score += Math.random() * 15;
      
      // Survival & Challenge: Avoid player's immediate predicted path (head-on collisions)
      const predicted1 = { x: playerHead.x + playerDir.x, y: playerHead.y + playerDir.y };
      const predicted2 = { x: playerHead.x + playerDir.x * 2, y: playerHead.y + playerDir.y * 2 };

      if (nextX === predicted1.x && nextY === predicted1.y) {
        score -= 500; // Do not get eaten head-on
      } else if (nextX === predicted2.x && nextY === predicted2.y) {
        score -= 200; // Avoid crossing right in front
      }

      // If player is very close, prioritize evasion
      if (distToPlayerHead <= 3) {
         score += distToPlayerHead * 20; // Move away from player
      }

      // Lookahead: penalize moves that lead to dead ends (fewer open adjacent cells)
      let openAdjacent = 0;
      for (const nextMove of possibleMoves) {
          const nnX = nextX + nextMove.x;
          const nnY = nextY + nextMove.y;
          if (nnX >= 0 && nnX < gridSize && nnY >= 0 && nnY < gridSize &&
              !compSnake.some(s => s.x === nnX && s.y === nnY) &&
              !playerSnake.some(s => s.x === nnX && s.y === nnY)) {
              openAdjacent++;
          }
      }
      if (openAdjacent === 0) score -= 1000; // Certain death
      else score += openAdjacent * 5; // Prefer open spaces

      if (score > bestScore) {
        bestScore = score;
        bestMoves = [move];
      } else if (score === bestScore) {
        bestMoves.push(move);
      }
    }
    
    if (bestMoves.length > 0) {
       return bestMoves[Math.floor(Math.random() * bestMoves.length)];
    } else if (safeMoves.length > 0) {
       return safeMoves[Math.floor(Math.random() * safeMoves.length)];
    }
    
    return npcDirRef.current;
  };

  useEffect(() => {
    const gridSize = 20;

    const update = (time: number) => {
      requestRef.current = requestAnimationFrame(update);

      if (gameOverRef.current) return;

      // Handle active effects
      let currentSpeedLevel = speedLevel;
      let hasActiveEffect = false;
      let currentActiveEffect = null;
      
      if (effectsRef.current.slow > time) {
        currentSpeedLevel = Math.max(1, speedLevel - 5); // Slow down significantly
        hasActiveEffect = true;
        currentActiveEffect = 'Slow Motion';
      } else if (effectsRef.current.speed > time) {
        currentSpeedLevel = Math.min(10, speedLevel + 5); // Speed up
        hasActiveEffect = true;
        currentActiveEffect = 'Speed Boost';
      }
      
      if (effectsRef.current.bonus > time) {
        hasActiveEffect = true;
        currentActiveEffect = '2x Points';
      }
      if (effectsRef.current.invincible > time) {
        hasActiveEffect = true;
        currentActiveEffect = 'Invincible';
      }
      
      const isInvincible = effectsRef.current.invincible > time;

      const updateInterval = 180 - (currentSpeedLevel * 12);

      if (time - lastUpdateRef.current > updateInterval) {
        lastUpdateRef.current = time;

        dirRef.current = nextDirRef.current;
        const head = snakeRef.current[0];
        const newHead = {
          x: head.x + dirRef.current.x,
          y: head.y + dirRef.current.y
        };

        // Companion AI
        if (npcSnakeRef.current.length > 0) {
          npcDirRef.current = getCompanionMove(npcSnakeRef.current[0], foodRef.current, gridSize, snakeRef.current, npcSnakeRef.current, dirRef.current);
        }
        const npcHead = npcSnakeRef.current[0];
        const newNpcHead = { x: npcHead.x + npcDirRef.current.x, y: npcHead.y + npcDirRef.current.y };

        if (isInvincible) {
          if (newHead.x < 0) newHead.x = gridSize - 1;
          if (newHead.x >= gridSize) newHead.x = 0;
          if (newHead.y < 0) newHead.y = gridSize - 1;
          if (newHead.y >= gridSize) newHead.y = 0;
        }

        // 1. Player Collisions
        const hitWall = newHead.x < 0 || newHead.x >= gridSize || newHead.y < 0 || newHead.y >= gridSize;
        const hitSelf = snakeRef.current.some(s => s.x === newHead.x && s.y === newHead.y);

        const hitNpcHead = (newHead.x === newNpcHead.x && newHead.y === newNpcHead.y) || 
                           (npcSnakeRef.current.length > 0 && newHead.x === npcSnakeRef.current[0].x && newHead.y === npcSnakeRef.current[0].y);
        
        let hitNpcBody = false;
        if (npcSnakeRef.current.length > 1) {
          hitNpcBody = npcSnakeRef.current.slice(1).some(s => s.x === newHead.x && s.y === newHead.y);
        }

        if (!isInvincible && (hitWall || hitSelf || hitNpcHead)) {
          gameOverRef.current = true;
          playSound('die');
          setGameState({ gameOver: true });
          return;
        }

        let playerAteNpc = hitNpcBody || (isInvincible && hitNpcHead);

        // Move Player
        snakeRef.current.unshift(newHead);
        let playerAte = false;
        
        // Player eats food
        if (newHead.x === foodRef.current.x && newHead.y === foodRef.current.y) {
          const pts = effectsRef.current.bonus > time ? 20 : 10;
          scoreRef.current += pts;
          if (scoreRef.current > peakScore) setPeakScore(scoreRef.current);
          playSound('eat');
          playerAte = true;
        } else {
          snakeRef.current.pop();
        }

        let newCompanionMsg = null;

        if (playerAteNpc) {
          const gainedLength = npcSnakeRef.current.length;
          const tail = snakeRef.current[snakeRef.current.length - 1] || newHead;
          for (let i = 0; i < gainedLength; i++) {
            snakeRef.current.push({ ...tail });
          }
          const pts = gainedLength * (effectsRef.current.bonus > time ? 20 : 10);
          scoreRef.current += pts;
          if (scoreRef.current > peakScore) setPeakScore(scoreRef.current);
          playSound('eat');
          newCompanionMsg = "You ate me! I'll respawn.";
        }

        // 2. Companion Collisions & Logic
        let compDied = playerAteNpc; 
        
        if (!compDied) {
          if (newNpcHead.x < 0 || newNpcHead.x >= gridSize || newNpcHead.y < 0 || newNpcHead.y >= gridSize ||
              npcSnakeRef.current.some(s => s.x === newNpcHead.x && s.y === newNpcHead.y) ||
              snakeRef.current.some(s => s.x === newNpcHead.x && s.y === newNpcHead.y)) {
            compDied = true;
          }
        }

        if (compDied) {
          if (!newCompanionMsg) newCompanionMsg = "Ouch! I'll respawn in a second.";
          let rx, ry;
          do {
            rx = Math.floor(Math.random() * gridSize);
            ry = Math.floor(Math.random() * gridSize);
          } while(snakeRef.current.some(s => s.x === rx && s.y === ry) || (foodRef.current.x === rx && foodRef.current.y === ry));
          npcSnakeRef.current = [{x: rx, y: ry}];
          npcDirRef.current = {x: 1, y: 0};
        } else {
          npcSnakeRef.current.unshift(newNpcHead);
          
          // Companion eats food
          if (!playerAte && newNpcHead.x === foodRef.current.x && newNpcHead.y === foodRef.current.y) {
            const pts = effectsRef.current.bonus > time ? 20 : 10;
            scoreRef.current += pts;
            if (scoreRef.current > peakScore) setPeakScore(scoreRef.current);
            newCompanionMsg = `I grabbed that one for you! +${pts} pts`;
            playSound('eat');
            spawnFood();
          } else {
            npcSnakeRef.current.pop();
          }

          // Companion eats power-up (applies to player)
          if (powerUpRef.current && newNpcHead.x === powerUpRef.current.x && newNpcHead.y === powerUpRef.current.y) {
            const pType = powerUpRef.current.type;
            if (pType === 'slow') {
              effectsRef.current.slow = time + 8000;
              currentActiveEffect = 'Slow Motion';
              newCompanionMsg = "I grabbed the Slow-Mo for you!";
            } else if (pType === 'bonus') {
              effectsRef.current.bonus = time + 8000;
              currentActiveEffect = '2x Points';
              newCompanionMsg = "I activated 2x Points for you!";
            } else if (pType === 'speed') {
              effectsRef.current.speed = time + 8000;
              currentActiveEffect = 'Speed Boost';
              newCompanionMsg = "I got the Speed Boost for you!";
            } else if (pType === 'invincible') {
              effectsRef.current.invincible = time + 8000;
              currentActiveEffect = 'Invincible';
              newCompanionMsg = "I activated Invincibility for you!";
            }
            powerUpRef.current = null;
            playSound('powerup');
          }
        }

        // Player eats power-up
        if (powerUpRef.current && newHead.x === powerUpRef.current.x && newHead.y === powerUpRef.current.y) {
          const pType = powerUpRef.current.type;
          if (pType === 'slow') {
            effectsRef.current.slow = time + 8000;
            currentActiveEffect = 'Slow Motion';
            newCompanionMsg = "Time slowed down! Take a breather.";
          } else if (pType === 'bonus') {
            effectsRef.current.bonus = time + 8000;
            currentActiveEffect = '2x Points';
            newCompanionMsg = "Double points active! Go go go!";
          } else if (pType === 'speed') {
            effectsRef.current.speed = time + 8000;
            currentActiveEffect = 'Speed Boost';
            newCompanionMsg = "Speed boost! Gotta go fast!";
          } else if (pType === 'invincible') {
            effectsRef.current.invincible = time + 8000;
            currentActiveEffect = 'Invincible';
            newCompanionMsg = "You're invincible! Walls and tails can't stop you!";
          }
          powerUpRef.current = null;
          playSound('powerup');
        }

        if (playerAte) {
          spawnFood();
        }

        // Companion drops power-up strategically
        if (time - companionTimerRef.current > 10000) {
          if (!powerUpRef.current && npcSnakeRef.current.length > 0) {
            const tail = npcSnakeRef.current[npcSnakeRef.current.length - 1];
            // Only drop if tail is safe
            if (!snakeRef.current.some(s => s.x === tail.x && s.y === tail.y) && !(foodRef.current.x === tail.x && foodRef.current.y === tail.y)) {
              
              let selectedType: PowerUpType = 'bonus';
              const distToFood = Math.abs(newHead.x - foodRef.current.x) + Math.abs(newHead.y - foodRef.current.y);
              
              const isNearWall = newHead.x <= 1 || newHead.x >= gridSize - 2 || newHead.y <= 1 || newHead.y >= gridSize - 2;
              let isNearSelf = false;
              if (snakeRef.current.length > 5) {
                 for (let i = 4; i < snakeRef.current.length; i++) {
                   if (Math.abs(newHead.x - snakeRef.current[i].x) + Math.abs(newHead.y - snakeRef.current[i].y) <= 2) {
                     isNearSelf = true;
                     break;
                   }
                 }
              }

              if (isNearWall || isNearSelf) {
                selectedType = 'invincible';
              } else if (distToFood > 10) {
                selectedType = 'speed';
              } else if (snakeRef.current.length > 10 && speedLevel > 4) {
                selectedType = 'slow';
              } else {
                selectedType = 'bonus';
              }

              powerUpRef.current = {
                x: tail.x,
                y: tail.y,
                type: selectedType
              };
              
              const msgs = {
                'slow': "Things are getting fast! Here's a Slow-Mo!",
                'bonus': "You're close to the food! Here's 2x Points!",
                'speed': "Food is far! Use this Speed Boost!",
                'invincible': "Watch out! Grab this Invincibility!"
              };
              newCompanionMsg = msgs[selectedType];
              companionTimerRef.current = time;
            }
          }
        }

        if (!hasActiveEffect && !currentActiveEffect && useGameStore.getState().activeEffect) {
          newCompanionMsg = "Power-up expired. Back to normal!";
        }

        setGameState({
          playerSnake: [...snakeRef.current],
          npcSnake: [...npcSnakeRef.current],
          food: { ...foodRef.current },
          powerUp: powerUpRef.current ? { ...powerUpRef.current } : null,
          score: scoreRef.current,
          activeEffect: currentActiveEffect,
          isInvincible: isInvincible,
          ...(newCompanionMsg ? { companionMsg: newCompanionMsg } : {})
        });
      }
    };

    requestRef.current = requestAnimationFrame(update);
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [vfxEnabled, speedLevel, peakScore, setPeakScore]);

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-background snake-pattern-bg">
      {/* 3D Canvas - Full Screen */}
      <div className="absolute inset-0 z-0">
        <Canvas shadows camera={{ position: [0, 18, 18], fov: 50 }}>
          <Scene3D />
          <OrbitControls enablePan={false} enableZoom={true} maxPolarAngle={Math.PI / 2.5} minPolarAngle={Math.PI / 6} />
        </Canvas>
      </div>

      {/* UI Overlay */}
      <div className="absolute inset-0 z-10 pointer-events-none flex flex-col justify-between p-6">
        {/* Top Bar */}
        <div className="w-full flex justify-between items-start pointer-events-auto">
          <div className="flex gap-8 items-center bg-white/80 backdrop-blur-md px-6 py-3 rounded-2xl shadow-sm border border-outline-variant/20">
            <div className="flex flex-col">
              <span className="font-label text-xs uppercase tracking-widest text-primary font-bold">Score</span>
              <span className="font-headline text-4xl font-black text-on-surface">{score}</span>
            </div>
            {activeEffect && (
              <div className="px-4 py-1.5 rounded-full bg-tertiary-container border border-tertiary/30 text-on-tertiary-container font-label text-xs uppercase tracking-widest font-bold animate-pulse">
                {activeEffect}
              </div>
            )}
          </div>
          <button 
            onClick={onQuit}
            className="px-6 py-2 rounded-full border border-outline-variant/30 bg-white/80 backdrop-blur-md text-on-surface-variant hover:bg-surface-container transition-colors font-label text-sm uppercase tracking-wider font-bold cursor-pointer active:scale-95 shadow-sm"
          >
            Abandon Run
          </button>
        </div>

        {/* Bottom Area: Companion & Controls */}
        <div className="w-full flex flex-col items-center gap-4 pointer-events-auto">
          {/* Companion Dialogue Box */}
          <div className="w-full max-w-2xl">
            <div className="bg-white/90 backdrop-blur-md border border-emerald-500/30 rounded-2xl p-4 flex items-center gap-4 shadow-lg">
              <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center border border-emerald-200 shrink-0">
                <span className="material-symbols-outlined text-emerald-600">smart_toy</span>
              </div>
              <div className="flex flex-col">
                <span className="font-label text-[10px] uppercase tracking-widest text-emerald-600 font-bold mb-0.5">AI Companion</span>
                <p className="font-body text-sm text-on-surface-variant font-medium">{companionMsg}</p>
              </div>
            </div>
          </div>

          <div className="text-center bg-white/80 backdrop-blur-md px-6 py-3 rounded-full shadow-sm border border-outline-variant/20">
            <p className="font-body text-sm text-on-surface-variant">
              Use <kbd className="font-mono bg-surface-container px-2 py-1 rounded border border-outline-variant/20">W</kbd> <kbd className="font-mono bg-surface-container px-2 py-1 rounded border border-outline-variant/20">A</kbd> <kbd className="font-mono bg-surface-container px-2 py-1 rounded border border-outline-variant/20">S</kbd> <kbd className="font-mono bg-surface-container px-2 py-1 rounded border border-outline-variant/20">D</kbd> or Arrow Keys.
            </p>
          </div>
        </div>
      </div>

      {/* Game Over Screen */}
      {gameOver && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/40 backdrop-blur-sm pointer-events-auto">
          <div className="text-center flex flex-col items-center p-8 bg-white rounded-3xl shadow-2xl border border-outline-variant/20 max-w-md w-full mx-4">
            <span className="font-label text-sm uppercase tracking-[0.2em] font-bold text-error mb-2">Sequence Terminated</span>
            <h2 className="font-headline text-5xl font-black text-on-surface mb-2">Game Over</h2>
            <div className="flex gap-8 mb-8">
              <p className="font-body text-on-surface-variant flex flex-col items-center">
                <span className="text-xs uppercase tracking-widest mb-1">Final Score</span>
                <span className="font-bold text-primary text-4xl">{score}</span>
              </p>
            </div>
            <div className="flex flex-col gap-3 w-full">
              <button 
                onClick={resetGame}
                className="w-full py-4 rounded-xl bg-primary text-white font-label text-sm uppercase tracking-wider font-bold hover:bg-primary-container transition-colors shadow-lg shadow-primary/20 cursor-pointer active:scale-95"
              >
                Restart Sequence
              </button>
              <button 
                onClick={onQuit}
                className="w-full py-4 rounded-xl bg-surface-container-high text-on-surface font-label text-sm uppercase tracking-wider font-bold hover:bg-surface-dim transition-colors cursor-pointer active:scale-95"
              >
                Return to Lobby
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
