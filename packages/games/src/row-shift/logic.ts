import type { Random } from '@gp/game-sdk';
import { until } from '../puzzle/solver.ts';
import type { Level } from '../sketch/sketch.ts';

/** Colours in rows. Rows and columns are pushed around the edge until every row has one colour. */
export interface Puzzle { size: number; start: number[]; way: [boolean, number, number][] }
export const LEVELS: Record<Level, { size: number; mix: number }> = { easy: { size: 3, mix: 4 }, medium: { size: 4, mix: 8 }, hard: { size: 5, mix: 16 } };
/** Pushes a row (or a column) by `by` squares to the right (or down). */
export function push(size: number, s: number[], row: boolean, line: number, by: number): number[] {
  const out = [...s];
  for (let k = 0; k < size; k++) {
    const to = (((k + by) % size) + size) % size;
    if (row) out[line * size + to] = s[line * size + k];
    else out[to * size + line] = s[k * size + line];
  }
  return out;
}
export const solved = (p: Puzzle, s: number[]): boolean => s.every((v, i) => v === s[i - (i % p.size)]);
export function make(level: Level, random: Random): Puzzle {
  const { size, mix } = LEVELS[level];
  return until(() => {
    let start = Array.from({ length: size * size }, (_, i) => Math.floor(i / size));
    const way: Puzzle['way'] = [];
    for (let k = 0; k < mix; k++) {
      // The first push of a sorted board has to be a column, and rows and columns take turns.
      const row = k % 2 === 1;
      const [line, by] = [Math.floor(random() * size), 1 + Math.floor(random() * (size - 1))];
      start = push(size, start, row, line, by);
      way.unshift([row, line, -by]);
    }
    const p = { size, start, way };
    const mixed = Array.from({ length: size }, (_, y) => new Set(start.slice(y * size, y * size + size)).size);
    return mixed.every((n) => n > 1) ? p : null;
  });
}
