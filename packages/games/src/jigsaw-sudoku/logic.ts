import { shuffle, type Random } from '@gp/game-sdk';
import { beside, cellsOfRegions, giveCells, isConnected, linesOf, range, solutions, until, type Model } from '../puzzle/solver.ts';
import type { Level, Puzzle } from '../puzzle/types.ts';

export const LEVELS: Record<Level, { size: number; given: number }> = { easy: { size: 6, given: 14 }, medium: { size: 7, given: 16 }, hard: { size: 9, given: 26 } };

/** Starts from straight rows and trades cells between areas until they are crooked. */
export function shapes(size: number, random: Random): number[] {
  const region = Array.from({ length: size * size }, (_, i) => Math.floor(i / size));
  for (let done = 0, tries = 0; done < size * 7 && tries < 6000; tries++) {
    const a = Math.floor(random() * region.length);
    const [to] = shuffle(beside(a, size, size).map((i) => region[i]).filter((r) => r !== region[a]), random);
    if (to === undefined) continue;
    const from = region[a];
    const back = shuffle([...region.keys()].filter((i) => region[i] === to && beside(i, size, size).some((n) => region[n] === from && n !== a)), random)[0];
    if (back === undefined) continue;
    region[a] = to;
    region[back] = from;
    const areas = cellsOfRegions(region);
    if (isConnected(areas[to], size, size) && isConnected(areas[from], size, size)) done++;
    else [region[a], region[back]] = [from, to];
  }
  return region;
}
export const model = (size: number, region: number[]): Model => ({ domains: Array(size * size).fill(range(1, size)), different: [...linesOf(size), ...cellsOfRegions(region)] });

export function make(level: Level, random: Random): Puzzle {
  const { size, given } = LEVELS[level];
  return until(() => {
    const region = shapes(size, random);
    const solution = solutions(model(size, region), 1, random, 1500)?.[0];
    return solution ? { w: size, h: size, solution, region, given: giveCells(model(size, region), solution, random, given) } : null;
  });
}
