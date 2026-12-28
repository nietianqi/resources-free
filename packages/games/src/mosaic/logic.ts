import type { Random } from '@gp/game-sdk';
import { around, countCheck, isUnique, thin, until, type Model } from '../puzzle/solver.ts';
import type { Level, Puzzle } from '../puzzle/types.ts';

export const LEVELS: Record<Level, { size: number; clues: number }> = { easy: { size: 7, clues: 30 }, medium: { size: 10, clues: 52 }, hard: { size: 12, clues: 68 } };

export const model = (size: number, clue: (string | null)[]): Model => ({
  domains: clue.map(() => 3),
  checks: clue.flatMap((text, i) => (text === null ? [] : [countCheck([i, ...around(i, size, size)], Number(text))])),
});
/** Random spots that are smoothed a little, so the picture has patches instead of noise. */
export function picture(size: number, random: Random): number[] {
  const noise = Array.from({ length: size * size }, () => (random() < 0.52 ? 1 : 0));
  return noise.map((v, i) => {
    const near = around(i, size, size);
    const share = near.reduce((sum, n) => sum + noise[n], 0) / near.length;
    return share > 0.62 ? 1 : share < 0.38 ? 0 : v;
  });
}
export function make(level: Level, random: Random): Puzzle {
  const { size, clues } = LEVELS[level];
  return until(() => {
    const solution = picture(size, random);
    const all = solution.map((v, i) => around(i, size, size).reduce((sum, n) => sum + solution[n], v));
    const show = (kept: number[]) => {
      const set = new Set(kept);
      return all.map((v, i) => (set.has(i) ? String(v) : null));
    };
    if (!isUnique(model(size, show([...all.keys()])), 5)) return null;
    // Only puzzles that hardly ever need a guess stay.
    const kept = thin([...all.keys()], (rest) => isUnique(model(size, show(rest)), 4), random, clues);
    return { w: size, h: size, solution, given: solution.map(() => -1), clue: show(kept) };
  });
}
