import { shuffle, type Random } from '@gp/game-sdk';
import { until } from '../puzzle/solver.ts';
import type { Level } from '../sketch/sketch.ts';

export type Box = [x: number, y: number, w: number, h: number];
export interface Clue { x: number; y: number; n: number }
export interface Puzzle { size: number; clues: Clue[]; solution: Box[] }
export const LEVELS: Record<Level, { size: number; largest: number }> = { easy: { size: 6, largest: 6 }, medium: { size: 8, largest: 9 }, hard: { size: 10, largest: 12 } };
export const covers = ([x, y, w, h]: Box, a: number, b: number): boolean => a >= x && b >= y && a < x + w && b < y + h;
export const meet = (a: Box, b: Box): boolean => a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3];

/** Counts the ways to cut up the board, but stops at `limit`. */
export function count(size: number, clues: Clue[], limit = 2): number {
  const choices = clues.map((clue) => {
    const out: Box[] = [];
    for (let w = 1; w <= clue.n; w++) {
      if (clue.n % w) continue;
      const h = clue.n / w;
      for (let x = Math.max(0, clue.x - w + 1); x <= Math.min(clue.x, size - w); x++) for (let y = Math.max(0, clue.y - h + 1); y <= Math.min(clue.y, size - h); y++)
        if (clues.every((c) => c === clue || !covers([x, y, w, h], c.x, c.y))) out.push([x, y, w, h]);
    }
    return out;
  });
  let found = 0;
  let steps = 0;
  const go = (left: Box[][], placed: Box[]): void => {
    if (++steps > 4000) found = limit;
    if (found >= limit) return;
    if (!left.length) {
      found++;
      return;
    }
    // Each open square needs a rectangle that reaches it.
    let best: { box: Box; from: Box[] }[] | null = null;
    for (let i = 0; i < size * size; i++) {
      const [x, y] = [i % size, Math.floor(i / size)];
      if (placed.some((box) => covers(box, x, y))) continue;
      const fits = left.flatMap((from) => from.filter((box) => covers(box, x, y)).map((box) => ({ box, from })));
      if (!fits.length) return;
      if (!best || fits.length < best.length) best = fits;
      if (best.length === 1) break;
    }
    for (const { box, from } of best!) go(left.filter((list) => list !== from).map((list) => list.filter((b) => !meet(b, box))), [...placed, box]);
  };
  go(choices, []);
  return found;
}
export function make(level: Level, random: Random): Puzzle {
  const { size, largest } = LEVELS[level];
  return until(() => {
    const taken = Array<boolean>(size * size).fill(false);
    const solution: Box[] = [];
    for (let i = 0; i < size * size; i++) {
      if (taken[i]) continue;
      const [x, y] = [i % size, Math.floor(i / size)];
      let room = 0;
      while (x + room < size && !taken[i + room]) room++;
      const shapes: [number, number][] = [];
      for (let w = 1; w <= room; w++) for (let h = 1; h <= size - y; h++) if (w * h > 1 && w * h <= largest) shapes.push([w, h]);
      if (!shapes.length) return null;
      const [w, h] = shuffle(shapes, random).sort((a, b) => (random() < 0.6 ? b[0] * b[1] - a[0] * a[1] : 0))[0];
      for (let a = 0; a < w; a++) for (let b = 0; b < h; b++) taken[i + a + b * size] = true;
      solution.push([x, y, w, h]);
    }
    for (let n = 0; n < 12; n++) {
      const clues = solution.map(([x, y, w, h]) => ({ x: x + Math.floor(random() * w), y: y + Math.floor(random() * h), n: w * h }));
      if (count(size, clues) === 1) return { size, clues, solution };
    }
    return null;
  });
}
export const boxes = (s: number[]): Box[] => Array.from({ length: s.length / 4 }, (_, i) => s.slice(i * 4, i * 4 + 4) as Box);
/** A room is right when it holds one number that is its size. */
export const right = (p: Puzzle, box: Box): boolean => {
  const inside = p.clues.filter((c) => covers(box, c.x, c.y));
  return inside.length === 1 && inside[0].n === box[2] * box[3];
};
export const solved = (p: Puzzle, s: number[]): boolean => {
  const list = boxes(s);
  return list.every((box) => right(p, box)) && list.reduce((sum, [, , w, h]) => sum + w * h, 0) === p.size ** 2;
};
/** Puts a room on the board and removes the ones it touches. */
export const place = (s: number[], box: Box): number[] => [...boxes(s).filter((b) => !meet(b, box)), box].flat();
