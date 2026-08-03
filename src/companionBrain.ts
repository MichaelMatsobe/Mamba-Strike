import type { Point, PowerUpType } from './store';

/**
 * Local heuristic AI companion brain (no external API).
 *
 * The companion picks its next move on the 2D grid using a scoring function:
 *  - prefers the cell that gets it closest to its current target
 *  - never reverses straight into its own body
 *  - never moves into walls, its own body, or the player's snake
 *  - avoids the player's predicted path (head-on collisions)
 *  - prefers open spaces and avoids dead ends (1-step lookahead)
 *  - adds a little randomness so it stays unpredictable
 *
 * When no legal move exists it falls back to its previous direction.
 */
export function getCompanionMove(
  compHead: Point,
  food: Point,
  gridSize: number,
  playerSnake: Point[],
  compSnake: Point[],
  playerDir: Point,
  previousDir: Point,
): Point {
  const possibleMoves = [
    { x: 0, y: -1 },
    { x: 0, y: 1 },
    { x: -1, y: 0 },
    { x: 1, y: 0 },
  ];

  let validMoves = possibleMoves;
  if (compSnake.length > 1) {
    validMoves = possibleMoves.filter((m) => !(m.x === -previousDir.x && m.y === -previousDir.y));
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
        y: playerHead.y + playerDir.y * 3,
      };
    } else {
      // Evasive/wandering: target a corner far away from the player
      target = {
        x: playerHead.x < gridSize / 2 ? gridSize - 2 : 2,
        y: playerHead.y < gridSize / 2 ? gridSize - 2 : 2,
      };
    }
  }

  let bestScore = -Infinity;
  let bestMoves: Point[] = [];
  let safeMoves: Point[] = [];

  for (const move of validMoves) {
    const nextX = compHead.x + move.x;
    const nextY = compHead.y + move.y;

    // Wall collision
    if (nextX < 0 || nextX >= gridSize || nextY < 0 || nextY >= gridSize) continue;
    // Self collision
    if (compSnake.some((s) => s.x === nextX && s.y === nextY)) continue;
    // Player collision (don't hit player body)
    if (playerSnake.some((s) => s.x === nextX && s.y === nextY)) continue;

    safeMoves.push(move);

    const distToTarget = Math.abs(nextX - target.x) + Math.abs(nextY - target.y);
    const distToPlayerHead = Math.abs(nextX - playerHead.x) + Math.abs(nextY - playerHead.y);

    // Base score: distance to target
    let score = -distToTarget * 10;

    // Unpredictability: add random noise
    score += Math.random() * 15;

    // Survival & challenge: avoid the player's immediate predicted path
    const predicted1 = { x: playerHead.x + playerDir.x, y: playerHead.y + playerDir.y };
    const predicted2 = { x: playerHead.x + playerDir.x * 2, y: playerHead.y + playerDir.y * 2 };

    if (nextX === predicted1.x && nextY === predicted1.y) {
      score -= 500; // Do not get eaten head-on
    } else if (nextX === predicted2.x && nextY === predicted2.y) {
      score -= 200; // Avoid crossing right in front
    }

    // If the player is very close, prioritize evasion
    if (distToPlayerHead <= 3) {
      score += distToPlayerHead * 20; // Move away from player
    }

    // Lookahead: penalize moves that lead to dead ends
    let openAdjacent = 0;
    for (const nextMove of possibleMoves) {
      const nnX = nextX + nextMove.x;
      const nnY = nextY + nextMove.y;
      if (
        nnX >= 0 && nnX < gridSize && nnY >= 0 && nnY < gridSize &&
        !compSnake.some((s) => s.x === nnX && s.y === nnY) &&
        !playerSnake.some((s) => s.x === nnX && s.y === nnY)
      ) {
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
  }
  if (safeMoves.length > 0) {
    return safeMoves[Math.floor(Math.random() * safeMoves.length)];
  }

  return previousDir;
}

/**
 * Decide which power-up the companion should drop for the player, based on
 * the current board situation:
 *  - near a wall or close to the player's own body → invincibility
 *  - food far away → speed boost
 *  - long snake at high speed → slow motion
 *  - otherwise → 2x points
 */
export function pickPowerUpType(context: {
  playerHead: Point;
  food: Point;
  gridSize: number;
  playerSnake: Point[];
  speedLevel: number;
}): PowerUpType {
  const { playerHead, food, gridSize, playerSnake, speedLevel } = context;
  const playerLength = playerSnake.length;

  let selectedType: PowerUpType = 'bonus';
  const distToFood = Math.abs(playerHead.x - food.x) + Math.abs(playerHead.y - food.y);

  const isNearWall =
    playerHead.x <= 1 || playerHead.x >= gridSize - 2 ||
    playerHead.y <= 1 || playerHead.y >= gridSize - 2;

  let isNearSelf = false;
  if (playerLength > 5) {
    for (let i = 4; i < playerLength; i++) {
      if (Math.abs(playerHead.x - playerSnake[i].x) + Math.abs(playerHead.y - playerSnake[i].y) <= 2) {
        isNearSelf = true;
        break;
      }
    }
  }

  if (isNearWall || isNearSelf) {
    selectedType = 'invincible';
  } else if (distToFood > 10) {
    selectedType = 'speed';
  } else if (playerLength > 10 && speedLevel > 4) {
    selectedType = 'slow';
  } else {
    selectedType = 'bonus';
  }

  return selectedType;
}
