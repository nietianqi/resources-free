import type { Random } from '@gp/game-sdk';

export type Obstacle = 'rock' | 'tall' | 'bird';

export const speedAt = (metres: number): number => Math.min(320 + metres * 0.32, 640);

/** Obstacles get more varied with distance. Birds must be ducked, so they arrive last. */
export function pickObstacle(metres: number, random: Random): Obstacle {
  const roll = random();
  if (metres > 200 && roll < 0.28) return 'bird';
  if (metres > 80 && roll < 0.6) return 'tall';
  return 'rock';
}

/** Seconds until the next obstacle. Never shorter than one full jump plus time to react. */
export const gapAt = (metres: number, random: Random): number =>
  1.15 + random() * Math.max(0.35, 1.1 - metres / 1400);
