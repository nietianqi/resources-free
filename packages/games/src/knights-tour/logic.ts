import type { Random } from '@gp/game-sdk';
import type { Level } from '../sketch/sketch.ts';

export interface Puzzle { size: number; start: number }
export const LEVELS: Record<Level, number> = { easy: 5, medium: 6, hard: 8 };
const JUMPS = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]];
export const jumps = (size: number, i: number): number[] => JUMPS.flatMap(([dx, dy]) => {
  const [x, y] = [(i % size) + dx, Math.floor(i / size) + dy];
  return x < 0 || y < 0 || x >= size || y >= size ? [] : [y * size + x];
});
export function make(level: Level, random: Random): Puzzle {
  const size = LEVELS[level];
  const all = Array.from({ length: size * size }, (_, i) => i);
  // On a board with an odd number of squares a tour has to start on the colour that has one square more.
  const starts = size % 2 ? all.filter((i) => ((i % size) + Math.floor(i / size)) % 2 === 0) : all;
  return { size, start: starts[Math.floor(random() * starts.length)] };
}
export const solved = (p: Puzzle, s: number[]): boolean => s.length === p.size ** 2;
/** The rest of a tour from here, or null when none was found within the budget. */
export function finish(size: number, s: number[], budget = 20000): number[] | null {
  const used = new Set(s);
  const way: number[] = [];
  let steps = 0;
  const open = (i: number) => jumps(size, i).filter((n) => !used.has(n));
  const go = (at: number): boolean => {
    if (used.size === size * size) return true;
    if (++steps > budget) return false;
    // Squares with the fewest ways on come first.
    for (const { n } of open(at).map((n) => ({ n, k: open(n).length })).sort((a, b) => a.k - b.k)) {
      used.add(n);
      way.push(n);
      if (go(n)) return true;
      used.delete(way.pop()!);
    }
    return false;
  };
  return go(s.at(-1)!) ? way : null;
}
/** Jumps to a free square, or takes back everything after a square that was already visited. */
export function step(p: Puzzle, s: number[], to: number): number[] | null {
  const k = s.indexOf(to);
  if (k >= 0) return k === s.length - 1 ? null : s.slice(0, k + 1);
  return jumps(p.size, s.at(-1)!).includes(to) ? [...s, to] : null;
}
