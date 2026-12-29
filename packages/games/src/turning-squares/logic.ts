import type { Random } from '@gp/game-sdk';
import { until } from '../puzzle/solver.ts';
import type { Level } from '../sketch/sketch.ts';

/** Numbers from 1 on. A block of `turn` x `turn` squares is turned at once. `way` holds the turns that bring everything back. */
export interface Puzzle { size: number; turn: number; start: number[]; way: [number, boolean][] }
export const LEVELS: Record<Level, { size: number; turn: number; mix: number }> = { easy: { size: 3, turn: 2, mix: 5 }, medium: { size: 4, turn: 2, mix: 14 }, hard: { size: 5, turn: 3, mix: 20 } };
/** Turns the block whose top left corner is square `at`. */
export function rotate(p: Pick<Puzzle, 'size' | 'turn'>, s: number[], at: number, right: boolean): number[] {
  const out = [...s];
  const n = p.turn;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const [a, b] = right ? [n - 1 - y, x] : [y, n - 1 - x];
    out[at + b * p.size + a] = s[at + y * p.size + x];
  }
  return out;
}
export const solved = (_: Puzzle, s: number[]): boolean => s.every((v, i) => v === i + 1);
export function make(level: Level, random: Random): Puzzle {
  const { size, turn, mix } = LEVELS[level];
  const room = size - turn + 1;
  return until(() => {
    let start = Array.from({ length: size * size }, (_, i) => i + 1);
    const way: [number, boolean][] = [];
    for (let k = 0; k < mix; k++) {
      const at = Math.floor(random() * room) * size + Math.floor(random() * room);
      const right = random() < 0.5;
      if (way[0] && way[0][0] === at) continue;
      start = rotate({ size, turn }, start, at, right);
      way.unshift([at, !right]);
    }
    return start.filter((v, i) => v !== i + 1).length > size * size * 0.6 ? { size, turn, start, way } : null;
  });
}
/** The block that is turned by a tap: the one whose middle is closest. */
export function blockAt(p: Puzzle, x: number, y: number): number {
  const clamp = (v: number) => Math.min(p.size - p.turn, Math.max(0, Math.round(v - p.turn / 2)));
  return clamp(y) * p.size + clamp(x);
}
