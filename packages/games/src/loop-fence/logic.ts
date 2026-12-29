import type { Random } from '@gp/game-sdk';
import { countCheck, thin, until } from '../puzzle/solver.ts';
import { loops, net, oneLoop, randomLoop, type Net } from '../sketch/edges.ts';
import type { Level } from '../sketch/sketch.ts';

export interface Puzzle { size: number; clue: (number | null)[]; solution: number[] }
export const LEVELS: Record<Level, { size: number; clues: number }> = { easy: { size: 5, clues: 16 }, medium: { size: 7, clues: 29 }, hard: { size: 9, clues: 46 } };
/** The four lines around a square. */
export const sides = (g: Net, i: number): number[] => {
  const cells = g.w - 1;
  const [x, y] = [i % cells, Math.floor(i / cells)];
  const lying = (g.w - 1) * g.h;
  return [y * cells + x, (y + 1) * cells + x, lying + y * g.w + x, lying + y * g.w + x + 1];
};
export const grid = (size: number): Net => net(size + 1, size + 1);
export const answers = (size: number, clue: (number | null)[], budget: number): number[][] | null => {
  const g = grid(size);
  return loops(g, clue.flatMap((n, i) => (n === null ? [] : [countCheck(sides(g, i), n)])), budget);
};
export function make(level: Level, random: Random): Puzzle {
  const { size, clues } = LEVELS[level];
  const g = grid(size);
  return until(() => {
    const solution = randomLoop(g, 0.5 + random() * 0.12, random);
    const all = Array.from({ length: size * size }, (_, i) => sides(g, i).reduce((sum, e) => sum + solution[e], 0));
    const show = (kept: number[]) => {
      const set = new Set(kept);
      return all.map((n, i) => (set.has(i) ? n : null));
    };
    const works = (kept: number[]) => answers(size, show(kept), 60)?.length === 1;
    if (!works([...all.keys()])) return null;
    return { size, clue: show(thin([...all.keys()], works, random, clues)), solution };
  });
}
export const solved = (p: Puzzle, s: number[]): boolean => {
  const g = grid(p.size);
  return oneLoop(g, s) && p.clue.every((n, i) => n === null || sides(g, i).filter((e) => s[e] === 1).length === n);
};
