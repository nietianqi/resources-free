import { shuffle, type Random } from '@gp/game-sdk';
import { beside, until } from '../puzzle/solver.ts';
import type { Level } from '../sketch/sketch.ts';

/** An arrow is a chain of squares, head first. It leaves the way its head points. The state is 1 for each arrow still there, and at the end the number of mistakes. */
export interface Puzzle { size: number; arrows: number[][] }
export const LEVELS: Record<Level, { size: number; longest: number; fill: number }> = { easy: { size: 7, longest: 5, fill: 0.72 }, medium: { size: 10, longest: 7, fill: 0.78 }, hard: { size: 14, longest: 9, fill: 0.8 } };
/** The squares in front of a head, up to the edge. */
export function ahead(size: number, arrow: number[]): number[] {
  const [head, neck] = arrow;
  const [dx, dy] = [(head % size) - (neck % size), Math.floor(head / size) - Math.floor(neck / size)];
  const out: number[] = [];
  let [x, y] = [(head % size) + dx, Math.floor(head / size) + dy];
  while (x >= 0 && y >= 0 && x < size && y < size) {
    out.push(y * size + x);
    [x, y] = [x + dx, y + dy];
  }
  return out;
}
/** The arrow that is in the way, or -1. */
export const blocker = (p: Puzzle, s: number[], i: number): number => {
  const way = ahead(p.size, p.arrows[i]);
  for (const cell of way) {
    const k = p.arrows.findIndex((arrow, j) => s[j] && arrow.includes(cell));
    if (k >= 0) return k;
  }
  return -1;
};
export function make(level: Level, random: Random): Puzzle {
  const { size, longest, fill } = LEVELS[level];
  return until(() => {
    const taken = new Set<number>();
    const arrows: number[][] = [];
    // Each new arrow has a free way out past the ones that are there already. Taking them away in the opposite order always works.
    for (let tries = 0; tries < size * size * 40 && taken.size < size * size * fill; tries++) {
      const head = Math.floor(random() * size * size);
      if (taken.has(head)) continue;
      const neck = shuffle(beside(head, size, size), random).find((n) => !taken.has(n));
      if (neck === undefined) continue;
      const arrow = [head, neck];
      const way = ahead(size, arrow);
      if (way.some((c) => taken.has(c))) continue;
      const target = 2 + Math.floor(random() * (longest - 1));
      while (arrow.length < target) {
        const next = shuffle(beside(arrow.at(-1)!, size, size), random).find((n) => !taken.has(n) && !arrow.includes(n) && !way.includes(n));
        if (next === undefined) break;
        arrow.push(next);
      }
      arrow.forEach((c) => taken.add(c));
      arrows.push(arrow);
    }
    if (taken.size < size * size * fill) return null;
    const p = { size, arrows: shuffle(arrows, random) };
    const all = p.arrows.map(() => 1);
    // Not too many arrows may be free from the start.
    return all.filter((_, i) => blocker(p, all, i) < 0).length <= Math.max(3, arrows.length * 0.4) ? p : null;
  }, 2000);
}
export const solved = (p: Puzzle, s: number[]): boolean => !s.slice(0, p.arrows.length).includes(1);
export const tap = (p: Puzzle, s: number[], i: number): number[] => s.map((v, k) => (blocker(p, s, i) >= 0 ? (k === p.arrows.length ? v + 1 : v) : k === i ? 0 : v));
