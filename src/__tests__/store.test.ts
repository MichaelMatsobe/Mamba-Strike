import { describe, it, expect, beforeEach } from 'vitest';
import { useGameStore } from '../store';

const defaultState = {
  playerSnake: [{ x: 5, y: 10 }],
  npcSnake: [{ x: 15, y: 10 }],
  food: { x: 10, y: 10 },
  powerUp: null,
  score: 0,
  gameOver: false,
  companionMsg: "I'm your AI companion! I'll help gather food and drop power-ups.",
  activeEffect: null,
  isInvincible: false,
};

describe('useGameStore', () => {
  beforeEach(() => {
    useGameStore.setState(defaultState);
  });

  it('initializes with sane game defaults', () => {
    const s = useGameStore.getState();
    expect(s.playerSnake).toEqual([{ x: 5, y: 10 }]);
    expect(s.npcSnake).toEqual([{ x: 15, y: 10 }]);
    expect(s.food).toEqual({ x: 10, y: 10 });
    expect(s.score).toBe(0);
    expect(s.gameOver).toBe(false);
    expect(s.powerUp).toBeNull();
    expect(s.activeEffect).toBeNull();
    expect(s.isInvincible).toBe(false);
    expect(s.companionMsg).toContain('AI companion');
  });

  it('merges partial updates without clobbering other fields', () => {
    useGameStore.getState().setGameState({ score: 42, gameOver: true });

    const s = useGameStore.getState();
    expect(s.score).toBe(42);
    expect(s.gameOver).toBe(true);
    expect(s.playerSnake).toEqual([{ x: 5, y: 10 }]);
    expect(s.companionMsg).toBe(defaultState.companionMsg);
  });

  it('can set power-up and invincibility state', () => {
    useGameStore
      .getState()
      .setGameState({ powerUp: { x: 3, y: 3, type: 'speed' }, isInvincible: true });

    const s = useGameStore.getState();
    expect(s.powerUp).toEqual({ x: 3, y: 3, type: 'speed' });
    expect(s.isInvincible).toBe(true);
  });
});
