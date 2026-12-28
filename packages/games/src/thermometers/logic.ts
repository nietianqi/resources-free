import { shuffle, type Random } from '@gp/game-sdk';
import { beside, columnsOf, countCheck, giveCells, rowsOf, until, type Check, type Model } from '../puzzle/solver.ts';
import type { Level, Puzzle } from '../puzzle/types.ts';

export const LEVELS: Record<Level, { size: number; longest: number }> = { easy: { size: 5, longest: 4 }, medium: { size: 7, longest: 5 }, hard: { size: 9, longest: 7 } };
/** Tubes run from the bulb to the tip. */
export interface Thermometers extends Puzzle { tubes: number[][] }

export function model(size: number, tubes: number[][], top: number[], left: number[]): Model {
  const checks: Check[] = [...columnsOf(size, size).map((cells, i) => countCheck(cells, top[i])), ...rowsOf(size, size).map((cells, i) => countCheck(cells, left[i]))];
  for (const tube of tubes) tube.slice(1).forEach((b, k) => checks.push({ cells: [tube[k], b], ok: (v) => v[tube[k]] !== 0 || v[b] !== 1 }));
  return { domains: Array(size * size).fill(3), checks };
}
export function make(level: Level, random: Random): Thermometers {
  const { size, longest } = LEVELS[level];
  return until(() => {
    const free = new Set(shuffle([...Array(size * size).keys()], random));
    const tubes: number[][] = [];
    while (free.size) {
      // Cells with few ways out go first, so hardly any are left alone.
      const ways = (i: number) => beside(i, size, size).filter((n) => free.has(n));
      const start = [...free].sort((a, b) => ways(a).length - ways(b).length)[0];
      const tube = [start];
      free.delete(start);
      const target = 2 + Math.floor(random() * (longest - 1));
      while (tube.length < target) {
        const [next] = shuffle(ways(tube[tube.length - 1]), random);
        if (next === undefined) break;
        tube.push(next);
        free.delete(next);
      }
      if (tube.length === 1) return null;
      tubes.push(random() < 0.5 ? tube : tube.reverse());
    }
    const solution = Array<number>(size * size).fill(0);
    for (const tube of tubes) for (const i of tube.slice(0, Math.floor(random() * (tube.length + 1)))) solution[i] = 1;
    const sum = (cells: number[]) => cells.reduce((n, c) => n + solution[c], 0);
    const top = columnsOf(size, size).map(sum);
    const left = rowsOf(size, size).map(sum);
    const given = giveCells(model(size, tubes, top, left), solution, random, 0, 60);
    return given.filter((v) => v >= 0).length > size / 3 ? null : { w: size, h: size, solution, given, top, left, tubes };
  });
}
