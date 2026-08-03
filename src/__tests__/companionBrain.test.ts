import { describe, it, expect } from 'vitest';
import { getCompanionMove, pickPowerUpType } from '../companionBrain';
import type { Point } from '../store';

const GRID = 20;

function inBounds(p: Point): boolean {
  return p.x >= 0 && p.x < GRID && p.y >= 0 && p.y < GRID;
}

describe('getCompanionMove', () => {
  it('always returns a move that stays on the grid', () => {
    for (let i = 0; i < 200; i++) {
      const head: Point = {
        x: 3 + Math.floor(Math.random() * 14),
        y: 3 + Math.floor(Math.random() * 14),
      };
      const compSnake: Point[] = [head, { x: head.x + 1, y: head.y }];
      const move = getCompanionMove(
        head, { x: 10, y: 10 }, GRID,
        [{ x: 2, y: 2 }], compSnake,
        { x: 1, y: 0 }, { x: 1, y: 0 },
      );
      expect(inBounds({ x: head.x + move.x, y: head.y + move.y })).toBe(true);
    }
  });

  it('never moves into the player snake or its own body', () => {
    const head: Point = { x: 10, y: 10 };
    const playerSnake: Point[] = [{ x: 11, y: 10 }, { x: 12, y: 10 }, { x: 12, y: 11 }];
    const compSnake: Point[] = [head, { x: 9, y: 10 }];

    for (let i = 0; i < 100; i++) {
      const move = getCompanionMove(
        head, { x: 5, y: 5 }, GRID,
        playerSnake, compSnake,
        { x: -1, y: 0 }, { x: 1, y: 0 },
      );
      const next = { x: head.x + move.x, y: head.y + move.y };
      expect(playerSnake.some((s) => s.x === next.x && s.y === next.y)).toBe(false);
      expect(compSnake.some((s) => s.x === next.x && s.y === next.y)).toBe(false);
    }
  });

  it('does not reverse straight back into its own body', () => {
    const head: Point = { x: 10, y: 10 };
    const compSnake: Point[] = [head, { x: 10, y: 9 }, { x: 9, y: 9 }];
    const previousDir: Point = { x: 0, y: 1 }; // last move was down

    const move = getCompanionMove(
      head, { x: 19, y: 19 }, GRID,
      [{ x: 1, y: 1 }], compSnake,
      { x: -1, y: 0 }, previousDir,
    );
    // (0, -1) is the reverse — straight back into the body at (10, 9).
    expect(move).not.toEqual({ x: 0, y: -1 });
  });

  it('moves toward food when the path is clear', () => {
    const head: Point = { x: 10, y: 10 };
    const food: Point = { x: 10, y: 5 };
    const playerSnake: Point[] = [{ x: 1, y: 1 }]; // far away → food stays the target

    const move = getCompanionMove(
      head, food, GRID,
      playerSnake, [head],
      { x: 0, y: 1 }, { x: 0, y: 1 },
    );
    const next = { x: head.x + move.x, y: head.y + move.y };
    const dist = Math.abs(next.x - food.x) + Math.abs(next.y - food.y);
    expect(dist).toBe(4); // exactly one step closer than the starting distance (5)
  });

  it('falls back to the previous direction when completely trapped', () => {
    const head: Point = { x: 0, y: 0 };
    const compSnake: Point[] = [head, { x: 1, y: 0 }, { x: 0, y: 1 }];
    const previousDir: Point = { x: 1, y: 0 };

    const move = getCompanionMove(
      head, { x: 10, y: 10 }, GRID,
      [{ x: 19, y: 19 }], compSnake,
      { x: -1, y: 0 }, previousDir,
    );
    expect(move).toEqual(previousDir);
  });
});

describe('pickPowerUpType', () => {
  const base = {
    playerHead: { x: 10, y: 10 } as Point,
    food: { x: 10, y: 10 } as Point,
    gridSize: GRID,
    playerSnake: [{ x: 10, y: 10 } as Point],
    speedLevel: 5,
  };

  it('drops invincibility near a wall', () => {
    expect(pickPowerUpType({ ...base, playerHead: { x: 1, y: 10 } })).toBe('invincible');
  });

  it('drops speed when food is far away', () => {
    expect(
      pickPowerUpType({ ...base, playerHead: { x: 2, y: 2 }, food: { x: 19, y: 19 } }),
    ).toBe('speed');
  });

  it('drops slow-motion for long snakes at high speed', () => {
    const longSnake: Point[] = Array.from({ length: 14 }, (_, i) => ({ x: 10 - i, y: 10 }));
    expect(
      pickPowerUpType({ ...base, playerSnake: longSnake, speedLevel: 6 }),
    ).toBe('slow');
  });

  it('defaults to 2x points otherwise', () => {
    expect(pickPowerUpType(base)).toBe('bonus');
  });
});
