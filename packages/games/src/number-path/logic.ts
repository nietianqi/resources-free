import { type Random } from '@gp/game-sdk';
import { around, thin } from '../puzzle/solver.ts';
import type { Level, Puzzle } from '../puzzle/types.ts';

export const LEVELS: Record<Level, { size: number; given: number }> = { easy: { size: 5, given: 9 }, medium: { size: 6, given: 11 }, hard: { size: 7, given: 13 } };

/** A path over all cells: start with a snake, then keep turning its ends around. */
export function walk(size: number, random: Random): number[] {
  let path = Array.from({ length: size * size }, (_, i) => {
    const y = Math.floor(i / size);
    return y * size + (y % 2 ? size - 1 - (i % size) : i % size);
  });
  for (let n = 0; n < size * size * 14; n++) {
    if (random() < 0.5) path = path.reverse();
    const near = around(path[0], size, size);
    const at = path.indexOf(near[Math.floor(random() * near.length)]);
    if (at > 1) path = [...path.slice(0, at).reverse(), ...path.slice(at)];
  }
  return path;
}
/** Counts the ways to complete the path, up to `limit`. Returns null when it takes too long to tell. */
export function countPaths(size: number, given: number[], limit = 2, budget = 6000): number | null {
  const last = size * size;
  const where = new Map<number, number>();
  given.forEach((v, i) => v > 0 && where.set(v, i));
  const fixed = [...where.keys()].sort((a, b) => a - b);
  const used = given.map((v) => v > 0);
  const steps = (a: number, b: number) => Math.max(Math.abs((a % size) - (b % size)), Math.abs(Math.floor(a / size) - Math.floor(b / size)));
  let found = 0;
  let nodes = 0;
  const go = (cell: number, value: number): void => {
    if (found >= limit || nodes > budget) return;
    nodes++;
    if (value === last) {
      found++;
      return;
    }
    const target = fixed.find((v) => v > value);
    if (target !== undefined && steps(cell, where.get(target)!) > target - value) return;
    if (target === value + 1) return go(where.get(target)!, target);
    for (const next of around(cell, size, size)) {
      if (used[next]) continue;
      used[next] = true;
      go(next, value + 1);
      used[next] = false;
    }
  };
  go(where.get(1)!, 1);
  return nodes > budget && found < limit ? null : found;
}
export function make(level: Level, random: Random): Puzzle {
  const { size, given } = LEVELS[level];
  const path = walk(size, random);
  const solution = Array<number>(size * size);
  path.forEach((cell, i) => (solution[cell] = i + 1));
  const show = (kept: number[]) => solution.map((v) => (v === 1 || v === size * size || kept.includes(v) ? v : -1));
  const kept = thin(solution.filter((v) => v > 1 && v < size * size), (rest) => countPaths(size, show(rest)) === 1, random, given - 2);
  return { w: size, h: size, solution, given: show(kept) };
}
