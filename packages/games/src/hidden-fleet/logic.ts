import { shuffle, type Random } from '@gp/game-sdk';
import { around, columnsOf, countCheck, giveCells, rowsOf, until, type Check, type Model } from '../puzzle/solver.ts';
import type { Level, Puzzle } from '../puzzle/types.ts';

export const LEVELS: Record<Level, { size: number; ships: number[]; given: number }> = {
  easy: { size: 6, ships: [3, 2, 2, 1, 1, 1], given: 3 },
  medium: { size: 8, ships: [4, 3, 2, 2, 2, 1, 1, 1], given: 3 },
  hard: { size: 10, ships: [4, 3, 3, 2, 2, 2, 1, 1, 1, 1], given: 3 },
};
/** Lengths of the finished ships, longest first. A ship with an open cell at an end is left out. */
export function shipsIn(values: ArrayLike<number>, size: number, unfinished: number[] = []): number[] {
  const out: number[] = [];
  for (let i = 0; i < size * size; i++) {
    if (values[i] !== 1) continue;
    const x = i % size;
    const at = (c: number, inside: boolean) => (inside ? values[c] : 0);
    if (at(i - 1, x > 0) === 1 || at(i - size, i >= size) === 1) continue;
    const down = at(i + size, i < size * (size - 1)) === 1;
    const step = down ? size : 1;
    let length = 1;
    let end = i;
    while (at(end + step, down ? end < size * (size - 1) : end % size < size - 1) === 1) {
      end += step;
      length++;
    }
    const ends = [at(i - 1, x > 0), at(i + 1, x < size - 1), at(i - size, i >= size), at(i + size, i < size * (size - 1))];
    const open = length === 1 ? ends.some((v) => v < 0) : at(i - step, down ? i >= size : x > 0) < 0 || at(end + step, down ? end < size * (size - 1) : end % size < size - 1) < 0;
    (open ? unfinished : out).push(length);
  }
  return out.sort((a, b) => b - a);
}
export function model(size: number, ships: number[], top: number[], left: number[]): Model {
  const all = [...Array(size * size).keys()];
  const checks: Check[] = [...columnsOf(size, size).map((cells, i) => countCheck(cells, top[i])), ...rowsOf(size, size).map((cells, i) => countCheck(cells, left[i]))];
  // Ships do not touch, not even at a corner.
  for (const i of all) for (const n of [i + size - 1, i + size + 1]) if (n < size * size && Math.abs((n % size) - (i % size)) === 1) checks.push({ cells: [i, n], ok: (v) => v[i] !== 1 || v[n] !== 1 });
  const count = (n: number) => ships.filter((s) => s === n).length;
  checks.push({ cells: all, late: true, ok(v) {
    const open: number[] = [];
    const done = shipsIn(v, size, open);
    if (open.some((n) => n > ships[0])) return false;
    return new Set(done).size === [...new Set(done)].filter((n) => done.filter((d) => d === n).length <= count(n)).length && (all.some((i) => v[i] < 0) || done.length === ships.length);
  } });
  return { domains: all.map(() => 3), checks };
}
export function make(level: Level, random: Random): Puzzle {
  const { size, ships, given } = LEVELS[level];
  return until(() => {
    const solution = Array<number>(size * size).fill(0);
    for (const length of ships) {
      const spots = shuffle([...solution.keys()].flatMap((i) => [1, size].map((step) => Array.from({ length }, (_, k) => i + k * step))), random);
      const spot = spots.find((cells) => cells.every((c, k) => c < size * size && !solution[c] && around(c, size, size).every((n) => !solution[n]) && (cells[1] === cells[0] + size || Math.floor(c / size) === Math.floor(cells[0] / size) || !k)));
      if (!spot) return null;
      for (const c of spot) solution[c] = 1;
    }
    const sum = (cells: number[]) => cells.reduce((n, c) => n + solution[c], 0);
    const top = columnsOf(size, size).map(sum);
    const left = rowsOf(size, size).map(sum);
    return { w: size, h: size, solution, given: giveCells(model(size, ships, top, left), solution, random, given, 200), top, left };
  });
}
