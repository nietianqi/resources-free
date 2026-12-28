import type { Random } from '@gp/game-sdk';
import { columnsOf, giveCells, isUnique, linesOf, range, rowsOf, solutions, thin, withGiven, type Check, type Model } from '../puzzle/solver.ts';
import type { Level, Puzzle } from '../puzzle/types.ts';

export const LEVELS: Record<Level, { size: number; clues: number; given: number }> = { easy: { size: 4, clues: 16, given: 1 }, medium: { size: 5, clues: 14, given: 1 }, hard: { size: 6, clues: 16, given: 1 } };

/** How many towers can be seen from the near end of a line. */
export function visible(line: number[]): number {
  let top = 0;
  return line.filter((v) => v > top && (top = v)).length;
}
export const viewCheck = (cells: number[], clue: number): Check => ({
  cells,
  ok(values) {
    let top = 0;
    let seen = 0;
    for (const cell of cells) {
      const v = values[cell];
      if (v < 0) return seen <= clue && seen + (cells.length - top) >= clue && !(top === cells.length && seen !== clue);
      if (v > top) {
        top = v;
        seen++;
      }
    }
    return seen === clue;
  },
});
/** Clues run along the top, the left, the right and the bottom. */
export const views = (size: number): number[][] => [...columnsOf(size, size), ...rowsOf(size, size), ...rowsOf(size, size).map((r) => r.reverse()), ...columnsOf(size, size).map((c) => c.reverse())];
export const model = (size: number, clues: (number | null)[]): Model => ({
  domains: Array(size * size).fill(range(1, size)),
  different: linesOf(size),
  checks: views(size).flatMap((cells, i) => (clues[i] == null ? [] : [viewCheck(cells, clues[i]!)])),
});
export function make(level: Level, random: Random): Puzzle {
  const { size, clues, given: least } = LEVELS[level];
  const [solution] = solutions(model(size, []), 1, random)!;
  const all = views(size).map((cells) => visible(cells.map((i) => solution[i])));
  const some = (kept: number[]) => all.map((v, i) => (kept.includes(i) ? v : null));
  const given = giveCells(model(size, all), solution, random, least);
  const shown = some(thin([...all.keys()], (rest) => isUnique(withGiven(model(size, some(rest)), given), 600), random, clues));
  const side = (n: number) => shown.slice(n * size, (n + 1) * size);
  return { w: size, h: size, solution, given, top: side(0), left: side(1), right: side(2), bottom: side(3) };
}
