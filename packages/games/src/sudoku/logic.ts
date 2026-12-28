import { dailySeed, seeded, shuffle, type Random } from '@gp/game-sdk';

export type Grid = number[]; // 81 cells, 0 = empty
export type Level = 'easy' | 'medium' | 'hard';
export const GIVENS: Record<Level, number> = { easy: 42, medium: 34, hard: 28 };

const box = (i: number) => Math.floor(i / 27) * 3 + Math.floor((i % 9) / 3);
export const PEERS: number[][] = Array.from({ length: 81 }, (_, i) =>
  Array.from({ length: 81 }, (_, j) => j).filter(
    (j) => j !== i && (Math.floor(i / 9) === Math.floor(j / 9) || i % 9 === j % 9 || box(i) === box(j)),
  ));

/** Bit n is set when digit n still fits in the cell. */
function options(grid: Grid, cell: number): number {
  let mask = 0b1111111110;
  for (const peer of PEERS[cell]) mask &= ~(1 << grid[peer]);
  return mask;
}
const count = (mask: number) => {
  let n = 0;
  for (; mask; mask &= mask - 1) n++;
  return n;
};

/** Counts solutions up to `limit`, always branching on the most constrained cell. Fills `out` with the last one found. */
export function solve(grid: Grid, limit = 2, out?: Grid, random?: Random): number {
  const work = [...grid];
  let found = 0;
  const visit = (): boolean => {
    let cell = -1;
    let best = 0;
    let fewest = 10;
    for (let i = 0; i < 81; i++) {
      if (work[i]) continue;
      const mask = options(work, i);
      const n = count(mask);
      if (n < fewest) {
        cell = i;
        best = mask;
        fewest = n;
        if (n < 2) break;
      }
    }
    if (cell < 0) {
      found++;
      if (out) work.forEach((v, i) => (out[i] = v));
      return found >= limit;
    }
    const digits = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((d) => best & (1 << d));
    for (const digit of random ? shuffle(digits, random) : digits) {
      work[cell] = digit;
      if (visit()) return true;
    }
    work[cell] = 0;
    return false;
  };
  visit();
  return found;
}

export interface Puzzle { givens: Grid; solution: Grid }

/** Removes digits in random order while the solution stays unique. */
export function generate(level: Level, random: Random): Puzzle {
  const solution: Grid = Array(81).fill(0);
  solve(solution, 1, solution, random);
  const givens = [...solution];
  let left = 81;
  for (const cell of shuffle([...givens.keys()], random)) {
    if (left <= GIVENS[level]) break;
    const digit = givens[cell];
    givens[cell] = 0;
    if (solve(givens) === 1) left--;
    else givens[cell] = digit;
  }
  return { givens, solution };
}

export const conflicts = (grid: Grid): Set<number> =>
  new Set(grid.flatMap((v, i) => (v && PEERS[i].some((p) => grid[p] === v) ? [i] : [])));

/** Raise this when a change to generate, solve or shuffle alters the puzzles of past or coming days. */
export const DAILY_VERSION = 1;
export const dailyPuzzle = (date: string): Puzzle => generate('medium', seeded(dailySeed('sudoku', date, DAILY_VERSION)));
