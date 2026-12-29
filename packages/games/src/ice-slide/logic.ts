import type { Random } from '@gp/game-sdk';
import { until } from '../puzzle/solver.ts';
import { shortest, spread } from '../sketch/search.ts';
import type { Level } from '../sketch/sketch.ts';

export interface Puzzle { size: number; rocks: number[]; start: number; goal: number; steps: number }
export const LEVELS: Record<Level, { size: number; rocks: number; steps: [number, number] }> = { easy: { size: 8, rocks: 10, steps: [5, 7] }, medium: { size: 11, rocks: 20, steps: [8, 11] }, hard: { size: 14, rocks: 34, steps: [12, 30] } };
export const STEPS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
/** Slides until a rock or the edge is in the way, or the goal is reached. */
export function slide(p: Pick<Puzzle, 'size' | 'rocks' | 'goal'>, from: number, dir: number): number {
  const [dx, dy] = STEPS[dir];
  let at = from;
  for (;;) {
    const [x, y] = [(at % p.size) + dx, Math.floor(at / p.size) + dy];
    const to = y * p.size + x;
    if (x < 0 || y < 0 || x >= p.size || y >= p.size || p.rocks.includes(to)) return at;
    at = to;
    if (at === p.goal) return at;
  }
}
const next = (p: Pick<Puzzle, 'size' | 'rocks' | 'goal'>) => (at: number): number[] => (at === p.goal ? [] : [0, 1, 2, 3].map((dir) => slide(p, at, dir)).filter((to) => to !== at));
export const solve = (p: Puzzle, at: number): number[] | null => shortest(at, String, next(p), (s) => s === p.goal);
export function make(level: Level, random: Random): Puzzle {
  const { size, rocks: n, steps } = LEVELS[level];
  const pick = () => Math.floor(random() * size * size);
  return until(() => {
    const set = new Set<number>();
    while (set.size < n) set.add(pick());
    const rocks = [...set];
    let start = pick();
    while (set.has(start)) start = pick();
    // The goal is a place where the sled comes to rest, as far away as possible.
    const reached = spread(start, String, next({ size, rocks, goal: -1 }));
    const far = reached.at(-1)!;
    if (far.steps < steps[0]) return null;
    const p = { size, rocks, start, goal: far.s, steps: 0 };
    const way = solve(p, start);
    // No dead ends: from every place that can be reached, the goal can still be reached.
    if (!way || way.length < steps[0] || way.length > steps[1] || spread(start, String, next(p)).some(({ s }) => !solve(p, s))) return null;
    return { ...p, steps: way.length };
  }, 20000);
}
/** The state is the way so far. */
export const solved = (p: Puzzle, s: number[]): boolean => s.at(-1) === p.goal;
export const go = (p: Puzzle, s: number[], dir: number): number[] | null => {
  const to = slide(p, s.at(-1)!, dir);
  return to === s.at(-1) ? null : [...s, to];
};
