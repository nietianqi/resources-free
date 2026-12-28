import type { Random } from '@gp/game-sdk';
import { countCheck, giveCells, linesOf, solutions, type Check, type Model } from '../puzzle/solver.ts';
import type { Level, Puzzle } from '../puzzle/types.ts';

export const LEVELS: Record<Level, { size: number; given: number }> = { easy: { size: 6, given: 14 }, medium: { size: 8, given: 20 }, hard: { size: 10, given: 28 } };
/** The digits are 0 and 1. */
export const model = (size: number): Model => ({
  domains: Array(size * size).fill(3),
  checks: linesOf(size).flatMap((line): Check[] => [
    countCheck(line, size / 2),
    ...line.slice(2).map((c, i): Check => ({ cells: [line[i], line[i + 1], c], ok: (v) => v[c] < 0 || v[c] !== v[line[i]] || v[c] !== v[line[i + 1]] })),
  ]),
});
export function make(level: Level, random: Random): Puzzle {
  const { size, given } = LEVELS[level];
  const [solution] = solutions(model(size), 1, random, 100_000)!;
  return { w: size, h: size, solution, given: giveCells(model(size), solution, random, given) };
}
