import type { Random } from '@gp/game-sdk';
import { around, cellsOfRegions, cutUp, giveCells, range, solutions, until, type Check, type Model } from '../puzzle/solver.ts';
import type { Level, Puzzle } from '../puzzle/types.ts';

export const LEVELS: Record<Level, { size: number; given: number }> = { easy: { size: 5, given: 7 }, medium: { size: 6, given: 9 }, hard: { size: 7, given: 9 } };

/** A block of n cells holds 1 to n. Equal numbers never touch, not even at a corner. */
export function model(size: number, region: number[]): Model {
  const blocks = cellsOfRegions(region);
  const checks: Check[] = [];
  for (const i of region.keys()) for (const n of around(i, size, size)) if (n > i && region[n] !== region[i]) checks.push({ cells: [i, n], ok: (v) => v[i] < 0 || v[i] !== v[n] });
  return { domains: region.map((r) => range(1, blocks[r].length)), different: blocks, checks };
}
export function make(level: Level, random: Random): Puzzle {
  const { size, given } = LEVELS[level];
  return until(() => {
    const region = cutUp(size, size, 5, random, 3);
    if (cellsOfRegions(region).filter((cells) => cells.length === 1).length > size / 3) return null;
    const solution = solutions(model(size, region), 1, random, 1500)?.[0];
    return solution ? { w: size, h: size, solution, region, given: giveCells(model(size, region), solution, random, given) } : null;
  });
}
