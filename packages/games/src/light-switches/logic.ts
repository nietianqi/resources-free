import type { Random } from '@gp/game-sdk';
import { beside, until } from '../puzzle/solver.ts';
import type { Level } from '../sketch/sketch.ts';

/** 1 is a light that is on. All have to go out. */
export interface Puzzle { size: number; start: number[]; steps: number }
export const LEVELS: Record<Level, { size: number; presses: number }> = { easy: { size: 3, presses: 4 }, medium: { size: 5, presses: 8 }, hard: { size: 6, presses: 16 } };
export const press = (size: number, s: number[], i: number): number[] => {
  const near = new Set([i, ...beside(i, size, size)]);
  return s.map((v, k) => (near.has(k) ? 1 - v : v));
};
/** The buttons that switch everything off, as few as possible, or null. */
export function solve(size: number, s: number[]): number[] | null {
  const n = size * size;
  // One equation for each light: the presses around it have to add up to its state.
  const rows = s.map((v, i) => {
    const row = Array<number>(n + 1).fill(0);
    for (const k of [i, ...beside(i, size, size)]) row[k] = 1;
    row[n] = v;
    return row;
  });
  const lead: number[] = [];
  let r = 0;
  for (let c = 0; c < n && r < n; c++) {
    const k = rows.findIndex((row, i) => i >= r && row[c]);
    if (k < 0) continue;
    [rows[r], rows[k]] = [rows[k], rows[r]];
    rows.forEach((row, i) => {
      if (i !== r && row[c]) for (let x = c; x <= n; x++) row[x] ^= rows[r][x];
    });
    lead.push(c);
    r++;
  }
  if (rows.slice(r).some((row) => row[n])) return null;
  const free = Array.from({ length: n }, (_, c) => c).filter((c) => !lead.includes(c));
  let best: number[] | null = null;
  for (let mask = 0; mask < 1 << free.length; mask++) {
    const x = Array<number>(n).fill(0);
    free.forEach((c, k) => (x[c] = (mask >> k) & 1));
    lead.forEach((c, k) => (x[c] = free.reduce((sum, f) => sum ^ (rows[k][f] & x[f]), rows[k][n])));
    const list = x.flatMap((v, i) => (v ? [i] : []));
    if (!best || list.length < best.length) best = list;
  }
  return best;
}
export function make(level: Level, random: Random): Puzzle {
  const { size, presses } = LEVELS[level];
  return until(() => {
    let start = Array<number>(size * size).fill(0);
    for (let k = 0; k < presses * 2; k++) start = press(size, start, Math.floor(random() * size * size));
    const steps = solve(size, start)!.length;
    return steps >= presses - 1 && steps <= presses + 2 ? { size, start, steps } : null;
  });
}
export const solved = (_: Puzzle, s: number[]): boolean => !s.includes(1);
