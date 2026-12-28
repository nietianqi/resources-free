import type { Random } from '@gp/game-sdk';

export const SIZE = 8;
export const KINDS = 6;
export interface Gem { id: number; kind: number }
export type Grid = (Gem | null)[]; // row by row from the top

let nextId = 1;
const gem = (random: Random): Gem => ({ id: nextId++, kind: Math.floor(random() * KINDS) });

/** Runs of three or more, each as a list of cells. */
export function runs(grid: Grid): number[][] {
  const out: number[][] = [];
  for (const [step, lineStep] of [[1, SIZE], [SIZE, 1]])
    for (let line = 0; line < SIZE; line++) {
      let run: number[] = [];
      for (let i = 0; i <= SIZE; i++) {
        const cell = line * lineStep + i * step;
        const kind = i < SIZE ? grid[cell]?.kind : undefined;
        if (run.length && kind !== undefined && kind === grid[run[0]]?.kind) run.push(cell);
        else {
          if (run.length >= 3) out.push(run);
          run = kind === undefined ? [] : [cell];
        }
      }
    }
  return out;
}

export const adjacent = (a: number, b: number): boolean =>
  Math.abs((a % SIZE) - (b % SIZE)) + Math.abs(Math.floor(a / SIZE) - Math.floor(b / SIZE)) === 1;

export function swapped(grid: Grid, a: number, b: number): Grid {
  const next = [...grid];
  [next[a], next[b]] = [next[b], next[a]];
  return next;
}

export function findMove(grid: Grid): [number, number] | null {
  for (let i = 0; i < grid.length; i++)
    for (const j of [i + 1, i + SIZE])
      if (j < grid.length && adjacent(i, j) && runs(swapped(grid, i, j)).length) return [i, j];
  return null;
}

/** A full board with no ready-made runs and at least one possible move. */
export function create(random: Random): Grid {
  for (;;) {
    const grid: Grid = [];
    for (let i = 0; i < SIZE * SIZE; i++) {
      let g = gem(random);
      while (
        (i % SIZE > 1 && grid[i - 1]!.kind === g.kind && grid[i - 2]!.kind === g.kind) ||
        (i >= SIZE * 2 && grid[i - SIZE]!.kind === g.kind && grid[i - SIZE * 2]!.kind === g.kind)
      )
        g = gem(random);
      grid.push(g);
    }
    if (findMove(grid)) return grid;
  }
}

/** Longer runs are worth more, and so is every further step of a chain. */
export const points = (matches: number[][], chain: number): number =>
  matches.reduce((sum, run) => sum + [30, 60, 100][Math.min(run.length, 5) - 3], 0) * chain;

/** Drops gems into the gaps and fills up from above. */
export function refill(grid: Grid, random: Random): Grid {
  const next: Grid = Array(SIZE * SIZE).fill(null);
  for (let x = 0; x < SIZE; x++) {
    let y = SIZE - 1;
    for (let from = SIZE - 1; from >= 0; from--) {
      const g = grid[from * SIZE + x];
      if (g) next[y-- * SIZE + x] = g;
    }
    for (; y >= 0; y--) next[y * SIZE + x] = gem(random);
  }
  return next;
}

export const MOVES = 24;
export const goalFor = (level: number): number => 900 + (level - 1) * 250;
