import { shuffle, type Random } from '@gp/game-sdk';
import { beside, giveCells, linesOf, range, solutions, type Check, type Model } from '../puzzle/solver.ts';
import type { Level, Puzzle } from '../puzzle/types.ts';

export const LEVELS: Record<Level, { size: number; signs: number; given: number }> = { easy: { size: 4, signs: 6, given: 2 }, medium: { size: 5, signs: 12, given: 2 }, hard: { size: 6, signs: 19, given: 2 } };

export const lessCheck = (a: number, b: number, size: number): Check => ({
  cells: [a, b],
  ok: (v) => (v[a] >= 0 && v[b] >= 0 ? v[a] < v[b] : v[a] >= 0 ? v[a] < size : v[b] < 0 || v[b] > 1),
});
export const model = (size: number, less: [number, number][]): Model => ({ domains: Array(size * size).fill(range(1, size)), different: linesOf(size), checks: less.map(([a, b]) => lessCheck(a, b, size)) });

export function make(level: Level, random: Random): Puzzle {
  const { size, signs, given } = LEVELS[level];
  const [solution] = solutions(model(size, []), 1, random)!;
  const pairs = solution.flatMap((_, i) => beside(i, size, size).filter((n) => solution[i] < solution[n]).map((n): [number, number] => [i, n]));
  const less = shuffle(pairs, random).slice(0, signs);
  return { w: size, h: size, solution, less, given: giveCells(model(size, less), solution, random, given) };
}
