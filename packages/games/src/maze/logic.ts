import { shuffle, type Random } from '@gp/game-sdk';
import { beside } from '../puzzle/solver.ts';
import { shortest, spread } from '../sketch/search.ts';
import type { Level } from '../sketch/sketch.ts';

/** `open` holds for each square whether the way right (1) and the way down (2) is free. */
export interface Puzzle { w: number; h: number; open: number[]; start: number; goal: number }
export const LEVELS: Record<Level, { w: number; h: number }> = { easy: { w: 10, h: 10 }, medium: { w: 17, h: 17 }, hard: { w: 25, h: 25 } };
export const free = (p: Pick<Puzzle, 'w' | 'open'>, a: number, b: number): boolean => {
  const [low, high] = a < b ? [a, b] : [b, a];
  return high === low + 1 && high % p.w !== 0 ? (p.open[low] & 1) > 0 : high === low + p.w ? (p.open[low] & 2) > 0 : false;
};
export const near = (p: Puzzle, at: number): number[] => beside(at, p.w, p.h).filter((n) => free(p, at, n));
export function make(level: Level, random: Random): Puzzle {
  const { w, h } = LEVELS[level];
  const open = Array<number>(w * h).fill(0);
  const seen = new Set([0]);
  const stack = [0];
  while (stack.length) {
    // Mostly on from the last square, now and then from an older one, which gives more side ways.
    const k = random() < 0.9 ? stack.length - 1 : Math.floor(random() * stack.length);
    const next = shuffle(beside(stack[k], w, h).filter((n) => !seen.has(n)), random)[0];
    if (next === undefined) {
      stack.splice(k, 1);
      continue;
    }
    const low = Math.min(stack[k], next);
    open[low] |= Math.abs(next - stack[k]) === 1 ? 1 : 2;
    seen.add(next);
    stack.push(next);
  }
  // Start and goal are the two ends of the longest way.
  const base = { w, h, open, start: 0, goal: 0 };
  const start = spread<number>(0, String, (s) => near(base, s)).at(-1)!.s;
  return { ...base, start, goal: spread(start, String, (s) => near(base, s)).at(-1)!.s };
}
export const solve = (p: Puzzle, at: number): number[] => shortest<number>(at, String, (s) => near(p, s), (s) => s === p.goal)!;
/** The state is the way so far. Going back shortens it. */
export const solved = (p: Puzzle, s: number[]): boolean => s.at(-1) === p.goal;
export const walk = (p: Puzzle, s: number[], to: number): number[] | null => {
  const k = s.indexOf(to);
  if (k >= 0) return k === s.length - 1 ? null : s.slice(0, k + 1);
  return near(p, s.at(-1)!).includes(to) ? [...s, to] : null;
};
