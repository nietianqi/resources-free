import type { Random } from '@gp/game-sdk';
import { giveCells, isConnected, range, solutions, until, type Model } from '../puzzle/solver.ts';
import type { Level, Puzzle } from '../puzzle/types.ts';
import { sumCheck } from '../killer-sudoku/logic.ts';

export const LEVELS: Record<Level, { size: number; black: number; longest: number }> = { easy: { size: 6, black: 0.3, longest: 3 }, medium: { size: 7, black: 0.26, longest: 4 }, hard: { size: 9, black: 0.24, longest: 5 } };
export interface Run { cells: number[]; down: boolean; head: number }

/** All unbroken lines of white cells. `head` is the black cell in front. */
export function runsOf(size: number, black: boolean[]): Run[] {
  const runs: Run[] = [];
  for (const down of [false, true]) for (let line = 0; line < size; line++) {
    let run: Run | null = null;
    for (let k = 0; k < size; k++) {
      const i = down ? k * size + line : line * size + k;
      if (black[i]) run = null;
      else if (run) run.cells.push(i);
      else runs.push((run = { cells: [i], down, head: i - (down ? size : 1) }));
    }
  }
  return runs;
}
function layout(size: number, share: number, longest: number, random: Random): boolean[] | null {
  const black = Array.from({ length: size * size }, (_, i) => i < size || i % size === 0);
  const inner = size - 1;
  for (let y = 0; y < inner; y++) for (let x = 0; x < inner; x++) if (random() < share / 2) {
    black[(y + 1) * size + x + 1] = true;
    black[(inner - y) * size + inner - x] = true;
  }
  // Break long runs and close cells that stand alone in a line.
  for (let n = 0; n < 60; n++) {
    const bad = runsOf(size, black).find(({ cells }) => cells.length < 2 || cells.length > longest);
    if (!bad) break;
    black[bad.cells.length < 2 ? bad.cells[0] : bad.cells[1 + Math.floor(random() * (bad.cells.length - 1))]] = true;
  }
  const white = [...black.keys()].filter((i) => !black[i]);
  const runs = runsOf(size, black);
  if (runs.some(({ cells }) => cells.length < 2 || cells.length > longest)) return null;
  if (white.length < inner * inner * 0.52 || !isConnected(white, size, size)) return null;
  return black;
}
export const model = (black: boolean[], runs: Run[], sums: number[]): Model => ({
  domains: black.map((b) => (b ? 1 : range(1, 9))),
  different: runs.map((run) => run.cells),
  checks: runs.flatMap((run, i) => (sums.length ? [sumCheck(run.cells, sums[i], 9)] : [])),
});
export function make(level: Level, random: Random): Puzzle {
  const { size, black: share, longest } = LEVELS[level];
  return until(() => {
    const black = layout(size, share, longest, random);
    if (!black) return null;
    const runs = runsOf(size, black);
    const solution = solutions(model(black, runs, []), 1, random)?.[0];
    if (!solution) return null;
    const sums = runs.map((run) => run.cells.reduce((sum, i) => sum + solution[i], 0));
    const given = giveCells(model(black, runs, sums), solution, random, 0, 400);
    if (given.filter((v) => v >= 0).length > size) return null;
    const wall = black.map((b, i) => {
      if (!b) return null;
      const sum = (down: boolean) => {
        const at = runs.findIndex((run) => run.head === i && run.down === down);
        return at < 0 ? '' : String(sums[at]);
      };
      return `${sum(true)}\\${sum(false)}`;
    });
    return { w: size, h: size, solution, given, wall };
  });
}
