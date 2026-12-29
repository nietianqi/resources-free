import type { Random } from '@gp/game-sdk';
import { isUnique, thin, until, type Check, type Model } from '../puzzle/solver.ts';
import type { Level } from '../sketch/sketch.ts';

/** 1 leans like \, 0 like /. The clue of a corner says how many lines touch it. */
export interface Puzzle { size: number; clue: (number | null)[]; solution: number[] }
export const LEVELS: Record<Level, { size: number; clues: number }> = { easy: { size: 5, clues: 18 }, medium: { size: 7, clues: 30 }, hard: { size: 9, clues: 46 } };
/** Squares around a corner, each with the value that makes its line touch the corner. */
export const touching = (size: number, i: number): [number, number][] => {
  const [x, y] = [i % (size + 1), Math.floor(i / (size + 1))];
  return ([[x - 1, y - 1, 1], [x, y - 1, 0], [x - 1, y, 0], [x, y, 1]] as const).flatMap(([a, b, v]) => (a < 0 || b < 0 || a >= size || b >= size ? [] : [[b * size + a, v] as [number, number]]));
};
/** Squares that are part of a closed ring. */
export function rings(size: number, s: ArrayLike<number>): number[] {
  const up = Array.from({ length: (size + 1) ** 2 }, (_, i) => i);
  const root = (i: number): number => (up[i] === i ? i : (up[i] = root(up[i])));
  const ends = (i: number): [number, number] => {
    const corner = Math.floor(i / size) * (size + 1) + (i % size);
    return s[i] === 1 ? [corner, corner + size + 2] : [corner + 1, corner + size + 1];
  };
  let closed = false;
  for (let i = 0; i < size * size; i++) {
    if (s[i] < 0) continue;
    const [a, b] = ends(i).map(root);
    if (a === b) closed = true;
    up[a] = b;
  }
  if (!closed) return [];
  // Loose ends are taken away until only the rings are left.
  let left = Array.from({ length: size * size }, (_, i) => i).filter((i) => s[i] >= 0);
  for (;;) {
    const times = new Map<number, number>();
    for (const i of left) for (const c of ends(i)) times.set(c, (times.get(c) ?? 0) + 1);
    const next = left.filter((i) => ends(i).every((c) => times.get(c)! > 1));
    if (next.length === left.length) return left;
    left = next;
  }
}
export const model = (size: number, clue: (number | null)[]): Model => ({
  domains: Array(size * size).fill(3),
  checks: [
    ...clue.flatMap((n, i): Check[] => {
      if (n === null) return [];
      const near = touching(size, i);
      return [{
        cells: near.map(([cell]) => cell),
        ok(s) {
          let [on, open] = [0, 0];
          for (const [cell, v] of near) if (s[cell] < 0) open++;
          else if (s[cell] === v) on++;
          return on <= n && on + open >= n;
        },
      }];
    }),
    { cells: Array.from({ length: size * size }, (_, i) => i), late: true, ok: (s) => !rings(size, s).length },
  ],
});
export function make(level: Level, random: Random): Puzzle {
  const { size, clues } = LEVELS[level];
  return until(() => {
    const solution: number[] = Array(size * size).fill(-1);
    for (let i = 0; i < size * size; i++) {
      solution[i] = random() < 0.5 ? 1 : 0;
      if (rings(size, solution).length) solution[i] = 1 - solution[i];
      if (rings(size, solution).length) return null;
    }
    const all = Array.from({ length: (size + 1) ** 2 }, (_, i) => touching(size, i).filter(([cell, v]) => solution[cell] === v).length);
    const show = (kept: number[]) => {
      const set = new Set(kept);
      return all.map((n, i) => (set.has(i) ? n : null));
    };
    const works = (kept: number[]) => isUnique(model(size, show(kept)), 40);
    if (!works([...all.keys()])) return null;
    return { size, clue: show(thin([...all.keys()], works, random, clues)), solution };
  });
}
export const solved = (p: Puzzle, s: number[]): boolean => s.every((v) => v >= 0) && !rings(p.size, s).length && p.clue.every((n, i) => n === null || touching(p.size, i).filter(([cell, v]) => s[cell] === v).length === n);
