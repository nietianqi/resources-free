import type { Random } from '@gp/game-sdk';
import { cellsOfRegions, columnsOf, countCheck, cutUp, giveCells, rowsOf, until, type Check, type Model } from '../puzzle/solver.ts';
import type { Level, Puzzle } from '../puzzle/types.ts';

export const LEVELS: Record<Level, { size: number; tank: number }> = { easy: { size: 6, tank: 6 }, medium: { size: 8, tank: 9 }, hard: { size: 10, tank: 11 } };

/** Water stands at one height in the whole tank: a wet cell makes everything beside it and below it wet. */
export function model(size: number, region: number[], top: number[], left: number[]): Model {
  const checks: Check[] = [...columnsOf(size, size).map((cells, i) => countCheck(cells, top[i])), ...rowsOf(size, size).map((cells, i) => countCheck(cells, left[i]))];
  for (const cells of cellsOfRegions(region)) for (const a of cells) for (const b of cells)
    if (a !== b && Math.floor(b / size) >= Math.floor(a / size)) checks.push({ cells: [a, b], ok: (v) => v[a] !== 1 || v[b] !== 0 });
  return { domains: region.map(() => 3), checks };
}
export function make(level: Level, random: Random): Puzzle {
  const { size, tank } = LEVELS[level];
  return until(() => {
    const region = cutUp(size, size, tank, random, 4);
    const solution = Array<number>(size * size).fill(0);
    for (const cells of cellsOfRegions(region)) {
      const rows = [...new Set(cells.map((i) => Math.floor(i / size)))].sort((a, b) => a - b);
      const from = Math.floor(random() * (rows.length + 1));
      for (const i of cells) if (Math.floor(i / size) >= (rows[from] ?? size)) solution[i] = 1;
    }
    const sum = (cells: number[]) => cells.reduce((n, c) => n + solution[c], 0);
    const top = columnsOf(size, size).map(sum);
    const left = rowsOf(size, size).map(sum);
    const given = giveCells(model(size, region, top, left), solution, random, 0, 60);
    return given.filter((v) => v >= 0).length > size / 3 ? null : { w: size, h: size, solution, given, region, top, left };
  });
}
