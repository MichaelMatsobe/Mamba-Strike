import { create } from 'zustand';

export type Point = { x: number, y: number };
export type PowerUpType = 'slow' | 'bonus' | 'speed' | 'invincible';
export type PowerUp = Point & { type: PowerUpType };

interface GameState {
  playerSnake: Point[];
  npcSnake: Point[];
  food: Point;
  powerUp: PowerUp | null;
  score: number;
  gameOver: boolean;
  companionMsg: string;
  activeEffect: string | null;
  isInvincible: boolean;
  
  setGameState: (state: Partial<GameState>) => void;
}

export const useGameStore = create<GameState>((set) => ({
  playerSnake: [{ x: 5, y: 10 }],
  npcSnake: [{ x: 15, y: 10 }],
  food: { x: 10, y: 10 },
  powerUp: null,
  score: 0,
  gameOver: false,
  companionMsg: "I'm your AI companion! I'll help gather food and drop power-ups.",
  activeEffect: null,
  isInvincible: false,
  
  setGameState: (state) => set((prev) => ({ ...prev, ...state })),
}));
