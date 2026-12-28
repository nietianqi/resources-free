import type { Random } from '@gp/game-sdk';

export type Level = 'easy' | 'medium' | 'hard';
/** Side of the board, number of colors, and moves granted on top of what the solver needs. */
export const LEVELS: Record<Level, { size: number; colors: number; spare: number }> = {
  easy: { size: 8, colors: 5, spare: 4 },
  medium: { size: 12, colors: 6, spare: 3 },
  hard: { size: 16, colors: 6, spare: 1 },
};
export type Grid = number[];
/** Cells joined to the top left corner in one color. */
export function area(grid: Grid, size: number): Set<number> {
  const found = new Set([0]);
  for (const cell of found) for (const next of [cell - size, cell + size, cell % size ? cell - 1 : -1, cell % size < size - 1 ? cell + 1 : -1])
    if (next >= 0 && next < grid.length && grid[next] === grid[0]) found.add(next);
  return found;
}
export function flood(grid: Grid, size: number, color: number): Grid {
  const mine = area(grid, size);
  return grid.map((old, cell) => (mine.has(cell) ? color : old));
}
export const isDone = (grid: Grid): boolean => grid.every((color) => color === grid[0]);
/** Always takes the color that wins the most cells, looking two moves ahead. */
export function solve(start: Grid, size: number, colors: number): number[] {
  const steps: number[] = [];
  let grid = start;
  const gain = (g: Grid) => area(g, size).size;
  while (!isDone(grid)) {
    let best = { color: -1, value: -1 };
    for (let color = 0; color < colors; color++) {
      if (color === grid[0]) continue;
      const next = flood(grid, size, color);
      const now = gain(next);
      if (now === gain(grid)) continue;
      let value = isDone(next) ? 1e6 : now;
      if (!isDone(next)) for (let after = 0; after < colors; after++) if (after !== color) value = Math.max(value, now * 0.01 + gain(flood(next, size, after)));
      if (value > best.value) best = { color, value };
    }
    steps.push(best.color);
    grid = flood(grid, size, best.color);
  }
  return steps;
}
export function makeGame(level: Level, random: Random): { grid: Grid; limit: number } {
  const { size, colors, spare } = LEVELS[level];
  const grid = Array.from({ length: size * size }, () => Math.floor(random() * colors));
  return { grid, limit: solve(grid, size, colors).length + spare };
}
