import { shuffle, type Random } from '@gp/game-sdk';
import { until } from '../puzzle/solver.ts';
import type { Level } from '../sketch/sketch.ts';

/** The state holds the tile on each place, then its turns by 90 degrees, and at the end the chosen place or -1. */
export interface Puzzle { size: number; scene: number; start: number[] }
export const LEVELS: Record<Level, { size: number; turned: boolean }> = { easy: { size: 3, turned: false }, medium: { size: 5, turned: false }, hard: { size: 5, turned: true } };
export function make(level: Level, random: Random): Puzzle {
  const { size, turned } = LEVELS[level];
  const n = size * size;
  return until(() => {
    const order = shuffle(Array.from({ length: n }, (_, i) => i), random);
    if (order.filter((v, i) => v === i).length > n / 8) return null;
    return { size, scene: Math.floor(random() * 6), start: [...order, ...order.map(() => (turned ? Math.floor(random() * 4) : 0)), -1] };
  });
}
export const right = (p: Puzzle, s: number[], i: number): boolean => s[i] === i && s[p.size ** 2 + i] === 0;
export const solved = (p: Puzzle, s: number[]): boolean => Array.from({ length: p.size ** 2 }, (_, i) => i).every((i) => right(p, s, i));
/** Two tiles change places. Each keeps its turn. */
export function swap(p: Puzzle, s: number[], a: number, b: number): number[] {
  const n = p.size ** 2;
  const out = [...s];
  [out[a], out[b], out[n + a], out[n + b]] = [s[b], s[a], s[n + b], s[n + a]];
  out[2 * n] = -1;
  return out;
}
export const turn = (p: Puzzle, s: number[], i: number): number[] => s.map((v, k) => (k === p.size ** 2 + i ? (v + 1) % 4 : k === s.length - 1 ? -1 : v));
/** Whether tiles are turned at all in this puzzle. */
export const turns = (p: Puzzle): boolean => p.start.slice(p.size ** 2, -1).some(Boolean);
