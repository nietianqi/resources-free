import type { Random } from '@gp/game-sdk';
import { cellsOfRegions, cutUp, giveCells, linesOf, range, solutions, until, type Check, type Model } from '../puzzle/solver.ts';
import type { Level, Puzzle } from '../puzzle/types.ts';

export const LEVELS: Record<Level, { size: number; boxW: number; boxH: number; cage: number; given: number }> = {
  easy: { size: 6, boxW: 3, boxH: 2, cage: 3, given: 4 },
  medium: { size: 9, boxW: 3, boxH: 3, cage: 3, given: 12 },
  hard: { size: 9, boxW: 3, boxH: 3, cage: 4, given: 4 },
};
/** The digits of a cage differ and add up to its sum. */
export const sumCheck = (cells: number[], sum: number, size: number): Check => ({
  cells,
  ok(values) {
    let used = 0;
    let total = 0;
    let open = 0;
    for (const cell of cells) {
      const v = values[cell];
      if (v < 0) open++;
      else if (used & (1 << v)) return false;
      else {
        used |= 1 << v;
        total += v;
      }
    }
    if (!open) return total === sum;
    let low = total;
    let high = total;
    for (let v = 1, n = open; n && v <= size; v++) if (!(used & (1 << v))) [low, n] = [low + v, n - 1];
    for (let v = size, n = open; n && v; v--) if (!(used & (1 << v))) [high, n] = [high + v, n - 1];
    return low <= sum && sum <= high;
  },
});
export function boxes(size: number, boxW: number, boxH: number): number[][] {
  return cellsOfRegions(Array.from({ length: size * size }, (_, i) => Math.floor(Math.floor(i / size) / boxH) * (size / boxW) + Math.floor((i % size) / boxW)));
}
export function model(level: Level, region: number[], sums: number[]): Model {
  const { size, boxW, boxH } = LEVELS[level];
  return {
    domains: Array(size * size).fill(range(1, size)),
    different: [...linesOf(size), ...boxes(size, boxW, boxH)],
    checks: cellsOfRegions(region).map((cells, r) => sumCheck(cells, sums[r], size)),
  };
}
export function make(level: Level, random: Random): Puzzle {
  const { size, cage, given } = LEVELS[level];
  const [solution] = solutions({ ...model(level, [], []) }, 1, random)!;
  const { region, sums } = until(() => {
    const region = cutUp(size, size, cage, random);
    const cages = cellsOfRegions(region);
    if (cages.some((cells) => new Set(cells.map((i) => solution[i])).size < cells.length)) {
      // Split a cage that would hold a digit twice.
      let next = cages.length;
      for (const cells of cages) {
        const seen = new Set<number>();
        for (const i of cells) {
          if (seen.has(solution[i])) region[i] = next++;
          seen.add(solution[i]);
        }
      }
    }
    return { region, sums: cellsOfRegions(region).map((cells) => cells.reduce((sum, i) => sum + solution[i], 0)) };
  });
  const corner = Array<string | null>(size * size).fill(null);
  cellsOfRegions(region).forEach((cells, r) => (corner[cells[0]] = String(sums[r])));
  return { w: size, h: size, solution, given: giveCells(model(level, region, sums), solution, random, given), region, corner };
}
